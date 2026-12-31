'use strict';
const CanalPDF=(()=>{
function reportDate(root){return (root.dataset.reportDate||new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/London'})).replace(/\//g,'-');}
function safeSiteName(name){return String(name).normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,'-').replace(/\s+/g,' ').trim().replace(/[. ]+$/g,'').slice(0,110)||'Sampling Site';}
function filename(root){const site=root.dataset.reportScope==='single'?(root.dataset.reportSite||root.querySelector('.site > h3')?.textContent||'Sampling Site'):'All Sites';return 'Canal Watch Report – '+safeSiteName(site)+' – '+reportDate(root)+'.pdf';}
function zipFilename(root){return 'Canal Watch Reports – All Sites – '+reportDate(root)+'.zip';}
function uniqueFilename(root,used){const base=filename(root);let name=base,n=2;while(used.has(name.toLowerCase()))name=base.replace(/\.pdf$/,' ('+(n++)+').pdf');used.add(name.toLowerCase());return name;}
async function buffer(root){const pdf=await create(root);return new Promise((resolve,reject)=>{try{pdf.getBuffer(resolve);}catch(e){reject(e);}});}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}

async function create(root){
 if(!window.pdfMake)throw Error('PDF library could not load. Refresh and try again.');
 const content=[];
 const siteHeadings=[];
 let measurementId=0;
 function cellText(c){
  const grade=c.querySelector('.result-grade');
  if(grade){
   const colours={excellent:'#006400',good:'#17643c',fair:'#785b00',poor:'#98410f','very-poor':'#a32626',neutral:'#536259'};
   return [{text:grade.textContent,bold:true,color:colours[grade.dataset.grade]||'#536259'}];
  }
  return c.textContent.replace(/^↑ Higher$/,'Higher').replace(/^↓ Lower$/,'Lower');
 }
 function convert(e){
  if(e.matches('.comparison-section')){if(root.dataset.reportScope==='single'||root.querySelectorAll('.site').length===1)return null;const parts=Array.from(e.children).map(convert).filter(Boolean);return {id:`comparison-${++measurementId}`,stack:parts,margin:[0,0,0,5]};}
  if(e.matches('.report-chart'))return {unbreakable:true,stack:[{text:e.querySelector('h4').textContent,style:'h4'},{svg:new XMLSerializer().serializeToString(e.querySelector('svg')),width:500},{text:e.querySelector('p').textContent,fontSize:8,margin:[0,4,0,0]}],margin:[0,0,0,10]};
  if(e.matches('h2,h3,h4'))return {text:e.textContent,style:e.tagName.toLowerCase()};
  if(e.matches('p'))return {text:e.textContent,margin:[0,0,0,7]};
  if(e.matches('.table-wrap')){
   const t=e.querySelector('table'),headers=Array.from(t.rows[0].cells,c=>c.textContent.trim().replace(/\s+/g,' ')),n=headers.length;
   // The monthly overview contains distinct four-column tables. Give the
   // full UK date range a fixed width and distribute comparison values evenly.
   const monthlyPeriods=headers.join('|')==='Period|Date range|Sample records|Sites sampled';
   const monthlyMetrics=headers.join('|')==='Parameter|Reporting month|Previous month|Same month last year';
   const graded=headers.includes('Assessment'),oxygenDetail=graded&&headers.includes('Saturation assessment');
   // Keep the result and its assessment side by side, with space for longer
   // grade descriptions in the eight-column dissolved oxygen table.
   const gradedWidths=graded?(oxygenDetail?[54,34,52,'*',55,66,'*',50]:headers[0]==='Parameter'?[108,48,67,64,'*',60]:headers[0]==='Dissolved O₂ summary'?[105,52,65,68,'*',64]:[65,45,85,'*',78]):null;
   const widths=gradedWidths|| (monthlyPeriods?[110,155,105,'*']:monthlyMetrics?[130,'*','*','*']:n===6?[58,39,'*',72,85,'*']:n===5&&headers[0]==='Sampling site'?['*',60,78,75,75]:n===5?['*',65,'*','*','*']:n===4&&headers[0]==='Sampling site'?['*',65,75,75]:n===4?[65,45,'*','*']:Array.from(headers,()=>'*'));
   // Same rules as the existing light-horizontal layout, but use narrower
   // cell gutters in this one wide table to give the headings room.
   const oxygenLayout={
    hLineWidth:(i,node)=>i===0||i===node.table.body.length?0:i===node.table.headerRows?2:1,
    hLineColor:(i,node)=>i===node.table.headerRows?'#000000':'#aaaaaa',
    vLineWidth:()=>0,
    paddingLeft:i=>i===0?0:4,
    paddingRight:(i,node)=>i===node.table.widths.length-1?0:4
   };
   return {table:{headerRows:1,dontBreakRows:true,keepWithHeaderRows:1,widths,body:Array.from(t.rows,r=>Array.from(r.cells,(c,i)=>({...(monthlyPeriods&&i===1&&c.tagName!=='TH'?{noWrap:true}:{}),text:cellText(c), ...(oxygenDetail&&c.tagName==='TH'?{fontSize:8.5}:{}), bold:c.tagName==='TH',fillColor:c.tagName==='TH'?'#eaf2ed':undefined,color:c.classList.contains('better')?'#17643c':c.classList.contains('worse')?'#a32626':'#222222'})))},layout:oxygenDetail?oxygenLayout:'lightHorizontalLines',margin:[0,0,0,8]};
  }
  return null;
 }
 const overview=[];
 const singleSite=Array.from(root.children).filter(e=>e.matches('.site')).length===1;
 for(const e of root.children){if(e.matches('.site')){
  let first=true;
  for(const child of e.children){if(child.matches('.measurement-section')){
   const stack=Array.from(child.children).filter(e=>!e.matches('.report-chart')).map(convert).filter(Boolean);
   // Let pdfmake measure the complete section, including wrapped cells.
   content.push({id:`measurement-${++measurementId}`,stack,margin:[0,0,0,5]});
   for(const chart of child.querySelectorAll(':scope > .report-chart'))content.push(convert(chart));
  }else{const n=convert(child);if(n){if(first){if(!singleSite)n.pageBreak='before';else n.margin=[0,12,0,8];siteHeadings.push(n);first=false;}content.push(n);}}
  }
 }else{const n=convert(e);if(n)overview.push(n);}}
 content.unshift(...overview);
 const definition={info:{title:filename(root).replace(/\.pdf$/,'')},pageSize:'A4',pageOrientation:'portrait',pageMargins:[34,44,34,38],defaultStyle:{fontSize:9},styles:{h2:{fontSize:19,bold:true,color:'#246348',margin:[0,0,0,10]},h3:{fontSize:16,bold:true,color:'#246348',margin:[0,0,0,8]},h4:{fontSize:12,bold:true,color:'#246348',margin:[0,8,0,5]}},content,footer:(p,n)=>({text:`Urbanwise. London and Queen’s Park Trust · Canal Watch | Page ${p} of ${n}`,alignment:'right',margin:[34,8,34,0],fontSize:8,color:'#000000'}),pageBreakBefore:(current,following)=>{
  if((current.id?.startsWith('measurement-')||current.id?.startsWith('comparison-')) && current.pageNumbers?.length>1){
   // A section already at the top may be longer than a full page.
   return (current.startPosition?.top ?? 44)>45;
  }
  return ['h3','h4'].includes(current.style)&&following.length===0;
 }};
 // The first layout pass finds the actual starting pages after page breaks.
 // Headers occupy the same reserved margin in both passes, so they do not
 // change the body pagination. Use fresh content for the final PDF.
 const headerFor=name=>({text:'Site: '+name,alignment:'right',fontSize:9,bold:true,color:'#000000',margin:[34,16,34,0]});
 if(siteHeadings.length===1){
  const name=siteHeadings[0].text;
  definition.header=p=>p>1?headerFor(name):null;
 }else if(siteHeadings.length>1){
  const headingIndices=siteHeadings.map(n=>content.indexOf(n));
  const probe={...definition,content:JSON.parse(JSON.stringify(content))};
  await new Promise(resolve=>window.pdfMake.createPdf(probe).getBuffer(resolve));
  const starts=headingIndices.map(i=>({name:content[i].text,page:Math.min(...(probe.content[i].positions||[]).map(pos=>pos.pageNumber).filter(Number.isFinite))}));
  // If the layout engine does not expose final positions, do not risk
  // labelling a page with the wrong sampling site.
  if(starts.some(s=>!Number.isFinite(s.page)))throw Error('Could not determine sampling-site page headers.');
  definition.header=p=>{
   if(p===1)return null;
   const active=starts.filter(s=>s.page<=p).at(-1);
   return headerFor(active?active.name:'All sampling sites');
  };
 }
 return window.pdfMake.createPdf(definition);
}
return {create,filename,zipFilename,uniqueFilename,buffer,downloadBlob};})();
