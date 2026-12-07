'use strict';
const CanalQuality=(()=>{
const $=id=>document.getElementById(id);
let runId=0, result=null, allowed=()=>false;
const norm=s=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();
const siteName=s=>String(s??'').trim().replace(/^Grand Union Canal\s*-\s*/i,'').replace(/\s+/g,' ');
function dateKey(s){let m=String(s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/),d=m?`${m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`:String(s).trim();return CanalReport.validDateKey(d)===d?d:'';}
function inspect(csv,today){
 const [rawHead,...lines]=CanalReport.csvRows(csv.replace(/^\uFEFF/,''));
 if(!rawHead)throw Error('Empty source CSV');
 const head=rawHead.map(s=>s.trim());
 if(!head.includes('Site Name')||!head.includes('Sample Date'))throw Error('Required source columns Site Name and Sample Date are missing.');
 if(new Set(head).size!==head.length)throw Error('Duplicate CSV column names; source schema needs review.');
 const params=CanalReport.params, issues=[], rows=[], exact=new Map(), times=new Map(), ids=new Map(), names=new Map();
 const present=params.map(p=>p[2].filter(k=>head.includes(k)));
 const add=(r,severity,check,detail)=>issues.push({row:r.index,id:r.id,site:r.site||'(Missing site)',date:r.date||'—',severity,check,detail});
 const group=(map,key,r)=>{if(!key)return;if(!map.has(key))map.set(key,[]);map.get(key).push(r);};
 for(const [i,line] of lines.entries()){
  const raw=Object.fromEntries(head.map((k,j)=>[k,String(line[j]??'').trim()]));
  const r={index:i+1,id:raw.ObjectID||'',site:siteName(raw['Site Name']),date:raw['Sample Date'],time:raw['Sample Time']||'',raw};rows.push(r);
  if(line.length!==head.length)add(r,'Critical','CSV field count',`Expected ${head.length} fields; found ${line.length}.`);
  if(!r.site)add(r,'Critical','Missing sampling site','No site name recorded.');
  else group(names,norm(r.site),r);
  const d=dateKey(r.date);if(!r.date)add(r,'Critical','Missing sampling date','No sample date recorded.');else if(!d)add(r,'Critical','Invalid sampling date',r.date);else if(d>today)add(r,'Critical','Future sampling date',r.date);
  const t=r.time.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);const validTime=t&&Number(t[1])<24&&Number(t[2])<60&&Number(t[3]||0)<60;
  if(r.time&&!validTime)add(r,'Warning','Unrecognised sample time',r.time);
  if(!r.time)add(r,'Advisory','Missing sampling time','Time not recorded; date-only sampling may be intentional.');
  if(d&&validTime&&r.site)group(times,JSON.stringify([norm(r.site),d,t[1].padStart(2,'0'),t[2],t[3]||'00']),r);
  group(ids,r.id,r);
  group(exact,JSON.stringify(head.filter(k=>k!=='ObjectID').map(k=>raw[k])),r);
  let recorded=0;
  for(const [j,p] of params.entries()){
   const entries=present[j].filter(k=>raw[k]!== ''); if(!entries.length)continue;recorded++;
   if(new Set(entries.map(k=>norm(raw[k]))).size>1)add(r,'Warning','Conflicting measurement columns',`${p[0]}: ${entries.map(k=>k+' = '+raw[k]).join('; ')}`);
   const k=entries[0],v=raw[k],parsed=CanalReport.value(v,p),numeric=/^-?\d+(?:\.\d+)?$/.test(v)?Number(v):null;
   if(numeric!==null&&numeric<0&&!['Temperature','pH'].includes(p[0]))add(r,'Critical','Negative measurement',`${p[0]}: ${v} ${p[1]}`);
   else if(parsed===null||!Number.isFinite(parsed))add(r,'Warning','Unrecognised measurement',`${p[0]}: ${v} (not accepted by current report parser; verify method/format).`);
   if(p[0]==='pH'&&numeric!==null&&(numeric<0||numeric>14))add(r,'Warning','pH outside usual scale',v+'; verify the reading and test method.');
   if(p[0]==='Salinity'&&entries.some(k=>/^chloride/i.test(k)))add(r,'Warning','Legacy salinity unit',`${k}: ${v}; confirm recorded as ppt, not chloride mg/L.`);
  }
  if(!recorded)add(r,'Warning','No recognised measurements','None of the report measurement columns contain results.');
  else if(recorded<params.length)add(r,'Advisory','Measurement coverage',`${recorded} of ${params.length} report parameters recorded; not necessarily an error (test methods differ).`);
 }
 for(const g of ids.values())if(g.length>1)for(const r of g)add(r,'Critical','Repeated ObjectID',`Same source ID in records ${g.map(x=>x.index).join(', ')}.`);
 for(const g of exact.values())if(g.length>1)for(const r of g)add(r,'Warning','Identical sample content',`Matching source fields (excluding ObjectID) in records ${g.map(x=>x.index).join(', ')}; verify independent samples.`);
 for(const g of times.values())if(g.length>1)for(const r of g)add(r,'Warning','Same site/date/time',`Records ${g.map(x=>x.index).join(', ')} share a sample time; may be legitimate replicates.`);
 for(const g of names.values())if(new Set(g.map(r=>r.raw['Site Name'])).size>1)for(const r of g)add(r,'Advisory','Site naming variation','Source spellings: '+[...new Set(g.map(x=>x.raw['Site Name']))].join(' / '));
 return {rows,issues,missingColumns:params.filter((p,i)=>!present[i].length).map(p=>p[0])};
}
function clear(){++runId;result=null;$('quality-results').replaceChildren();$('quality-status').textContent='';$('quality-run').disabled=false;$('quality-site').replaceChildren(new Option('All sites',''));$('quality-severity').value='all';for(const k of ['total','clean','flagged','critical','warning','advisory'])$('quality-'+k).textContent='—';}
function render(){if(!result||!allowed())return;const site=$('quality-site').value,sev=$('quality-severity').value;const rows=result.rows.filter(r=>!site||(r.site||'(Missing site)')===site), ids=new Set(rows.map(r=>r.index)), all=result.issues.filter(i=>ids.has(i.row)), flagged=new Set(all.map(i=>i.row));const values={total:rows.length,clean:rows.length-flagged.size,flagged:flagged.size,critical:all.filter(i=>i.severity==='Critical').length,warning:all.filter(i=>i.severity==='Warning').length,advisory:all.filter(i=>i.severity==='Advisory').length};for(const [k,v] of Object.entries(values))$('quality-'+k).textContent=v;const body=$('quality-results');body.replaceChildren();const visible=all.filter(i=>sev==='all'||i.severity===sev).sort((a,b)=>['Critical','Warning','Advisory'].indexOf(a.severity)-['Critical','Warning','Advisory'].indexOf(b.severity)||a.row-b.row);for(const i of visible){const tr=document.createElement('tr');for(const v of [i.severity,i.site,i.date,i.id||'Record '+i.row,i.check,i.detail]){const td=document.createElement('td');td.textContent=v;tr.append(td);}tr.firstChild.className='quality-'+i.severity.toLowerCase();body.append(tr);}$('quality-status').textContent=`${visible.length} findings shown. Counts above reflect the selected site, all severities. `+(result.missingColumns.length?'No source columns found for: '+result.missingColumns.join(', ')+'.':'All report parameter columns recognised.');}
async function load(){if(!allowed())return;clear();const ticket=runId;$('quality-run').disabled=true;$('quality-status').textContent='Checking source records…';try{const response=await fetch('../freshwater.csv',{cache:'no-store'});if(!response.ok)throw Error('CSV HTTP '+response.status);const csv=await response.text();if(ticket!==runId||!allowed())return;const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const part=k=>today.find(x=>x.type===k).value;result=inspect(csv,`${part('year')}-${part('month')}-${part('day')}`);for(const s of [...new Set(result.rows.map(r=>r.site||'(Missing site)'))].sort((a,b)=>a.localeCompare(b)))$('quality-site').add(new Option(s,s));render();}catch(e){if(ticket===runId)$('quality-status').textContent='Unable to check records: '+e.message;}finally{if(ticket===runId)$('quality-run').disabled=false;}}
function init(check){allowed=check;$('quality-run').onclick=load;$('quality-site').onchange=render;$('quality-severity').onchange=render;}
return {inspect,init,load,clear};})();
