'use strict';
const CanalQuality=(()=>{
const $=id=>document.getElementById(id);
let runId=0, summaryId=0, result=null, allowed=()=>false;
const norm=s=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();
const siteName=s=>String(s??'').trim().replace(/^Grand Union Canal\s*-\s*/i,'').replace(/\s+/g,' ');
function parseTime(s){const m=String(s).trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?$/i);if(!m)return '';let h=Number(m[1]);const min=Number(m[2]),sec=Number(m[3]||0);if(min>59||sec>59||(m[4]?(h<1||h>12):h>23))return '';if(m[4])h=h%12+(m[4].toUpperCase()==='PM'?12:0);return [h,min,sec].map(n=>String(n).padStart(2,'0')).join(':');}
function parseDate(s){const m=String(s).trim().match(/^(?:(\d{1,2})\/(\d{1,2})\/(\d{4})|(\d{4})-(\d{2})-(\d{2}))(?:(?:\s+|T)(.+))?$/);if(!m)return {key:'',time:'',suffix:''};const key=m[3]?`${m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`:`${m[4]}-${m[5]}-${m[6]}`;return {key:CanalReport.validDateKey(key),time:parseTime(m[7]||''),suffix:m[7]||''};}
function ukDate(key,time){return key.split('-').reverse().join('/')+(time?' '+time:'');}
// Operational review thresholds, not official canal boundaries or GPS accuracy standards.
const GPS_RADIUS=50;
const gpsValid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=180&&Math.abs(y)<=90;
const gpsNumber=s=>s!==''&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;
const gpsLocal=(x,y)=>x>=-0.65&&x<=0.4&&y>=51.25&&y<=51.75;
const gpsText=p=>p.x.toFixed(6)+', '+p.y.toFixed(6)+' (longitude, latitude)';
function gpsDistance(a,b){
 const rad=Math.PI/180,dy=(b.y-a.y)*rad,dx=(b.x-a.x)*rad;
 const h=Math.sin(dy/2)**2+Math.cos(a.y*rad)*Math.cos(b.y*rad)*Math.sin(dx/2)**2;
 return 6371008.8*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
function inspectGPS(rows,head,add){
 const available=head.includes('x')&&head.includes('y'),references=new Map();
 if(!available)return {available,references};
 const groups=new Map(),exactLocations=new Map();
 for(const r of rows){
  const x=gpsNumber(r.raw.x),y=gpsNumber(r.raw.y),p={x,y};
  const format='Recorded x: '+(r.raw.x||'missing')+'; y: '+(r.raw.y||'missing')+'.';
  if(r.raw.x===''||r.raw.y===''){
   add(r,'Warning','GPS coordinates missing',format+' Check the original sample location.');continue;
  }
  if(!gpsValid(x,y)){
   add(r,'Critical','GPS coordinates invalid',format+' Longitude must be within ±180° and latitude within ±90° (numeric degrees).');continue;
  }
  if(x===0&&y===0){
   add(r,'Warning','GPS location is zero',format+' May be a placeholder rather than a sample location.');continue;
  }
  if(!gpsLocal(x,y)&&gpsLocal(y,x)){
   add(r,'Warning','GPS longitude / latitude possibly reversed',format+' Swapping x and y would place the sample in the broad London monitoring area. Verify at source.',{point:p,reference:{x:y,y:x},referenceLabel:'View possible swapped location'});continue;
  }
  r.gps=p;
  if(!gpsLocal(x,y))add(r,'Advisory','GPS outside broad monitoring area',format+' Outside the approximate London screening envelope; may be a legitimate additional site.',{point:p});
  if(!r.site)continue;
  const key=norm(r.site);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(r);
  const xy=JSON.stringify([x,y]);
  if(!exactLocations.has(xy))exactLocations.set(xy,[]);
  exactLocations.get(xy).push(r);
 }
 for(const [key,group] of groups){
  // A dominant cluster needs at least three records and a strict majority.
  // Use its most central observed point; do not let a distant sample pull the reference away.
  let best=null;
  for(const r of group){
   const distances=group.map(other=>gpsDistance(r.gps,other.gps)).filter(d=>d<=GPS_RADIUS);
   const candidate={point:r.gps,count:distances.length,sum:distances.reduce((a,b)=>a+b,0)};
   if(!best||candidate.count>best.count||(candidate.count===best.count&&candidate.sum<best.sum))best=candidate;
  }
  if(best.count>=3&&best.count>group.length/2){
   references.set(key,{...best,site:group[0].site,total:group.length});
  }else if(group.some((a,i)=>group.slice(i+1).some(b=>gpsDistance(a.gps,b.gps)>GPS_RADIUS))){
   for(const r of group)add(r,'Advisory','GPS reference uncertain',gpsText(r.gps)+'. Locations for this site differ by more than '+GPS_RADIUS+' m, but no dominant cluster of at least three records exists. Review the group before deciding which location is correct.',{point:r.gps});
  }
 }
 for(const [key,group] of groups){
  const ref=references.get(key);if(!ref)continue;
  for(const r of group){
   const d=gpsDistance(r.gps,ref.point);if(d<=GPS_RADIUS)continue;
   let nearby=null;
   for(const [otherKey,other] of references){
    if(otherKey===key)continue;
    const distance=gpsDistance(r.gps,other.point);
    if(distance<=25&&(!nearby||distance<nearby.distance))nearby={site:other.site,distance};
   }
   add(r,'Warning','GPS location discrepancy',gpsText(r.gps)+'. Approximately '+Math.round(d).toLocaleString('en-GB')+' m from the inferred site reference ('+gpsText(ref.point)+'; '+ref.count+' of '+ref.total+' usable site records within '+GPS_RADIUS+' m).'+(nearby?' Within '+Math.round(nearby.distance)+' m of the inferred reference for '+nearby.site+'.':'')+' Verify the sampling location in FreshWater Watch.',{point:r.gps,reference:ref.point});
  }
 }
 for(const group of exactLocations.values()){
  const sites=new Map(group.map(r=>[norm(r.site),r.site]));
  if(sites.size<2)continue;
  for(const r of group)add(r,'Advisory','GPS shared by different sites',gpsText(r.gps)+'. Same numeric coordinates used by '+[...sites.values()].join(', ')+'. Verify the site names and locations; shared points may be legitimate.',{point:r.gps});
 }
 return {available,references};
}
function reviewLinks(cell,meta){
 const link=(href,label)=>{
  const a=document.createElement('a');
  a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;
  const line=document.createElement('div');line.append(a);cell.append(line);
 };
 // Open the source website separately so the review remains in place.
 link('https://www.freshwaterwatch.org/pages/greener-canalside-water-quality-project','Open FreshWater Watch project');
 // Retain the inferred (or possible swapped) reference map. If there is no
 // reference, keep the recorded-location map when valid coordinates exist.
 const point=meta?.reference||meta?.point;
 if(point){
  link('https://www.openstreetmap.org/?mlat='+encodeURIComponent(point.y)+'&mlon='+encodeURIComponent(point.x)+'#map=18/'+encodeURIComponent(point.y)+'/'+encodeURIComponent(point.x),meta.reference?(meta.referenceLabel||'View inferred reference'):'View recorded location');
 }
}

function inspect(csv,today){
 const [rawHead,...lines]=CanalReport.csvRows(csv.replace(/^\uFEFF/,''));
 if(!rawHead)throw Error('Empty source CSV');
 const head=rawHead.map(s=>s.trim());
 if(!head.includes('Site Name')||!head.includes('Sample Date'))throw Error('Required source columns Site Name and Sample Date are missing.');
 if(new Set(head).size!==head.length)throw Error('Duplicate CSV column names; source schema needs review.');
 const params=CanalReport.params, issues=[], rows=[], exact=new Map(), times=new Map(), days=new Map(), ids=new Map(), names=new Map();
 const present=params.map(p=>CanalReport.sourceColumns(head,p));
 const coverage=params.map((p,i)=>({name:p[0],available:present[i].length>0,recorded:0,valid:0}));
 const add=(r,severity,check,detail,gps)=>issues.push({row:r.index,id:r.id,site:r.site||'(Missing site)',date:r.displayDate||r.date||'—',severity,check,detail,...(gps?{gps}:{})});
 const group=(map,key,r)=>{if(!key)return;if(!map.has(key))map.set(key,[]);map.get(key).push(r);};
 for(const [i,line] of lines.entries()){
  const raw=Object.fromEntries(head.map((k,j)=>[k,String(line[j]??'').trim()]));
  const r={index:i+1,id:raw.ObjectID||'',site:siteName(raw['Site Name']),date:raw['Sample Date'],time:raw['Sample Time']||'',raw};rows.push(r);
  if(line.length!==head.length)add(r,'Critical','CSV field count',`Expected ${head.length} fields; found ${line.length}.`);
  if(!r.site)add(r,'Critical','Missing sampling site','No site name recorded.');
  else group(names,norm(r.site),r);
  const parsedDate=parseDate(r.date),d=parsedDate.key,explicit=parseTime(r.time),time=explicit;
  r.displayDate=d?ukDate(d,time):r.date;
  if(!r.date)add(r,'Critical','Missing sampling date','No sample date recorded.');else if(!d)add(r,'Critical','Invalid sampling date',r.date);else if(d>today)add(r,'Critical','Future sampling date',r.date);
  if(r.time&&!explicit)add(r,'Warning','Unrecognised sample time',r.time);
  if(!r.time)add(r,'Advisory','Missing sampling time','Time not recorded; date-only sampling may be intentional.');
  if(d&&r.site)group(days,JSON.stringify([norm(r.site),d]),r);
  if(d&&time&&r.site)group(times,JSON.stringify([norm(r.site),d,time]),r);
  group(ids,r.id,r);
  group(exact,JSON.stringify(head.filter(k=>k!=='ObjectID').map(k=>raw[k])),r);
  let recorded=0;
  for(const [j,p] of params.entries()){
   const entries=present[j].filter(k=>raw[k]!== ''); if(!entries.length)continue;recorded++;coverage[j].recorded++;r.coverage??=[];
   if(p[0]!=='Turbidity'&&new Set(entries.map(k=>norm(raw[k]))).size>1)add(r,'Warning','Conflicting measurement columns',`${p[0]}: ${entries.map(k=>k+' = '+raw[k]).join('; ')}`);
   const k=entries[0],v=raw[k],display=CanalReport.measurementText(v,p),parsed=CanalReport.value(display,p),numeric=/^-?\d+(?:\.\d+)?$/.test(v)?Number(v):null;
   r.coverage.push({j,valid:parsed!==null&&Number.isFinite(parsed)});
   if(parsed!==null&&Number.isFinite(parsed))coverage[j].valid++;
   if(['Nitrate','Phosphate'].includes(p[0])){
    const midKey=p[0].toLowerCase()+'_mid',mid=raw[midKey],band=display.replace(/[–—]/g,'-').replace(/\s/g,''),m=band.match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/);
    if(p[0]==='Nitrate'&&CanalReport.nitrateBand(v)&&(mid===undefined||mid===''))add(r,'Warning','Nitrate conversion unverified',`${v} interpreted as ${display} mg/L; no stored midpoint to verify the conversion.`);
    if(m&&mid!==undefined&&mid!==''){const expected=(Number(m[1])+Number(m[2]))/2;if(!Number.isFinite(Number(mid))||Math.abs(Number(mid)-expected)>1e-8)add(r,'Warning','Nutrient midpoint mismatch',`${p[0]}: ${display} mg/L; stored ${mid}; expected ${expected} mg/L. Verify source.`);}
   }
   if(numeric!==null&&numeric<0&&!['Temperature','pH'].includes(p[0]))add(r,'Critical','Negative measurement',`${p[0]}: ${v} ${p[1]}`);
   else if(parsed===null||!Number.isFinite(parsed))add(r,'Warning','Unrecognised measurement',`${p[0]}: ${v} (not accepted by current report parser; verify method/format).`);
   if(p[0]==='pH'&&numeric!==null&&(numeric<0||numeric>14))add(r,'Warning','pH outside usual scale',v+'; verify the reading and test method.');
   if(p[0]==='Salinity'&&entries.some(k=>/^chloride/i.test(k)))add(r,'Warning','Legacy salinity unit',`${k}: ${v}; confirm recorded as ppt, not chloride mg/L.`);
  }
  if(!recorded)add(r,'Warning','No recognised measurements','None of the report measurement columns contain results.');

 }
 for(const g of ids.values())if(g.length>1)for(const r of g)add(r,'Critical','Repeated ObjectID',`Same source ID in records ${g.map(x=>x.index).join(', ')}.`);
 for(const g of exact.values())if(g.length>1)for(const r of g)add(r,'Warning','Identical sample content',`Matching source fields (excluding ObjectID) in records ${g.map(x=>x.index).join(', ')}; verify independent samples.`);
 // One site/date finding per record; preserve the stronger existing same-time warning.
 const recordLabel=r=>(r.id?'ID '+r.id+' (row '+r.index+')':'Row '+r.index)+' — '+(parseTime(r.time)|| (r.time?'unrecognised time: '+r.time:'time not recorded'));
 for(const [key,g] of days)if(g.length>1){
  const [site,date]=JSON.parse(key);
  const detail=g.length+' records at this site on '+ukDate(date,'')+': '+g.map(recordLabel).join('; ')+'. ';
  for(const r of g){
   const time=parseTime(r.time),matching=time?times.get(JSON.stringify([site,date,time])):null;
   if(matching&&matching.length>1)add(r,'Warning','Same site/date/time',detail+'This record shares a recorded sample time; verify whether these are independent samples or duplicates.');
   else add(r,'Advisory','Same site/date',detail+'Same-day repeat sampling may be intentional; check original records before making any correction.');
  }
 }
 for(const g of names.values())if(new Set(g.map(r=>r.raw['Site Name'])).size>1)for(const r of g)add(r,'Advisory','Site naming variation','Source spellings: '+[...new Set(g.map(x=>x.raw['Site Name']))].join(' / '));
 const gps=inspectGPS(rows,head,add);
 return {rows,issues,coverage,gps,missingColumns:params.filter((p,i)=>!present[i].length).map(p=>p[0])};
}
// Dashboard counts always use the unfiltered source, never the review's selected site or severity.
function dashboardSummary(scan){
 const issues=scan.issues, flagged=new Set(issues.map(i=>i.row)).size;
 const critical=issues.filter(i=>i.severity==='Critical').length;
 const warning=issues.filter(i=>i.severity==='Warning').length;
 const advisory=issues.filter(i=>i.severity==='Advisory').length;
 if(!scan.rows.length)return {state:'empty',text:'No sample records'};
 if(!flagged)return {state:'good',text:'No records flagged'};
 const details=[critical&&critical+' critical',warning&&warning+' warning'+(warning===1?'':'s'),advisory&&advisory+' advisor'+(advisory===1?'y':'ies')].filter(Boolean).join(', ');
 return {state:critical?'critical':warning?'warning':'advisory',text:flagged+' record'+(flagged===1?' needs':'s need')+' review · '+details};
}
function summaryStatus(state,text){
 const tile=$('quality-dashboard-tile'),status=$('quality-dashboard-status');
 if(tile)tile.dataset.qualityState=state;
 if(status)status.textContent=text;
}
function resetSummary(){++summaryId;summaryStatus('idle','Not checked');}
function londonToday(){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=k=>parts.find(x=>x.type===k).value;
 return part('year')+'-'+part('month')+'-'+part('day');
}
async function fetchScan(){
 const response=await fetch('../freshwater.csv',{cache:'no-store'});
 if(!response.ok)throw Error('CSV HTTP '+response.status);
 return inspect(await response.text(),londonToday());
}
function applySummary(scan,ticket){
 if(ticket!==summaryId||!allowed())return;
 const {state,text}=dashboardSummary(scan);summaryStatus(state, text+(!scan.gps.available?' · GPS not checked (missing x/y columns)':''));
}
async function refreshSummary(){
 if(!allowed())return;
 const ticket=++summaryId;summaryStatus('checking','Checking data…');
 try{applySummary(await fetchScan(),ticket);}
 catch(e){if(ticket===summaryId&&allowed())summaryStatus('error','Unable to check data');}
}
function clear(preserveSite=false){++runId;result=null;$('quality-results').replaceChildren();$('quality-coverage').replaceChildren();$('quality-status').textContent='';$('quality-run').disabled=false;if(!preserveSite)$('quality-site').replaceChildren(new Option('All sites',''));$('quality-severity').value='all';$('quality-check').replaceChildren(new Option('All checks',''));$('quality-record-filter').value='all';for(const k of ['total','clean','flagged','critical','warning','advisory'])$('quality-'+k).textContent='—';}
function render(){
 if(!result||!allowed())return;
 const site=$('quality-site').value,sev=$('quality-severity').value,recordFilter=$('quality-record-filter').value;
 const rows=result.rows.filter(r=>!site||(r.site||'(Missing site)')===site),ids=new Set(rows.map(r=>r.index)),all=result.issues.filter(i=>ids.has(i.row)),flagged=new Set(all.map(i=>i.row));
 const cov=$('quality-coverage');cov.replaceChildren();
 const tbl=document.createElement('table'),tr=document.createElement('tr');for(const label of ['Measurement','Recorded','Recognised','Coverage']){const th=document.createElement('th');th.textContent=label;tr.append(th);}const thead=document.createElement('thead');thead.append(tr);tbl.append(thead);const tbody=document.createElement('tbody');
 for(const [j,c] of result.coverage.entries()){const count=rows.filter(r=>r.coverage?.some(x=>x.j===j)).length,valid=rows.filter(r=>r.coverage?.some(x=>x.j===j&&x.valid)).length;const line=document.createElement('tr');for(const val of [c.name,count,valid,c.available?(rows.length?(100*count/rows.length).toFixed(1)+'%':'—'):'Not currently collected (no source column)']){const td=document.createElement('td');td.textContent=val;line.append(td);}tbody.append(line);}tbl.append(tbody);cov.append(tbl);
 const values={total:rows.length,clean:rows.length-flagged.size,flagged:flagged.size,critical:all.filter(i=>i.severity==='Critical').length,warning:all.filter(i=>i.severity==='Warning').length,advisory:all.filter(i=>i.severity==='Advisory').length};
 for(const [k,v] of Object.entries(values))$('quality-'+k).textContent=v;
 for(const button of document.querySelectorAll('[data-quality-summary]'))button.setAttribute('aria-pressed',String(button.dataset.qualitySummary===(recordFilter!=='all'?recordFilter:sev==='all'?'total':sev.toLowerCase())));
 const scoped=all.filter(i=>recordFilter!=='clean'&&(sev==='all'||i.severity===sev));
 const check=$('quality-check'),previous=check.value,checks=[...new Set(scoped.map(i=>i.check))];if(checks.includes('Same site/date/time')&&!checks.includes('Same site/date'))checks.push('Same site/date');checks.sort();check.replaceChildren(new Option('All checks',''),...checks.map(c=>new Option(c==='Same site/date'?'Same site/date (all)':c,c)));if(checks.includes(previous))check.value=previous;
 const visible=scoped.filter(i=>!check.value||i.check===check.value||(check.value==='Same site/date'&&i.check==='Same site/date/time')),body=$('quality-results');body.replaceChildren();
 if(recordFilter==='clean'){
  const list=document.createElement('ul');for(const r of rows.filter(r=>!flagged.has(r.index))){const li=document.createElement('li');li.textContent=`${r.site||'(Missing site)'} · ${r.displayDate||r.date||'—'} · ${r.id||'Record '+r.index}`;list.append(li);}body.append(list);
 }else for(const severity of ['Critical','Warning','Advisory']){
  const items=visible.filter(i=>i.severity===severity);if(!items.length)continue;
  const section=document.createElement('details');section.open=true;section.className='quality-group';const title=document.createElement('summary');title.className='quality-'+severity.toLowerCase();title.textContent=`${severity} — ${items.length} findings (${new Set(items.map(i=>i.row)).size} records)`;section.append(title);
  for(const name of [...new Set(items.map(i=>i.check))].sort()){
   const group=items.filter(i=>i.check===name),detail=document.createElement('details');detail.className='quality-subgroup';const label=document.createElement('summary');label.textContent=`${name} — ${group.length} findings (${new Set(group.map(i=>i.row)).size} records)`;detail.append(label);
   const wrap=document.createElement('div');wrap.className='table-wrap';const table=document.createElement('table'),thead=document.createElement('thead'),hr=document.createElement('tr');for(const v of ['Site','Sample date / time (UK)','Record ID / number','Details']){const th=document.createElement('th');th.textContent=v;hr.append(th);}thead.append(hr);table.append(thead);const tb=document.createElement('tbody');for(const i of group){const tr=document.createElement('tr');for(const [j,v] of [i.site,i.date,i.id||'Record '+i.row,i.detail].entries()){const td=document.createElement('td');td.textContent=v;if(j===3&&(i.check.startsWith('GPS ')||['Same site/date','Same site/date/time'].includes(i.check)))reviewLinks(td,i.gps);tr.append(td);}tb.append(tr);}table.append(tb);wrap.append(table);detail.append(wrap);section.append(detail);
  }body.append(section);
 }
 $('quality-status').textContent=(recordFilter==='clean'?`${values.clean} records without flags.`:`${visible.length} findings shown.`)+' Scope: '+(site||'All sites')+'. Counts above reflect this scope, all severities. '+(result.missingColumns.length?'Not currently collected (no source column): '+result.missingColumns.join(', ')+'.':'All report parameter columns recognised.')+(result.gps.available?' GPS: '+rows.filter(r=>r.gps).length+' of '+rows.length+' records have usable coordinates; site discrepancy screening uses a '+GPS_RADIUS+' m threshold.':' GPS checks unavailable: source requires x (longitude) and y (latitude) columns.');
}
async function load(){
 if(!allowed())return;
 // Keep the review's site selector during refresh; leaving the module still resets it.
 clear(true);const ticket=runId,summaryTicket=++summaryId;
 $('quality-run').disabled=true;$('quality-status').textContent='Checking source records…';summaryStatus('checking','Checking data…');
 try{
  const scan=await fetchScan();
  if(ticket!==runId||!allowed())return;
  result=scan;applySummary(scan,summaryTicket);
  const selector=$('quality-site'),selectedSite=selector.value;
  const sites=[...new Set(result.rows.map(r=>r.site||'(Missing site)'))].sort((a,b)=>a.localeCompare(b));
  selector.replaceChildren(new Option('All sites',''),...sites.map(s=>new Option(s,s)));
  // A removed or renamed site must not silently broaden the review to all sites.
  if(selectedSite&&!sites.includes(selectedSite))selector.add(new Option(selectedSite+' (no current records)',selectedSite));
  selector.value=selectedSite;
  render();
 }catch(e){
  if(ticket===runId&&allowed()){
   $('quality-status').textContent='Unable to check records: '+e.message;
   if(summaryTicket===summaryId)summaryStatus('error','Unable to check data');
  }
 }finally{if(ticket===runId)$('quality-run').disabled=false;}
}
function init(check){allowed=check;$('quality-run').onclick=load;$('quality-site').onchange=render;$('quality-severity').onchange=()=>{$('quality-record-filter').value='all';render();};$('quality-check').onchange=render;for(const b of document.querySelectorAll('[data-quality-summary]'))b.onclick=()=>{const k=b.dataset.qualitySummary;$('quality-record-filter').value=['clean','flagged'].includes(k)?k:'all';$('quality-severity').value=({critical:'Critical',warning:'Warning',advisory:'Advisory'})[k]||'all';$('quality-check').value='';render();};}
return {inspect,init,load,clear,refreshSummary,resetSummary,dashboardSummary};})();
