'use strict';
const CanalArchive=(()=>{
 const $=id=>document.getElementById(id), BUCKET='canal-watch-report-archive', TABLE='canal_watch_report_archive';
 const LIMIT=20*1024*1024, FIELDS='id,title,recipient,site,report_period,report_date,sample_count,created_by_name,created_at,notes,state';
 let db, allowed=()=>false, superAdmin=()=>false, request=0, rows=[], monthlyReports=null, selected=null, inFlight=false;
 const storage=()=>db.storage.from(BUCKET);
 const message=text=>{$('archive-status').textContent=text;};
 const active=()=>allowed()&&!$('admin-archive').hidden;
 const path=id=>id+'/report.zip';
 function safeName(title,ext){return (String(title).replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').trim().slice(0,160)||'Canal Watch Report')+ext;}
 function uk(value){const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'}):'—';}
 async function rpc(name,args){const {data,error}=await db.rpc(name,args);if(error)throw Error(error.message||'Archive request failed');return data;}
 function clear(){
  ++request;rows=[];monthlyReports=null;selected=null;inFlight=false;
  $('archive-edit').hidden=true;$('archive-edit').reset();$('archive-search').value='';$('archive-state').value='ready';
  $('archive-rows').replaceChildren();$('archive-count').textContent='';$('archive-refresh').disabled=false;message('');
 }
 function button(label,handler){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=inFlight;b.onclick=handler;return b;}
 function cell(tr,text){const td=document.createElement('td');td.textContent=text;tr.append(td);return td;}
 function matchesView(r,state,reports){return state==='monthly'?r.state==='ready'&&!!reports?.has(r.id):r.state===state;}
 function reportingMonth(value){
  if(!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(String(value)))return '';
  const date=new Date(value+'T12:00:00Z');
  return Number.isFinite(date.getTime())?date.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}):'';
 }
 function monthlyLabel(run){
  if(!run)return '';
  const month=reportingMonth(run.month_start);
  return month?'Reporting month: '+month+' · Revision '+run.revision:'';
 }
 function searchMatches(r,q,reports){
  return !q||[r.title,r.recipient,r.site,r.report_period,r.report_date,r.created_by_name,r.notes,uk(r.created_at),monthlyLabel(reports?.get(r.id))].join(' ').toLowerCase().includes(q);
 }
 function render(){
  if(!active())return;
  const q=$('archive-search').value.trim().toLowerCase(), state=$('archive-state').value;
  const shown=rows.filter(r=>matchesView(r,state,monthlyReports)&&searchMatches(r,q,monthlyReports));
  const out=$('archive-rows');out.replaceChildren();$('archive-count').textContent=shown.length+' report'+(shown.length===1?'':'s')+' shown';
  for(const r of shown){
   const tr=document.createElement('tr'), name=cell(tr,r.title), date=document.createElement('small');
   const label=monthlyLabel(monthlyReports?.get(r.id));
   if(label){const month=document.createElement('small');month.textContent=label;name.append(month);}
   date.textContent='Report date: '+r.report_date;name.append(date);
   cell(tr,r.recipient);const scope=cell(tr,r.site), period=document.createElement('small');period.textContent=r.report_period+' · '+r.sample_count+' samples';scope.append(period);
   const owner=cell(tr,r.created_by_name), saved=document.createElement('small');saved.textContent=uk(r.created_at);owner.append(saved);
   cell(tr,r.notes||'—');const actions=cell(tr,'');actions.className='archive-actions';
   if(r.state==='draft'){
    actions.append(button('Finish saving',()=>mutate('cw_archive_finish',{p_id:r.id},'Report saved.',true)),button('Discard draft',()=>{if(confirm('Discard this incomplete archive draft?'))mutate('cw_archive_set_state',{p_id:r.id,p_action:'discard'},'Draft discarded.');}));
   }else{
    actions.append(button('View PDF',()=>readFile(r,'view')),button('PDF',()=>readFile(r,'pdf')),button('CSV',()=>readFile(r,'csv')),button('ZIP',()=>readFile(r,'zip')));
    if(r.state==='ready'){
     actions.append(button('Edit details',()=>edit(r)));
     if(superAdmin())actions.append(button('Remove',()=>{if(confirm('Remove this report from the active archive? A Super Administrator can restore it.'))mutate('cw_archive_set_state',{p_id:r.id,p_action:'remove'},'Report removed.');}));
    }else if(superAdmin())actions.append(button('Restore',()=>mutate('cw_archive_set_state',{p_id:r.id,p_action:'restore'},'Report restored.')));
   }
   out.append(tr);
  }
  if(!shown.length){const tr=document.createElement('tr'),td=cell(tr,state==='draft'?'No incomplete saves.':state==='removed'?'No removed reports.':state==='monthly'?(monthlyReports===null?(inFlight?'Loading monthly reports…':'Unable to load monthly report links. Try Refresh archive.'):'No matching monthly reports.'):'No matching archived reports.');td.colSpan=6;out.append(tr);}
 }
 async function load(keepFilters=false){
  if(!active())return;
  if(!keepFilters){$('archive-search').value='';$('archive-state').value='ready';}
  const removed=$('archive-removed-option');removed.hidden=!superAdmin();removed.disabled=!superAdmin();
  if(!superAdmin()&&$('archive-state').value==='removed')$('archive-state').value='ready';
  const ticket=++request;rows=[];monthlyReports=null;selected=null;inFlight=true;$('archive-edit').hidden=true;$('archive-refresh').disabled=true;render();message('Loading archived reports…');
  try{
   const pageSize=200, loaded=[];
   for(let offset=0;;offset+=pageSize){
    const {data,error}=await db.from(TABLE).select(FIELDS).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+pageSize-1);
    if(ticket!==request||!active())return;if(error)throw Error(error.message);
    loaded.push(...(data||[]));if((data||[]).length<pageSize)break;
   }
   rows=loaded;
   // Use the persistent archive ID link recorded by the monthly worker.
   // Titles may be renamed; do not infer report type from editable text.
   try{
    const reports=new Map();
    for(let offset=0;;offset+=pageSize){
     const {data,error}=await db.from('cw_monthly_runs').select('archive_id,month_start,revision').eq('state','ready').not('archive_id','is',null).order('id',{ascending:true}).range(offset,offset+pageSize-1);
     if(ticket!==request||!active())return;if(error)throw Error(error.message);
     for(const r of data||[])if(r.archive_id)reports.set(r.archive_id,r);
     if((data||[]).length<pageSize)break;
    }
    monthlyReports=reports;message('Report archive loaded.');
   }catch{
    if(ticket!==request||!active())return;
    monthlyReports=null;message('Report archive loaded. Monthly report filter unavailable; try Refresh archive.');
   }
   return true;
  }catch(e){if(ticket===request&&active())message('Unable to load archive: '+e.message+' Check that the v55 SQL setup has been completed.');return false;}
  finally{if(ticket===request&&active()){inFlight=false;$('archive-refresh').disabled=false;render();}}
 }
 function edit(r){
  if(!active()||inFlight)return;selected=r.id;
  $('archive-title').value=r.title;$('archive-notes').value=r.notes||'';$('archive-edit').hidden=false;$('archive-title').focus();
 }
 async function mutate(name,args,success,showReady=false){
  if(!active()||inFlight)return;
  const ticket=request;inFlight=true;render();$('archive-refresh').disabled=true;message('Saving…');
  try{await rpc(name,args);if(ticket!==request||!active())return;
   if(showReady)$('archive-state').value='ready';
   const loaded=await load(true);if(active()&&request===ticket+1)message(loaded?success:success+' Refresh failed; try Refresh archive.');
  }catch(e){if(ticket===request&&active())message(e.message);}
  finally{if(ticket===request&&active()){inFlight=false;$('archive-refresh').disabled=false;render();}}
 }
 async function readFile(r,mode){
  if(!active()||inFlight)return;
  let tab=null;
  if(mode==='view'){tab=window.open('','_blank');if(!tab){message('Allow pop-ups to view the PDF.');return;}tab.opener=null;}
  const ticket=request;inFlight=true;render();$('archive-refresh').disabled=true;message('Retrieving archived report…');
  const current=()=>ticket===request&&active();
  try{
   const {data,error}=await storage().download(path(r.id));if(error)throw Error(error.message);
   if(!current()){if(tab&&!tab.closed)tab.close();return;}
   if(mode==='zip'){CanalPDF.downloadBlob(data,safeName(r.title,'.zip'));message('Archive ZIP prepared.');return;}
   const zip=await window.JSZip.loadAsync(await data.arrayBuffer());
   const ext=mode==='csv'?'.csv':'.pdf',entry=zip.file(mode==='csv'?'report.csv':'report.pdf');
   if(!entry)throw Error('Archived file is missing from its ZIP.');
   const bytes=await entry.async('uint8array');
   if(!current()){if(tab&&!tab.closed)tab.close();return;}
   const blob=new Blob([bytes],{type:mode==='csv'?'text/csv;charset=utf-8':'application/pdf'});
   if(tab){if(tab.closed)return;const url=URL.createObjectURL(blob);tab.location.href=url;setTimeout(()=>URL.revokeObjectURL(url),120000);}
   else CanalPDF.downloadBlob(blob,safeName(r.title,ext));
   message(mode==='view'?'Archived PDF opened.':'Archived file prepared.');
  }catch(e){if(tab&&!tab.closed)tab.close();if(current())message('Unable to retrieve report: '+e.message);}
  finally{if(current()){inFlight=false;$('archive-refresh').disabled=false;render();}}
 }
 // The caller supplies a previously generated, cloned report and an identity-bound session check.
 // Store one ZIP atomically; no ready metadata until Storage reports that its object exists.
 async function save(snapshot,root,current){
  if(!allowed()||!current())throw Error('Report or session changed. Generate the report again.');
  if(!window.JSZip)throw Error('ZIP library could not load. Refresh the page.');
  const pdf=await CanalPDF.buffer(root);
  if(!current())throw Error('Report changed before it could be archived.');
  const csv=await CanalReport.csvBlob(snapshot.rows).arrayBuffer();
  const zip=new window.JSZip();zip.file('report.pdf',pdf);zip.file('report.csv',csv);
  const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
  if(blob.size>LIMIT)throw Error('Report archive exceeds the 20 MB file limit. Select a smaller date range.');
  if(!current())throw Error('Report changed before it could be archived.');
  let id;
  try{
   id=await rpc('cw_archive_begin',{p_title:CanalPDF.filename(root).replace(/\.pdf$/i,'').slice(0,200),p_recipient:snapshot.recipient,p_site:snapshot.focus||'All sites',p_period:snapshot.periodLabel,p_report_date:snapshot.date,p_sample_count:snapshot.rows.length});
   if(!id)throw Error('Archive draft could not be created.');
   if(!current())throw Error('Report or session changed.');
   const {error}=await storage().upload(path(id),blob,{contentType:'application/zip',upsert:false});
   if(error)throw Error(error.message);
   if(!current())throw Error('Report or session changed.');
   await rpc('cw_archive_finish',{p_id:id});
   return id;
  }catch(e){throw Error(e.message+(id?' Review Incomplete saves in Report Archive before retrying.':' Check that the v55 SQL setup has been completed.'));}
 }
 function init(client,check,checkSuper){
  db=client;allowed=check;superAdmin=checkSuper;
  $('archive-refresh').onclick=()=>load(true);
  $('archive-search').oninput=render;$('archive-state').onchange=render;
  $('archive-edit-cancel').onclick=()=>{selected=null;$('archive-edit').hidden=true;};
  $('archive-edit').onsubmit=e=>{e.preventDefault();if(!selected||!active()||inFlight)return;const title=$('archive-title').value.trim();if(!title){message('Enter a report name.');return;}mutate('cw_archive_edit',{p_id:selected,p_title:title,p_notes:$('archive-notes').value},'Report details updated.');};
 }
 return {init,load,clear,save};
})();
