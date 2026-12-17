import {readFile,writeFile,appendFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=fileURLToPath(new URL('../',import.meta.url));
const runFile=resolve(base,'.cw-monthly-run.json');
const url='https://jjepxsrvqcwprjwcxekj.supabase.co';
const publicKey='sb_publishable_zhLETs1BxtRGVUVpG_o2UA_jdjmraIS';
async function gateway(action,fields={}){
 const secret=process.env.CW_MONTHLY_TOKEN;
 if(!secret||secret.length<32)throw Error('Missing worker secret');
 const res=await fetch(url+'/functions/v1/canal-watch-monthly',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','x-cw-monthly-token':secret},body:JSON.stringify({action,...fields}),signal:AbortSignal.timeout(60000)});
 if(!res.ok)throw Error('Worker gateway HTTP '+res.status);
 return res.json();
}
export function monthRange(month,offset=0){
 if(!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(month))throw Error('Invalid month');
 const [y,m]=month.split('-').map(Number);
 return [new Date(Date.UTC(y,m-1+offset,1)).toISOString().slice(0,10),new Date(Date.UTC(y,m+offset,0)).toISOString().slice(0,10)];
}
async function build(run){
 const {chromium}=await import('playwright');
 const csv=await readFile(resolve(base,'freshwater.csv'),'utf8');
 const ranges=[monthRange(run.month_start),monthRange(run.month_start,-1),monthRange(run.month_start,-12)];
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.route('**/*',r=>r.abort());
  await page.setContent('<!doctype html><html lang="en"><body><article id="report"></article></body></html>');
  for(const path of ['automation/node_modules/pdfmake/build/pdfmake.min.js','automation/node_modules/pdfmake/build/vfs_fonts.js','admin/jszip.min.js','admin/environment-agency-report.js','admin/report-charts.js','admin/quality.js','admin/report-pdf.js'])await page.addScriptTag({path:resolve(base,path)});
  return await page.evaluate(async({csv,run,ranges})=>{
   const all=CanalReport.parse(csv), groups=ranges.map(([a,b])=>CanalReport.filterPeriod(all,a,b)),rows=groups[0];
   if(!rows.length)return {count:0};
   const root=document.getElementById('report'),uk=d=>d.split('-').reverse().join('/'),period=ranges[0].map(uk).join(' – ');
   const known=CanalReport.sitesFor(CanalReport.filterPeriod(all,'',ranges[0][1]));
   CanalReport.render(root,rows,run.recipient,period,rows,'');
   root.dataset.reportDate=run.report_date;
   root.querySelector('h2').textContent='Grand Union Canal – Monthly Water Quality Report';
   const first=root.querySelector('.site');
   const add=(tag,s,parent=root)=>{const e=document.createElement(tag);e.textContent=s;if(parent===root)root.insertBefore(e,first);else parent.append(e);return e;};
   const table=(headers,lines)=>{const wrap=add('div','');wrap.className='table-wrap';const t=add('table','',wrap);for(const [i,values] of [headers,...lines].entries()){const tr=add('tr','',t);for(const v of values)add(i?'td':'th',String(v),tr);}};
   add('h3','Monthly comparison');
   add('p','Report revision '+run.revision+'. All sites; previous calendar month and equivalent month one year earlier. Different sample coverage can affect comparisons; these are descriptive results, not established trends.');
   const names=['Reporting month','Previous month','Same month last year'];
   table(['Period','Date range','Sample records','Sites sampled'],groups.map((g,i)=>[names[i],ranges[i].map(uk).join(' – '),g.length,CanalReport.sitesFor(g).length]));
   const metricRows=CanalReport.params.map((p,i)=>[p[0]+(p[1]?' ('+p[1]+')':''),...groups.map(g=>{const v=g.map(r=>CanalReport.value(r.values[i],p)).filter(x=>x!==null);return CanalReport.summary(v,p)+(v.length?' (n='+v.length+')':'');})]);
   table(['Parameter',...names],metricRows);
   const no=known.filter(s=>!rows.some(r=>r.site===s));
   add('h3','Sites without samples');
   add('p',no.length?no.length+' historically recorded sites had no samples this month: '+no.join('; '):'All historically recorded sites had samples this month.');
   add('p','Coverage uses sites present in the source CSV up to the end of the reporting month, not the survey scheduling register.');
   const scan=CanalQuality.inspect(csv,run.today);
   const dateKey=r=>{const s=String(r.date||'').trim(),m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:$|\s|T)/);return CanalReport.validDateKey(m?m[3]+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0'):s);};
   const monthRows=scan.rows.filter(r=>{const d=dateKey(r);return d>=ranges[0][0]&&d<=ranges[0][1];});
   const ids=new Set(monthRows.map(r=>r.index)),issues=scan.issues.filter(i=>ids.has(i.row));
   add('h3','Data quality review');
   add('p',monthRows.length+' dated source records screened; '+new Set(issues.map(i=>i.row)).size+' flagged. '+['Critical','Warning','Advisory'].map(s=>s+': '+issues.filter(i=>i.severity===s).length).join(' · ')+'. Flags request review, not automatic corrections.');
   const undated=scan.rows.filter(r=>!dateKey(r)).length;
   if(undated)add('p',undated+' source records have missing or invalid dates and cannot be assigned to this month. Review them in Data Quality Review.');
   if(scan.missingColumns.length)add('p','Source fields unavailable: '+scan.missingColumns.join(', '));
   if(issues.length)table(['Site / record','Severity','Check','Detail'],issues.map(i=>[i.site+' / '+(i.id||'row '+i.row),i.severity,i.check,i.detail]));
   const metrics=CanalReport.params.flatMap((p,i)=>run.metrics.includes(p[0])?[String(i)]:[]);
   if(run.metrics.includes('Oxygen saturation (estimated)'))metrics.push('sat');
   CanalCharts.render(root,rows,{samples:true,comparison:true,trends:true,metrics},rows,known,'');
   const pdf=await CanalPDF.buffer(root);
   if(String.fromCharCode(...pdf.slice(0,4))!=='%PDF')throw Error('Invalid PDF');
   const zip=new JSZip();zip.file('report.pdf',pdf);zip.file('report.csv',await CanalReport.csvBlob(rows).arrayBuffer());
   const result=await zip.generateAsync({type:'base64',compression:'DEFLATE'});
   return {count:rows.length,base64:result};
  },{csv,run,ranges});
 }finally{await browser.close();}
}
async function main(){
 const phase=process.argv[2];
 if(phase==='claim'){
  const {run}=await gateway('claim');
  if(run)await writeFile(runFile,JSON.stringify(run));
  if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,'run='+Boolean(run)+'\n');
  console.log(run?'Monthly report claimed':'No monthly report due');return;
 }
 const run=JSON.parse(await readFile(runFile,'utf8'));
 if(phase==='fail'){await gateway('end',{id:run.id,state:'failed'});return;}
 if(phase!=='generate')throw Error('Unknown phase');
 let stage='generating report';
 try{
  const result=await build(run);
  if(!result.count){await gateway('end',{id:run.id,state:'empty'});console.log('No samples for month');return;}
  const bytes=Buffer.from(result.base64,'base64');
  if(bytes.length>20*1024*1024)throw Error('Archive size limit');
  stage='preparing archive';const {path,token}=await gateway('prepare',{id:run.id,count:result.count});
  if(path!==run.id+'/report.zip'||!token)throw Error('Unexpected archive path');
  stage='uploading archive';const {createClient}=await import('@supabase/supabase-js');
  const client=createClient(url,publicKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {error}=await client.storage.from('canal-watch-report-archive').uploadToSignedUrl(path,token,new Blob([bytes],{type:'application/zip'}),{contentType:'application/zip'});
  if(error)throw Error('Upload failed');
  stage='finishing archive';await gateway('finish',{id:run.id});
  console.log('Archived monthly report: '+run.month_start+', revision '+run.revision+', '+result.count+' records');
 }catch{throw Error('Monthly report failed while '+stage);}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1;});
