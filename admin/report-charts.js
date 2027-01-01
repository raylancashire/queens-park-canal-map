'use strict';
const CanalCharts=(()=>{
 const metrics=()=>[...CanalReport.params.map((p,i)=>({id:String(i),name:p[0],unit:p[1],bands:p[3]||(p[0]==='Coliform bacteria'?['Negative','Positive']:null),get:r=>CanalReport.value(r.values[i],p)})),{id:'sat',name:'Oxygen saturation (estimated)',unit:'%',get:CanalReport.saturation}];
 const TEMP_INDEX=CanalReport.params.findIndex(p=>p[0]==='Temperature');
 const tempMetric={id:'temp',name:'Water temperature',unit:'°C',get:r=>CanalReport.value(r.values[TEMP_INDEX],CanalReport.params[TEMP_INDEX])};
 function setup(root,onChange){
  for(const m of metrics()){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=m.id;input.name='chart-metric';input.checked=true;label.append(input,document.createTextNode(m.name));root.append(label);}
  root.closest('fieldset').addEventListener('change',onChange);
 }
 function options(){const enabled=document.getElementById('charts-enabled').checked;return {samples:true,comparison:enabled,trends:enabled,metrics:enabled?[...document.querySelectorAll('[name="chart-metric"]:checked')].map(e=>e.value):[]};}
 const ns='http://www.w3.org/2000/svg';
 function node(parent,tag,attrs={},text){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;parent.append(e);return e;}
 function chart(parent,title,caption,draw,height=280,chartWidth=520,coverageChart=false){const box=document.createElement('div');box.className=coverageChart?'report-chart report-chart--coverage':'report-chart';if(coverageChart)box.style.setProperty('--coverage-min-width',chartWidth+'px');const heading=document.createElement('h4');heading.textContent=title;box.append(heading);const svg=node(box,'svg',{xmlns:ns,width:chartWidth,height,viewBox:`0 0 ${chartWidth} ${height}`,role:'img','aria-label':title});node(svg,'rect',{width:chartWidth,height,fill:'#ffffff'});draw(svg,chartWidth);const p=document.createElement('p');p.textContent=caption;box.append(p);const enlarge=document.createElement('button');enlarge.type='button';enlarge.className='chart-enlarge';enlarge.textContent='Enlarge chart';enlarge.setAttribute('aria-label','Enlarge '+title);box.append(enlarge);const open=()=>{if(box.querySelector('dialog'))return;const dialog=document.createElement('dialog');dialog.className='chart-dialog';dialog.setAttribute('aria-label',title);const bar=document.createElement('div');bar.className='chart-dialog-bar';const h=document.createElement('h3');h.textContent=title;const close=document.createElement('button');close.type='button';close.textContent='Close';close.autofocus=true;close.onclick=()=>dialog.close();bar.append(h,close);const wide=Math.max(chartWidth,Math.min(1080,Math.floor(window.innerWidth*.96)-40));const expanded=node(document.createDocumentFragment(),'svg',{xmlns:ns,width:wide,height,viewBox:`0 0 ${wide} ${height}`,role:'img','aria-label':title});node(expanded,'rect',{width:wide,height,fill:'#ffffff'});draw(expanded,wide);dialog.append(bar,expanded,p.cloneNode(true));dialog.addEventListener('close',()=>{dialog.remove();if(enlarge.isConnected)enlarge.focus();});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});box.append(dialog);dialog.showModal();};enlarge.onclick=open;svg.addEventListener('click',open);parent.append(box);}
 const txt=(s,x,y,t,extra={})=>node(s,'text',{x,y,'font-size':10,fill:'#24372c',...extra},t);
 const line=(s,x1,y1,x2,y2,stroke='#dce5df')=>node(s,'line',{x1,y1,x2,y2,stroke,'stroke-width':1});
 const dot=(s,x,y,recorded,color='#246348')=>{const d=node(s,'circle',{cx:x,cy:y,r:3.5,fill:color});if(recorded!==undefined)node(d,'title',{},recorded);return d;};
 const shortDate=iso=>iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(2,4);
 const isPH=m=>m.name==='pH';
 const decimalMetric=m=>isPH(m)||m.name==='Dissolved oxygen'||m.id==='sat';
 const tickLabel=(m,v,step)=>decimalMetric(m)?v.toFixed(Math.min(10,Math.max(1,Math.ceil(-Math.log10(step))+1))):String(Number(v.toPrecision(4)));
 const referenceText=(m,values)=>isPH(m)?' Indicative freshwater range 6.5–8.5 (US EPA general guidance, not a UK regulatory limit); neutral pH 7.0. Observed minimum '+Math.min(...values)+'; maximum '+Math.max(...values)+'.':'';
 function phGuides(s,m,map,lo,hi,horizontal){if(!isPH(m))return;const a=map(6.5),b=map(8.5);node(s,'rect',horizontal?{x:Math.min(a,b),y:lo,width:Math.abs(a-b),height:hi-lo,fill:'#e0f0e4'}:{x:lo,y:Math.min(a,b),width:hi-lo,height:Math.abs(a-b),fill:'#e0f0e4'});}
 function phNeutral(s,m,map,lo,hi,horizontal){if(!isPH(m))return;for(const v of [6.5,7,8.5]){const at=map(v),l=horizontal?line(s,at,lo,at,hi,v===7?'#526e9d':'#669578'):line(s,lo,at,hi,at,v===7?'#526e9d':'#669578');l.setAttribute('stroke-dasharray',v===7?'5 3':'2 3');} }
 
 function scale(m,values){if(m.bands)return {min:0,max:m.bands.length-1,ticks:m.bands.map((label,v)=>({v,label}))};let min=Math.min(...values),max=Math.max(...values);if(isPH(m)){min=Math.min(Math.floor(min),6);max=Math.max(Math.ceil(max),9);const ticks=[...new Set([min,6,6.5,7,8,8.5,9,max])].sort((a,b)=>a-b).map(v=>({v,label:v.toFixed(1)}));return {min,max,ticks};}if(min===max){const pad=Math.abs(min)*.1||1;min-=pad;max+=pad;}return {min,max,ticks:Array.from({length:5},(_,i)=>{const v=min+(max-min)*i/4;return {v,label:tickLabel(m,v,(max-min)/4)};})};}
 const label=m=>m.name+(m.unit&&!m.bands?' ('+m.unit+')':m.bands&&m.name!=='Coliform bacteria'?' ('+m.unit+', bands)':'');
 // Equal chart values on consecutive distinct recorded dates. Multiple readings
 // on a date must agree; missing, invalid or conflicting readings break a run.
 function recurringRuns(dated){
  const days=new Map();
  for(const p of dated){if(!days.has(p.date))days.set(p.date,[]);days.get(p.date).push(p.v);}
  const runs=[];let run=[];
  const flush=()=>{if(run.length>=2)runs.push(run);run=[];};
  for(const [date,values] of [...days].sort((a,b)=>a[0].localeCompare(b[0]))){
   const v=values[0];
   if(!Number.isFinite(v)||!values.every(n=>Number.isFinite(n)&&n===v)){flush();continue;}
   if(run.length&&run[0].v!==v)flush();
   run.push({date,v});
  }
  flush();return runs;
 }
 function recurringCaption(m,runs){
  if(!runs.length)return '';
  const status=m.bands?'Same reported category/band, not necessarily identical concentrations.':'Same plotted value.';
  const valueText=v=>m.bands?m.bands[v]+(m.name==='Coliform bacteria'?'':m.unit?' '+m.unit:''):m.id==='sat'?v.toFixed(1)+'%':String(v)+(m.unit?' '+m.unit:'');
  const details=runs.slice(0,4).map(run=>valueText(run[0].v)+' on '+run.length+' consecutive sampling dates ('+shortDate(run[0].date)+'–'+shortDate(run.at(-1).date)+')');
  return ' Purple lines and outlined points highlight recurring results on consecutive distinct sampling dates. '+status+' Missing or conflicting readings break a run. Recurring results: '+details.join('; ')+(runs.length>4?'; '+(runs.length-4)+' more recurring '+(runs.length-4===1?'period':'periods')+' highlighted in the chart':'')+'.';
 }
 function trend(parent,m,rs){const dated=rs.filter(r=>r.key).map(r=>({date:r.key.slice(0,10),v:m.get(r),recorded:m.id==='sat'?(m.get(r)===null?'Not available':m.get(r).toFixed(1)+'%'):r.values[Number(m.id)]})).filter(p=>CanalReport.validDateKey(p.date)).sort((a,b)=>a.date.localeCompare(b.date));const points=dated.filter(p=>p.v!==null);if(!points.length)return;const recurring=recurringRuns(dated);const showTemp=m.name==='Dissolved oxygen'||m.id==='sat';const tempDated=showTemp?rs.filter(r=>r.key).map(r=>({date:r.key.slice(0,10),v:tempMetric.get(r),recorded:r.values[TEMP_INDEX]})).filter(p=>CanalReport.validDateKey(p.date)).sort((a,b)=>a.date.localeCompare(b.date)):[];const tempPoints=tempDated.filter(p=>p.v!==null);const a=scale(m,points.map(p=>p.v)),ta=showTemp&&tempPoints.length?scale(tempMetric,tempPoints.map(p=>p.v)):null,left=72,bottom=236;const times=points.map(p=>Date.parse(p.date)),allTimes=[...new Set([...times,...tempPoints.map(p=>Date.parse(p.date))])].sort((x,y)=>x-y),start=Math.min(...allTimes),end=Math.max(...allTimes);const right=showTemp&&tempPoints.length?460:500;const x=t=>start===end?(left+right)/2:left+(t-start)/(end-start)*(right-left);const title=showTemp&&tempPoints.length?label(m)+' and water temperature (°C) – dated results':label(m)+' – dated results';const extraCaption=showTemp&&tempPoints.length?' Blue dashed line shows water temperature on the right-hand axis.':'';chart(parent,title,'Dots show valid dated samples; lines connect consecutive valid readings on different dates. Missing or invalid dated readings break the line. Lines are visual guides, not estimated measurements.'+extraCaption+referenceText(m,points.map(p=>p.v))+recurringCaption(m,recurring),(s,width)=>{const plotRight=showTemp&&tempPoints.length?width-60:width-20;const px=t=>start===end?(left+plotRight)/2:left+(t-start)/(end-start)*(plotRight-left);const dual=showTemp&&tempPoints.length;const legendLabels=[label(m),'Water temperature (°C)'];const font='Arial, sans-serif';const ctx=dual?document.createElement('canvas').getContext('2d'):null;if(ctx)ctx.font='9px Arial';const textWidth=t=>ctx?ctx.measureText(t).width:t.length*9;const secondX=left+22+textWidth(legendLabels[0])+14;const wrapLegend=dual&&secondX+22+textWidth(legendLabels[1])+8>width;const top=dual?(wrapLegend?38:26):12;const y=v=>bottom-(v-a.min)/(a.max-a.min)*(bottom-top),ty=ta?(v=>bottom-(v-ta.min)/(ta.max-ta.min)*(bottom-top)):null;if(dual){const legend=(lx,ly,text,color,dashed)=>{const l=line(s,lx,ly,lx+16,ly,color);l.setAttribute('stroke-width','2');if(dashed)l.setAttribute('stroke-dasharray','6 4');dot(s,lx+8,ly,'',color).setAttribute('r','3');txt(s,lx+22,ly+3,text,{'font-size':9,'font-family':font,fill:color});};legend(left,12,legendLabels[0],'#246348',false);legend(wrapLegend?left:secondX,wrapLegend?25:12,legendLabels[1],'#3f6da8',true);}phGuides(s,m,y,left,plotRight,false);for(const t of a.ticks){line(s,left,y(t.v),plotRight,y(t.v));txt(s,left-5,y(t.v)+3,t.label,{'text-anchor':'end'});}phNeutral(s,m,y,left,plotRight,false);if(showTemp&&tempPoints.length&&ta){for(const t of ta.ticks){txt(s,plotRight+6,ty(t.v)+3,t.label,{'text-anchor':'start',fill:'#3f6da8'});}const ra=line(s,plotRight,top,plotRight,bottom,'#3f6da8');ra.setAttribute('stroke-width','1.2');}const dates=allTimes;const chosen=dates.filter((t,i)=>i===0||i===dates.length-1);for(const t of dates.slice(1,-1)){if(chosen.every(u=>Math.abs(px(t)-px(u))>=65))chosen.push(t);}chosen.sort((a,b)=>a-b);for(const t of chosen){const at=px(t);line(s,at,bottom,at,bottom+5,'#82988a');txt(s,at,bottom+18,shortDate(new Date(t).toISOString().slice(0,10)),{'text-anchor':dates.length===1?'middle':t===start?'start':t===end?'end':'middle'});}points.forEach(p=>line(s,px(Date.parse(p.date)),bottom,px(Date.parse(p.date)),y(p.v),'#e1e3e5'));line(s,left,top,left,bottom,'#82988a').setAttribute('stroke-width','1.5');line(s,left,bottom,plotRight,bottom,'#82988a').setAttribute('stroke-width','1.5');if(showTemp&&tempPoints.length&&ty){let prevTemp=null;for(const p of tempDated){if(p.v===null){prevTemp=null;continue;}if(prevTemp&&prevTemp.date!==p.date){const l=line(s,px(Date.parse(prevTemp.date)),ty(prevTemp.v),px(Date.parse(p.date)),ty(p.v),'#3f6da8');l.setAttribute('stroke-width','2');l.setAttribute('stroke-dasharray','6 4');}prevTemp=p;}tempPoints.forEach(p=>dot(s,px(Date.parse(p.date)),ty(p.v),shortDate(p.date)+': '+p.recorded+'°C','#3f6da8'));}let previous=null;for(const p of dated){if(p.v===null){previous=null;continue;}if(previous&&previous.date!==p.date)line(s,px(Date.parse(previous.date)),y(previous.v),px(Date.parse(p.date)),y(p.v),'#246348').setAttribute('stroke-width','2');previous=p;}points.forEach(p=>dot(s,px(Date.parse(p.date)),y(p.v),shortDate(p.date)+': '+p.recorded));
  // Draw the recurrence overlay after the original series so the flat segments
  // remain visible without changing the existing green/blue chart semantics.
  for(const run of recurring){
   const color='#793b91',first=run[0],last=run.at(-1);
   line(s,px(Date.parse(first.date)),y(first.v),px(Date.parse(last.date)),y(last.v),color).setAttribute('stroke-width','3');
   for(const p of run){
    const marker=node(s,'circle',{cx:px(Date.parse(p.date)),cy:y(p.v),r:4.5,fill:'#ffffff',stroke:color,'stroke-width':2});
    const originals=dated.filter(q=>q.date===p.date&&q.v===p.v).map(q=>q.recorded);
    node(marker,'title',{},shortDate(p.date)+': '+[...new Set(originals)].join(' / ')+' — recurring result ('+run.length+' consecutive sampling dates)');
   }
  }
 });}
 function comparison(parent,m,rows,sites,focus){
 const all=sites.map(site=>({site,points:rows.filter(r=>r.site===site&&m.get(r)!==null).map(r=>({v:m.get(r),date:CanalReport.validDateKey(r.key),recorded:m.id==='sat'?m.get(r).toFixed(1)+'%':r.values[Number(m.id)]}))})).filter(p=>p.points.length);
 if(!all.length)return;const values=all.flatMap(p=>p.points.map(q=>q.v)),a=scale(m,values),left=185;
 const section=document.createElement('div');section.className='comparison-section';parent.append(section);parent=section;const heading=document.createElement('h4');heading.textContent=label(m)+(focus?' – selected site data':' – all site data');parent.append(heading);const wrap=document.createElement('div');wrap.className='table-wrap';const table=document.createElement('table');const header=table.createTHead().insertRow();for(const h of ['Sampling site','Valid results','Mean / median band']){const th=document.createElement('th');th.textContent=h;header.append(th);}const body=table.createTBody();for(const p of all){const row=body.insertRow(),vs=p.points.map(q=>q.v);for(const v of [p.site,vs.length,m.id==='sat'?(vs.reduce((x,y)=>x+y,0)/vs.length).toFixed(1)+'%':CanalReport.summary(vs,CanalReport.params[Number(m.id)])])row.insertCell().textContent=v;}wrap.append(table);parent.append(wrap);
 for(let i=0;i<all.length;i+=10){const group=all.slice(i,i+10),height=30+group.length*44;chart(parent,label(m)+(focus?' – selected site results':' – all site results')+(all.length>10?' ('+(i+1)+'–'+(i+group.length)+')':''),'Every valid reading in the reporting period is plotted. Identical readings may overlap; counts include overlapping readings. Undated readings are included when no date filter is applied.'+referenceText(m,values),(s,width)=>{const right=width-15,x=v=>left+(v-a.min)/(a.max-a.min)*(right-left),bottom=group.length*44+8;phGuides(s,m,x,8,bottom,true);for(const t of a.ticks){line(s,x(t.v),8,x(t.v),bottom);if(!m.bands||m.bands.length<=7||t.v%2===0||t.v===a.max)txt(s,x(t.v),bottom+14,t.label,{'text-anchor':t.v===a.min?'start':t.v===a.max?'end':'middle','font-size':m.bands?8:10});}phNeutral(s,m,x,8,bottom,true);group.forEach((p,j)=>{const y=25+j*44;const words=p.site.match(/.{1,30}(?:\s|$)|.{1,30}/g)||[p.site];words.slice(0,2).forEach((w,k)=>txt(s,5,y-3+k*11,w.trim()));txt(s,5,y+19,p.points.length+' valid readings',{fill:'#66736c','font-size':9});const bins=new Map();for(const q of p.points){if(!bins.has(q.v))bins.set(q.v,[]);bins.get(q.v).push(q);}for(const [v,qs] of bins){const d=dot(s,x(v),y,qs.map(q=>(q.date?shortDate(q.date):'Undated')+': '+q.recorded).join('\n'));if(qs.length>1){d.setAttribute('r',Math.min(8,3.5+Math.log2(qs.length)));txt(s,x(v),y-10,String(qs.length),{'text-anchor':'middle','font-size':9});}}});},height);}}
 function coverage(parent,rows,sites,focus){
  const sorted=sites.map(site=>({site,count:rows.filter(r=>r.site===site).length})).sort((a,b)=>a.count-b.count||a.site.localeCompare(b.site,'en-GB'));
  if(!sorted.length)return;
  const total=rows.length,max=Math.max(...sorted.map(item=>item.count),1),step=Math.max(1,Math.ceil(max/5)),ceiling=step*5;
  // Keep every site in one chart. Allocate enough logical width for each bar
  // and reserve space for the diagonal site names at the left and bottom.
  const longest=Math.max(...sorted.map(item=>item.site.length)),angle=65*Math.PI/180;
  const left=Math.max(35,Math.ceil(longest*5.2*Math.cos(angle))+8),rightPad=10;
  const width=Math.max(520,left+rightPad+48*sorted.length),height=Math.max(265,225+Math.ceil(longest*5.2*Math.sin(angle)));
  chart(parent,'Sample records per site'+(focus?' – '+focus:''),'Share of all '+total+' sample records across all sites in the reporting period. '+(focus?'Green highlights the site in focus. ':'')+'Percentages rounded to one decimal place.',(s,width)=>{
   const right=width-rightPad,top=25,bottom=205,slot=(right-left)/sorted.length,bw=Math.min(44,slot*.66);
   for(let t=0;t<=5;t++){const y=bottom-t*(bottom-top)/5;line(s,left,y,right,y);txt(s,left-5,y+3,String(t*step),{'text-anchor':'end'});}
   line(s,left,top,left,bottom,'#82988a');line(s,left,bottom,right,bottom,'#82988a');
   sorted.forEach(({site,count},j)=>{
    const pct=total?100*count/total:0,x=left+slot*(j+.5),y=bottom-count/ceiling*(bottom-top),color=!focus||focus===site?'#246348':'#bfc9c3';
    const bar=node(s,'rect',{x:x-bw/2,y,width:bw,height:bottom-y,fill:color});
    node(bar,'title',{},site+': '+count+' ('+pct.toFixed(1)+'%)');
    txt(s,x,y-13,String(count),{'text-anchor':'middle','font-weight':focus===site?'bold':'normal'});
    txt(s,x,y-3,pct.toFixed(1)+'%',{'text-anchor':'middle','font-size':9});
    txt(s,x,bottom+12,site,{'text-anchor':'end',transform:`rotate(-65 ${x} ${bottom+12})`,'font-size':9,'font-weight':focus===site?'bold':'normal'});
   });
  },height,width,true);
 }
 // Month buckets use sample dates (not creation/upload dates), with the same
 // filtered records as the report. A selected site's chart uses the common
 // reporting window so months with no recorded sample are visible.
 function monthlySeries(rows,contextRows=rows,range={}){
  const dates=rows.map(r=>CanalReport.validDateKey(r.key)).filter(Boolean);
  const contextDates=contextRows.map(r=>CanalReport.validDateKey(r.key)).filter(Boolean).sort();
  const month=d=>{const [y,m]=d.slice(0,7).split('-').map(Number);return y*12+m-1;};
  const start=CanalReport.validDateKey(range.from)||contextDates[0]||dates.sort()[0];
  const end=CanalReport.validDateKey(range.to)||contextDates.at(-1)||dates.sort().at(-1);
  if(!start||!end||start>end)return {points:[],undated:rows.length-dates.length};
  const first=month(start),last=month(end),counts=new Map();
  for(const d of dates){const k=month(d);if(k>=first&&k<=last)counts.set(k,(counts.get(k)||0)+1);}
  let accumulated=0;const points=[];
  for(let k=first;k<=last;k++){const year=Math.floor(k/12),m=k%12+1,count=counts.get(k)||0;accumulated+=count;points.push({year,month:m,count,accumulated});}
  return {points,undated:rows.length-dates.length};
 }
 function monthlyTesting(parent,rows,contextRows,focus,range){
  const {points,undated}=monthlySeries(rows,contextRows,range);
  if(!points.length)return;
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const monthLabel=p=>months[p.month-1]+' '+String(p.year).slice(-2);
  const total=points.at(-1).accumulated,maxMonthly=Math.max(1,...points.map(p=>p.count));
  const green='#246348',orange='#b75b10';
  // Keep integer ticks on both axes, with independent scales and headroom.
  const monthlyStep=Math.max(1,Math.ceil(maxMonthly/4));
  const cumulativeStep=Math.max(1,Math.ceil(Math.max(1,total)/4));
  const leftMax=monthlyStep*4,rightMax=cumulativeStep*4;
  // Up to twelve months per panel maintains legibility on a 500-point PDF.
  // Cumulative totals carry forward across panels, never restart.
  for(let offset=0;offset<points.length;offset+=12){
   const group=points.slice(offset,offset+12),segment=points.length>12?' ('+monthLabel(group[0])+' – '+monthLabel(group.at(-1))+')':'';
   const title='Monthly water-testing surveys'+(focus?' – '+focus:'')+segment;
   const caption='Green bars: sample records in each calendar month (left axis). Orange line: accumulated sample records within the reporting period (right axis). '+total+' dated records in total. '+(undated?undated+' undated or invalid-date record(s) omitted from this chart. ':'')+'Zero means no dated records, not necessarily no survey visit. Counts use sample dates, not upload dates.';
   chart(parent,title,caption,(s,width)=>{
    const left=46,right=width-46,top=53,bottom=235,slot=(right-left)/group.length,bw=Math.min(44,slot*.65);
    const py=v=>bottom-v/leftMax*(bottom-top),cy=v=>bottom-v/rightMax*(bottom-top);
    const px=i=>left+slot*(i+.5);
    node(s,'rect',{x:left,y:10,width:15,height:9,fill:green});txt(s,left+21,18,'Monthly samples (left)',{fill:green,'font-size':10});
    line(s,left,32,left+15,32,orange).setAttribute('stroke-width','2.5');dot(s,left+7.5,32,undefined,orange);txt(s,left+21,35,'Accumulated total (right)',{fill:orange,'font-size':10});
    for(let t=0;t<=4;t++){const y=py(t*monthlyStep);line(s,left,y,right,y);txt(s,left-5,y+3,String(t*monthlyStep),{'text-anchor':'end',fill:green});txt(s,right+5,y+3,String(t*cumulativeStep),{'text-anchor':'start',fill:orange});}
    line(s,left,top,left,bottom,green).setAttribute('stroke-width','1.2');line(s,right,top,right,bottom,orange).setAttribute('stroke-width','1.2');line(s,left,bottom,right,bottom,'#82988a');
    group.forEach((p,i)=>{
     const x=px(i),y=py(p.count);
     const b=node(s,'rect',{x:x-bw/2,y,width:bw,height:bottom-y,fill:green,'data-month':p.year+'-'+String(p.month).padStart(2,'0'),'data-count':p.count});
     node(b,'title',{},monthLabel(p)+': '+p.count+' sample record(s)');
     // Label to the left of the line marker, on the bar where space permits.
     const inside=bottom-y>=19;
     txt(s,x-bw*.29,inside?y+13:y-5,String(p.count),{'text-anchor':'middle','font-size':10,'font-weight':'bold',fill:inside?'#ffffff':green});
     txt(s,x,bottom+15,months[p.month-1],{'text-anchor':'middle','font-size':9});
     txt(s,x,bottom+26,String(p.year).slice(-2),{'text-anchor':'middle','font-size':9});
    });
    // Draw line after bars, then labels. A white underlay helps the orange
    // line remain distinguishable when it crosses a green column.
    for(let i=1;i<group.length;i++){
     const a=group[i-1],b=group[i];
     line(s,px(i-1),cy(a.accumulated),px(i),cy(b.accumulated),'#ffffff').setAttribute('stroke-width','4.5');
     line(s,px(i-1),cy(a.accumulated),px(i),cy(b.accumulated),orange).setAttribute('stroke-width','2.5');
    }
    group.forEach((p,i)=>{
     const x=px(i),y=cy(p.accumulated),d=node(s,'circle',{cx:x,cy:y,r:4,fill:orange,stroke:'#ffffff','stroke-width':1.3,'data-total':p.accumulated});
     node(d,'title',{},monthLabel(p)+': '+p.accumulated+' accumulated sample records');
     const text=String(p.accumulated),anchor=i===group.length-1?'end':'start',lx=i===group.length-1?x-7:x+7;
     const ly=y-7;
     // White label backing remains readable against either bar or grid.
     const tw=text.length*6.5+3;
     node(s,'rect',{x:anchor==='end'?lx-tw+1:lx-1,y:ly-10,width:tw,height:12,rx:2,fill:'#ffffff'});
     txt(s,lx,ly,text,{'text-anchor':anchor,'font-size':10,'font-weight':'bold',fill:orange});
    });
   },275,Math.max(520,92+group.length*42));
  }
 }
 function render(root,rows,opt,contextRows=rows,knownSites=CanalReport.sitesFor(contextRows),focus='',range={}){
  const single=root.dataset.reportScope==='single'||Boolean(focus)||CanalReport.sitesFor(rows).length===1;
  const sites=CanalReport.sitesFor(rows),ms=metrics().filter(m=>opt.metrics.includes(m.id));
  const first=root.querySelector('.site'),overview=document.createElement('div');
  if(opt.samples){coverage(overview,contextRows,knownSites,focus);monthlyTesting(overview,rows,contextRows,focus||(single?sites[0]:''),range);}
  if(opt.comparison&&!single&&sites.length>1)ms.forEach(m=>comparison(overview,m,rows,sites,focus));
  for(const child of [...overview.children])root.insertBefore(child,first);
  [...root.querySelectorAll('.site')].forEach(section=>{
   const site=section.querySelector('h3').textContent,rs=rows.filter(r=>r.site===site);
   if(opt.samples&&!single){
    const holder=document.createElement('div');
    if(opt.trends)coverage(holder,contextRows,knownSites,site);
    monthlyTesting(holder,rs,contextRows,site,range);
    const firstMeasurement=section.querySelector('.measurement-section');
    for(const child of [...holder.children])section.insertBefore(child,firstMeasurement);
   }
   if(opt.trends)ms.forEach(m=>{const id=m.id==='sat'?String(CanalReport.params.findIndex(p=>p[0]==='Dissolved oxygen')):m.id;const block=section.querySelector('.measurement-section[data-metric="'+id+'"]');if(block)trend(block,m,rs);});
  });
 }
 return {setup,options,render};
})();
