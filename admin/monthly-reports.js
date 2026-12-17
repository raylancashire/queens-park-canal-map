'use strict';
const CanalMonthly=(()=>{
 const $=id=>document.getElementById(id);
 let client,allowed,superAdmin,ticket=0,busy=false,settings=null,runs=[];
 const names=['Nitrate','Phosphate','Turbidity','Temperature','pH','Coliform bacteria','Dissolved oxygen','Biochemical oxygen demand','Salinity','Oxygen saturation (estimated)'];
 const status=s=>$('monthly-status').textContent=s;
 const display=d=>d?new Date(d).toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'short',timeStyle:'short'}):'—';
 const monthLabel=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
 function previousMonth(){
  const a=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const get=t=>Number(a.find(p=>p.type===t).value);
  const y=get('year'),m=get('month'),d=get('day');
  return {month:new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,10),day:d,next:new Date(Date.UTC(y,m,1)).toISOString().slice(0,10)};
 }
 function controls(){
  const edit=!!settings&&allowed()&&superAdmin()&&!busy;
  $('monthly-fields').disabled=!edit;
  $('monthly-queue').hidden=!superAdmin();
  $('monthly-queue').disabled=!edit||runs.some(r=>['queued','running'].includes(r.state));
  $('monthly-refresh').disabled=busy;
 }
 function draw(){
  $('monthly-enabled').checked=settings.enabled;$('monthly-day').value=settings.run_day;$('monthly-recipient').value=settings.recipient;
  for(const e of $('monthly-metrics').querySelectorAll('input'))e.checked=settings.metrics.includes(e.value);
  const body=$('monthly-runs');body.replaceChildren();
  for(const r of runs){const tr=document.createElement('tr');const state=({queued:'Queued',running:'Running',ready:'Archived',empty:'No samples',failed:'Failed'})[r.state]||r.state;
   for(const v of [monthLabel(r.month_start),r.revision,state,r.sample_count??'—',display(r.finished_at||r.started_at||r.queued_at),r.message]){const td=document.createElement('td');td.textContent=v;tr.append(td);}body.append(tr);}
  if(!runs.length){const tr=body.insertRow(),td=tr.insertCell();td.colSpan=6;td.textContent='No monthly runs yet.';}
  const p=previousMonth(),pending=runs.find(r=>['queued','running'].includes(r.state));
  $('monthly-next').textContent=pending?'Pending: '+monthLabel(pending.month_start)+' (revision '+pending.revision+').':!settings.enabled?'Automatic schedule disabled.':runs.some(r=>r.month_start===p.month)?'This reporting month has already been attempted. Next scheduled check for a new month: '+settings.run_day+' '+monthLabel(p.next)+'.':p.day>=settings.run_day?'Previous month is due at the next daily workflow check.':'Previous month is due on day '+settings.run_day+' of this month.';
  controls();
 }
 async function load(){
  if(!allowed())return;const t=++ticket;settings=null;busy=true;controls();status('Loading monthly schedule…');
  try{
   const [s,r]=await Promise.all([client.from('cw_monthly_settings').select('enabled,run_day,recipient,metrics').eq('id',1).single(),client.from('cw_monthly_runs').select('month_start,revision,state,sample_count,finished_at,started_at,queued_at,message').order('month_start',{ascending:false}).order('revision',{ascending:false}).limit(30)]);
   if(t!==ticket||!allowed())return;if(s.error||r.error||!s.data)throw Error('Monthly reporting setup is not available.');
   settings=s.data;runs=r.data||[];draw();status(superAdmin()?'Schedule settings loaded.':'Read-only schedule and run history.');
  }catch{if(t===ticket)status('Monthly reporting is unavailable. Check the v56 SQL installation and administrator access.');}
  finally{if(t===ticket){busy=false;controls();}}
 }
 function clear(){++ticket;settings=null;runs=[];busy=false;$('monthly-panel').open=false;$('monthly-runs').replaceChildren();$('monthly-next').textContent='';$('monthly-recipient').value='';controls();}
 async function save(e){e.preventDefault();if(!settings||!allowed()||!superAdmin()||busy)return;
  const t=ticket;busy=true;controls();try{const {error}=await client.rpc('cw_monthly_config',{p_enabled:$('monthly-enabled').checked,p_day:Number($('monthly-day').value),p_recipient:$('monthly-recipient').value.trim(),p_metrics:[...$('monthly-metrics').querySelectorAll('input:checked')].map(e=>e.value)});if(error)throw error;if(t===ticket){await load();if(settings)status('Schedule settings saved.');}}
  catch{if(t===ticket)status('Unable to save schedule settings. Check the recipient and day.');}finally{if(t===ticket){busy=false;controls();}}
 }
 async function queue(){if(!settings||!allowed()||!superAdmin()||busy)return;
  if(!confirm('Queue a report for '+monthLabel(previousMonth().month)+' using the saved settings? A repeat creates a new revision.'))return;
  const t=ticket;busy=true;controls();try{const {error}=await client.rpc('cw_monthly_queue');if(error)throw error;if(t===ticket){await load();if(settings)status('Report queued. Run the GitHub workflow now or wait for its next daily check.');}}
  catch{if(t===ticket)status('Unable to queue. Check whether another report is pending.');}finally{if(t===ticket){busy=false;controls();}}
 }
 function init(c,a,s){client=c;allowed=a;superAdmin=s;
  for(const n of names){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=n;label.append(input,document.createTextNode(' '+n));$('monthly-metrics').append(label);}
  $('monthly-form').addEventListener('submit',save);$('monthly-queue').onclick=queue;$('monthly-refresh').onclick=load;
 }
 return {init,load,clear};
})();
