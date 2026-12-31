'use strict';
const CanalReport=(()=>{
const params=[['Nitrate','mg/L',['Nitrate (mg/L)','Nitrate'],['<0.2','0.2-0.5','0.5-1','1-2','2-5','5-10','>10'],-1],['Phosphate','mg/L',['Phosphate (mg/L)','Phosphate'],['<0.02','0.02-0.05','0.05-0.1','0.1-0.2','0.2-0.5','0.5-1','>1'],-1],['Turbidity','NTU',['Water quality - Secchi Tube (Turbidity)','Turbidity'],['<14','14','15','17','19','21','25','30','35','40','50','75','100','150','200','>240'],-1],['Temperature','°C',['Temperature'],null,0],['pH','',['pH'],null,0],['Coliform bacteria','per 100 mL',['Coliform Bacteria','Coliform','Coliform (48 Hrs)'],null,-1],['Dissolved oxygen','ppm',['Dissolved oxygen (ppm)','Dissolved Oxygen (ppm)','Dissolved Oxygen ppm','Dissolved Oxygen (DO) (ppm)','Dissolved Oxygen (DO)','Dissolved Oxygen mg/L','Dissolved Oxygen (mg/L)','Dissolved oxygen'],null,1],['Biochemical oxygen demand','ppm',['Biochemical oxygen demand (ppm)','Biochemical Oxygen Demand (ppm)','Biochemical Oxygen Demand (BOD) (ppm)','BOD (ppm)','BOD ppm','Biochemical Oxygen Demand (BOD)','BOD mg/L','BOD (mg/L)','Biochemical oxygen demand'],null,-1],['Salinity','ppt',['Salinity (ppt)','Salinity parts per thousand','Salinity','Chloride (ppt)','Chloride','Chloride (mg/L)','Chloride (ppm)'],null,0]];
const DO_INDEX=params.findIndex(p=>p[0]==='Dissolved oxygen');
const TEMP_INDEX=params.findIndex(p=>p[0]==='Temperature');
const DO_SATURATION_TABLE = {
  0:  {2:0,4:0,6:0,8:0,10:0,12:0,14:0,16:0,18:0,20:0,22:0,24:0,26:0,28:0,30:0},
  4:  {2:29,4:31,6:32,8:34,10:35,12:37,14:39,16:41,18:42,20:44,22:46,24:48,26:49,28:51,30:53},
  8:  {2:58,4:61,6:64,8:68,10:71,12:74,14:78,16:81,18:84,20:88,22:92,24:95,26:99,28:102,30:106}
};

function interpolateTableValue(table,temp){
  const temps=Object.keys(table).map(Number).sort((a,b)=>a-b);
  if(!temps.length || !Number.isFinite(temp)) return null;

  if(temp<=temps[0]) return table[temps[0]];
  if(temp>=temps[temps.length-1]) return table[temps[temps.length-1]];

  for(let i=0;i<temps.length-1;i++){
    const t1=temps[i], t2=temps[i+1];
    if(temp===t1) return table[t1];
    if(temp>t1 && temp<t2){
      const v1=table[t1], v2=table[t2];
      return v1 + (v2-v1) * ((temp-t1)/(t2-t1));
    }
  }
  return null;
}

function dissolvedOxygenPercentSaturation(doPpm,tempC){
  const doValue=Number(doPpm);
  const temp=Number(tempC);

  if(!Number.isFinite(doValue) || !Number.isFinite(temp)) return null;

  // The supplied reference table contains 0, 4 and 8 ppm columns.
  // Interpolate between those columns when the measured DO lies between them.
  const p0=interpolateTableValue(DO_SATURATION_TABLE[0],temp);
  const p4=interpolateTableValue(DO_SATURATION_TABLE[4],temp);
  const p8=interpolateTableValue(DO_SATURATION_TABLE[8],temp);

  if(doValue<=0) return p0;
  if(doValue<=4){
    return p0 + (p4-p0) * (doValue/4);
  }
  if(doValue<=8){
    return p4 + (p8-p4) * ((doValue-4)/4);
  }

  // Do not extrapolate beyond the supplied table.
  return null;
}

function saturation(r){const d=value(r.values[DO_INDEX],params[DO_INDEX]),t=value(r.values[TEMP_INDEX],params[TEMP_INDEX]);if(d===null||t===null||d<0||d>8||t<2||t>30)return null;return dissolvedOxygenPercentSaturation(d,t);}
const satText=v=>v===null?'Not available':v.toFixed(1)+'%';
function satSummary(rs){const a=rs.map(saturation).filter(v=>v!==null),valid=rs.filter(r=>r.key&&saturation(r)!==null),b=valid.at(-1),p=valid.at(-2);return ['Dissolved O₂ saturation (%, calculated)',a.length,a.length?satText(a.reduce((x,y)=>x+y,0)/a.length):'—',b?saturationValue(b):'—',p&&b&&p.key!==b.key?direction(saturation(p),saturation(b),['','',null,null,0]):'—'];}
const get=(r,keys)=>keys.map(k=>r[k]?.trim()).find(Boolean)||'';
const heading=s=>String(s??'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
function sourceColumns(head,p){return [...new Set(p[2].flatMap(a=>head.filter(k=>heading(k)===heading(a))))];}
const nitrateDateBands={'01-feb':'1-2','02-may':'2-5','05-oct':'5-10'};
function nitrateBand(raw){return nitrateDateBands[String(raw).trim().toLowerCase()]||'';}
function measurementText(raw,p){const v=String(raw??'').trim();if(p[0]==='Nitrate')return nitrateBand(v)||v;if(p[0]==='Turbidity')return v.replace(/_NTU$/i,'').replace(/\s*NTU$/i,'').trim();return v;}
function sampleTime(s){const m=String(s??'').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?$/i);if(!m)return '';let h=Number(m[1]),min=Number(m[2]),sec=Number(m[3]||0);if(min>59||sec>59||(m[4]?(h<1||h>12):h>23))return '';if(m[4])h=h%12+(m[4].toUpperCase()==='PM'?12:0);return [h,min,sec].map(n=>String(n).padStart(2,'0')).join(':');}

function csvRows(s){let rows=[],row=[],v='',q=false;for(let i=0;i<s.length;i++){let c=s[i];if(q){if(c==='"'&&s[i+1]==='"'){v+='"';i++;}else if(c==='"')q=false;else v+=c;}else if(c==='"')q=true;else if(c===','){row.push(v);v='';}else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(v);if(row.some(Boolean))rows.push(row);row=[];v='';}else v+=c;}row.push(v);if(row.some(Boolean))rows.push(row);return rows;}
function siteDisplay(s){return String(s||'').trim().replace(/^Grand Union Canal\s*-\s*/i,'').replace(/\s+/g,' ');}
function sitesFor(rows){return [...new Set(rows.map(r=>r.site))].sort((a,b)=>a.localeCompare(b));}
function parse(s){const [head,...rows]=csvRows(s.replace(/^\uFEFF/,''));if(!head||!head.includes('Site Name'))throw Error('Unexpected CSV headers');const names=new Map();return rows.map(a=>{const raw=Object.fromEntries(head.map((k,i)=>[k.trim(),a[i]||'']));const date=get(raw,['Sample Date']),time=get(raw,['Sample Time']);const m=date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);const iso=m?`${m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`:date.slice(0,10);const t=sampleTime(time);const display=siteDisplay(get(raw,['Site Name'])),key=display.toLowerCase();if(!names.has(key))names.set(key,display);return {raw,site:names.get(key),date,time:t?(t.endsWith(':00')?t.slice(0,5):t):time,key:validDateKey(iso)?iso+' '+t:'',values:params.map(p=>measurementText(get(raw,sourceColumns(Object.keys(raw),p)),p))};}).filter(r=>r.site&& (r.date||r.values.some(Boolean))).sort((a,b)=>a.key.localeCompare(b.key));}
// Display UK dates without changing the source date or chronological sort key.
function validDateKey(key){const d=String(key||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return '';const t=Date.parse(d);return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===d?d:'';}
function filterPeriod(rows,from='',to=''){if(!from&&!to)return rows.slice();if(from&&to&&from>to)return [];return rows.filter(r=>{const d=validDateKey(r.key);return d&&(!from||d>=from)&&(!to||d<=to);});}
function ukDate(r){const m=r.key.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}/${m[2]}/${m[1]}`:r.date;}
function value(raw,p){if(!raw)return null;let s=raw.replace(/_/g,' ').replace(/\s*NTU$/i,'').replace(/\s/g,'').replace(/[–—]/g,'-');if(p[3]){const i=p[3].indexOf(s);return i<0?null:i;}if(p[0]==='Coliform bacteria'){if(s==='0'||/^negative$/i.test(s))return 0;if(/^>?\d+(\.\d+)?$/.test(s)&&Number(s.replace('>',''))>0||/^positive$/i.test(s))return 1;return null;}return /^-?\d+(\.\d+)?$/.test(s)?Number(s):null;}
// Individual Canal Watch screening assessments. Nutrient bands follow the
// existing public map (not the project-average Snapshot). Values and summaries
// are not converted or changed by these interpretation labels.
const grade=(level,label)=>({level,label});
const gradeText={excellent:'#006400',good:'#17643c',fair:'#785b00',poor:'#98410f','very-poor':'#a32626',neutral:'#536259'};
function coliformReading(raw){
 const t=String(raw??'').trim().replace(/\s/g,'').toLowerCase();
 if(t==='negative'||t==='0')return 'negative';
 if(t==='positive')return 'elevated';
 if(/^>?\d+(?:\.\d+)?$/.test(t)){
  const n=Number(t.replace('>',''));
  if(n>=20)return 'elevated';
  if(n>0)return 'detected';
  if(n===0&&!t.startsWith('>'))return 'negative';
 }
 return null;
}
function earlierColiformPositive(row,history,i){
 const day=validDateKey(row.key);
 return Boolean(day&&history.some(r=>r.site===row.site&&validDateKey(r.key)&&validDateKey(r.key)<day&&coliformReading(r.values[i])==='elevated'));
}
function assessment(row,i,history=[]){
 const p=params[i],raw=row.values[i];
 if(!raw)return null;
 const v=value(raw,p);
 if(v===null||!Number.isFinite(v))return grade('neutral','Not assessed');
 switch(p[0]){
  case 'Nitrate':
  case 'Phosphate':
   // The first three recorded bands are at/below the map's Good limit;
   // the fourth is Moderate/Fair, and the remaining three are Poor.
   return v<=2?grade('good','Good'):v===3?grade('fair','Fair — moderate'):grade('poor','Poor');
  case 'Turbidity':
   return v===0?grade('excellent','Excellent — very clear'):v<=9?grade('fair','Fair — moderately turbid'):grade('poor','Poor — highly turbid');
  case 'pH':
   if(v<0||v>14)return grade('neutral','Not assessed — invalid pH');
   return v>=6.5&&v<=8.5?grade('good','Good — suitable range'):v>=6&&v<=9?grade('fair','Fair — outside preferred range'):grade('poor','Poor — outside suitable range');
  case 'Dissolved oxygen':
   if(v<0)return grade('neutral','Not assessed — invalid result');
   return v>=8?grade('excellent','Excellent'):v>=6?grade('good','Good'):v>=4?grade('fair','Fair'):v>=2?grade('poor','Poor'):grade('very-poor','Very Poor');
  case 'Coliform bacteria':{
   const c=coliformReading(raw);
   if(c==='negative')return grade('good','Good — screening negative');
   if(c==='detected')return grade('fair','Fair — follow-up recommended');
   if(c==='elevated')return earlierColiformPositive(row,history,i)?grade('very-poor','Very Poor — repeated elevated screening'):grade('poor','Poor — elevated screening');
   return grade('neutral','Not assessed');
  }
  case 'Biochemical oxygen demand':
   if(v<0)return grade('neutral','Not assessed — invalid result');
   if(Math.abs(v)<.01)return grade('excellent','Excellent');
   if(Math.abs(v-4)<.01)return grade('good','Good');
   if(Math.abs(v-8)<.01)return grade('fair','Fair');
   return grade('neutral','Not graded — calculated BOD');
  default:
   return grade('neutral','Not graded');
 }
}
function saturationAssessment(v){
 if(v===null||!Number.isFinite(v))return null;
 return v>120?grade('poor','High saturation — investigate'):v>=90?grade('good','Good oxygen availability'):v>=70?grade('fair','Moderate — monitor'):v>=50?grade('fair','Low — concern'):v>=30?grade('poor','Very low — serious concern'):grade('very-poor','Critical oxygen depletion');
}
function ratedValue(recorded,assessment){return assessment?{recorded:String(recorded),assessment}:recorded;}
function resultValue(row,i,history){return ratedValue(row.values[i]||'Not recorded',assessment(row,i,history));}
function saturationValue(row){const v=saturation(row);return ratedValue(satText(v),saturationAssessment(v));}
function summary(vals,p){const a=vals.filter(v=>v!==null).sort((a,b)=>a-b);if(!a.length)return '—';if(p[0]==='Coliform bacteria')return `${a.filter(Boolean).length} of ${a.length} positive`;if(p[3]){const l=p[3][a[Math.floor((a.length-1)/2)]],h=p[3][a[Math.floor(a.length/2)]];return l===h?l:l+' / '+h;}return (a.reduce((x,y)=>x+y,0)/a.length).toFixed(2);}
function direction(a,b,p){if(a===null||b===null)return '—';if(a===b)return 'Unchanged';if(!p[4])return b>a?'↑ Higher':'↓ Lower';return (b-a)*p[4]>0?'Improving':'Deteriorating';}
function el(tag,text,parent){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(parent)parent.append(e);return e;}
function table(parent,headers,rows){
 const assessmentColumns={
  'Latest dated result / assessment':['Latest dated result','Assessment'],
  'Recorded result / assessment':['Recorded result','Assessment'],
  'Latest / assessment':['Latest result','Assessment'],
  'Oxygen saturation (%, calculated)':['Oxygen saturation (%, calculated)','Saturation assessment']
 };
 const columns=headers.map(h=>assessmentColumns[h]||[h]);
 const count=columns.flat().length, graded=columns.some(c=>c.length===2);
 const wrap=el('div',undefined,parent);wrap.className='table-wrap'+(graded?' assessment-table'+(count>=8?' assessment-table-wide':''):'');
 const t=el('table',undefined,wrap),h=el('tr',undefined,el('thead',undefined,t));
 // Explicit, balanced two-line headings keep the eight-column DO table
 // readable in the browser and in the PDF (without breaking words).
 const oxygenHeadings={
  'Recorded result':'Recorded\nresult',
  'Water temperature (°C)':'Water temp.\n(°C)',
  'Oxygen saturation (%, calculated)':'O₂ saturation\n(%, calculated)',
  'Saturation assessment':'Saturation\nassessment',
  'Change / direction':'Change /\ndirection'
 };
 columns.flat().forEach(x=>el('th',count===8&&graded?(oxygenHeadings[x]||x):x,h));
 const body=el('tbody',undefined,t);
 rows.forEach(r=>{
  const tr=el('tr',undefined,body);
  r.forEach((x,i)=>{
   const td=el('td',undefined,tr);
   if(columns[i].length===2){
    const rated=x&&typeof x==='object'&&x.assessment;
    td.textContent=String(rated?x.recorded:x);
    const assessmentCell=el('td',undefined,tr);
    if(rated){
     const label=el('span',x.assessment.label,assessmentCell);
     label.className='result-grade';label.dataset.grade=x.assessment.level;
     label.style.color=gradeText[x.assessment.level];label.style.fontWeight='600';label.style.display='inline-block';
    }else assessmentCell.textContent='—';
   }else{
    td.textContent=String(x);
    if(x==='Improving')td.className='better';
    if(x==='Deteriorating')td.className='worse';
   }
  });
 });
}
function render(root,rows,recipient='Environment Agency',period='All available dates',contextRows=rows,focus=''){root.replaceChildren();root.dataset.reportScope=focus?'single':'all';root.dataset.reportDate=new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/London'});el('h2','Grand Union Canal – Water Quality Monitoring Report',root);el('p','Prepared for: '+recipient+' by Urbanwise. London and Queen’s Park Trust · Canal Watch | '+root.dataset.reportDate,root);el('p',`${rows.length} records. Citizen-science screening results; not a regulatory classification. Changes compare successive valid dated results, not statistically established trends. Nutrient and turbidity summaries use median bands; numeric results use arithmetic means. Coliform summaries use positive/negative detection. Unrecognised values are retained but excluded from calculations. Sampling time uses the separate Sample Time field; generated timestamps are ignored. Secchi Tube turbidity takes precedence over the secondary field; threshold qualifiers are retained and turbidity results are shown in NTU. Known spreadsheet-formatted nitrate bands (01-Feb, 02-May, 05-Oct) are interpreted as 1–2, 2–5 and 5–10 mg/L respectively; original source values are unchanged. Nutrient summaries use recorded bands rather than stored midpoints. Oxygen saturation is estimated from paired dissolved oxygen and water temperature using the existing Canal Watch reference table (0–8 ppm, 2–30°C); no extrapolation or pressure correction. Saturation changes are descriptive, not automatically improvements or deterioration.`,root);el('p','Salinity (ppt): measured using a chloride-based test, as specified in the test kit instructions. Legacy chloride-labelled source readings are assumed to have been recorded in ppt; no numerical conversion has been applied.',root);el('p','Canal Watch screening grades apply to individual measurements, not whole-site ecological or bathing-water status. Nitrate: Good ≤1, Fair >1–2, Poor >2 mg/L; Phosphate: Good ≤0.1, Fair >0.1–0.2, Poor >0.2 mg/L (recorded test bands). The turbidity, pH, dissolved oxygen, BOD and estimated oxygen saturation interpretations follow the existing project methods. Elevated coliform uses the project screening threshold (20 represents >20/100 mL); a further elevated result at the same site on a later recorded date within the reporting period is Very Poor. Temperature and salinity have no agreed grading thresholds. Means and median bands are descriptive, not graded.',root);el('p','Reporting period: '+period,root);const sites=sitesFor(rows);const dated=rows.filter(r=>r.key).sort((a,b)=>a.key.localeCompare(b.key));el('h3','Overall report summary',root);el('p',`${sites.length} sampling sites · ${rows.length} records · Recorded dates: ${dated.length?ukDate(dated[0])+' – '+ukDate(dated.at(-1)):'Not available'}`,root);if(!focus&&sites.length>1)table(root,['Parameter','Valid results','Mean / median band'],params.map((p,i)=>{const all=rows.map(r=>value(r.values[i],p));const count=all.filter(v=>v!==null).length;return [p[0]+(p[1]?' ('+p[1]+')':''),count||'No results recorded',summary(all,p)];}).flatMap((row,i)=>{if(i!==DO_INDEX)return [row];const sat=satSummary(rows);return [row,[sat[0],sat[1]||'No results recorded',sat[2]]];}));el('h3','Site Summary',root);const total=contextRows.length,share=n=>total?(100*n/total).toFixed(1)+'%':'—';el('p',`Total sample records across all sites: ${total}. Site percentages are shares of this total within the reporting period.`,root);table(root,['Sampling site','Test samples','Share of all samples','First sample','Latest sample'],sites.map(site=>{const rs=rows.filter(r=>r.site===site),ds=rs.filter(r=>r.key).sort((a,b)=>a.key.localeCompare(b.key));return [site,rs.length,share(rs.length),ds.length?ukDate(ds[0]):'Not available',ds.length?ukDate(ds.at(-1)):'Not available'];}));for(const site of sites){const rs=rows.filter(r=>r.site===site),section=el('section',undefined,root);section.className='site';el('h3',site,section);el('p',`${rs.length} of ${total} sample records across all sites (${share(rs.length)})`,section);table(section,['Parameter','Valid results','Mean / median band','Latest dated result / assessment','Direction'],params.map((p,i)=>{const all=rs.map(r=>value(r.values[i],p)),valid=rs.filter(r=>r.key&&value(r.values[i],p)!==null);const a=valid.at(-2),b=valid.at(-1);return [p[0]+(p[1]?' ('+p[1]+')':''),all.filter(v=>v!==null).length,summary(all,p),b?resultValue(b,i,rs):'—',a&&b&&a.key!==b.key?direction(value(a.values[i],p),value(b.values[i],p),p):'—'];}).flatMap((row,i)=>i===DO_INDEX?[row,satSummary(rs)]:[row]).map(row=>row[1]===0?[row[0],'No results recorded','—','—','—']:row));params.forEach((p,i)=>{const block=el('div',undefined,section);block.className='measurement-section';block.dataset.metric=String(i);el('h4',p[0]+(p[1]?' ('+p[1]+')':''),block);if(!rs.some(r=>value(r.values[i],p)!==null)){el('p',rs.some(r=>r.values[i])?'No valid results recorded. Unrecognised recorded values are listed below.':'No results recorded for this reporting period.',block);if(!rs.some(r=>r.values[i]))return;}if(i===DO_INDEX){const sat=satSummary(rs);if(sat[1]===0)el('p','Oxygen saturation: no results available.',block);else table(block,['Dissolved O₂ summary','Valid results','Average','Latest / assessment','Direction'],[['Oxygen saturation (%)',...sat.slice(1)]]);}let prev=null,prevKey='';table(block,['Sample date','Time','Recorded result / assessment',...(i===DO_INDEX?['Water temperature (°C)','Oxygen saturation (%, calculated)']:[]),'Change / direction'],rs.map(r=>{const v=value(r.values[i],p),d=r.key&&prevKey&&r.key!==prevKey?direction(prev,v,p):'—';if(v!==null&&r.key){prev=v;prevKey=r.key;}return [ukDate(r)||'Not recorded',r.time||'—',resultValue(r,i,rs),...(i===DO_INDEX?[r.values[TEMP_INDEX]||'Not recorded',saturationValue(r)]:[]),d];}));});}}
function csvBlob(rows){const quote=x=>'"'+String(x??'').replace(/^[=+@\-](?=[^\d])/,m=>"'"+m).replace(/"/g,'""')+'"';const fields=['Site Name','Sample Date','Sample Time','ObjectID',...params.map(p=>['Salinity','Turbidity','Dissolved oxygen','Biochemical oxygen demand'].includes(p[0])?`${p[0]} (${p[1]})`:p[0]),'Oxygen saturation (%, calculated)'];const sorted=[...rows].sort((a,b)=>a.site.localeCompare(b.site,'en-GB')||(a.key&&b.key?a.key.localeCompare(b.key):a.key?-1:b.key?1:0));const lines=[fields,...sorted.map(r=>[r.site,ukDate(r),r.time,r.raw.ObjectID,...r.values,saturation(r)===null?'':saturation(r).toFixed(1)])].map(r=>r.map(quote).join(',')).join('\r\n');return new Blob(['\uFEFF',lines],{type:'text/csv;charset=utf-8'});}
function download(rows){const url=URL.createObjectURL(csvBlob(rows));const a=document.createElement('a');a.href=url;a.download='canal-watch-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
return {sourceColumns,measurementText,nitrateBand,sampleTime,csvRows,parse,sitesFor,render,download,csvBlob,summary,value,direction,params,saturation,filterPeriod,validDateKey,assessment,saturationAssessment};})();
