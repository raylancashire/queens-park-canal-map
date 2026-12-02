'use strict';
const CanalPDF=(()=>{
function create(root){
 if(!window.pdfMake)throw Error('PDF library could not load. Refresh and try again.');
 const content=[];
 let measurementId=0;
 function convert(e){
  if(e.matches('.comparison-section')){if(root.dataset.reportScope==='single'||root.querySelectorAll('.site').length===1)return null;const parts=Array.from(e.children).map(convert).filter(Boolean);return {id:`comparison-${++measurementId}`,stack:parts,margin:[0,0,0,5]};}
  if(e.matches('.report-chart'))return {unbreakable:true,stack:[{text:e.querySelector('h4').textContent,style:'h4'},{svg:new XMLSerializer().serializeToString(e.querySelector('svg')),width:500},{text:e.querySelector('p').textContent,fontSize:8,margin:[0,4,0,0]}],margin:[0,0,0,10]};
  if(e.matches('h2,h3,h4'))return {text:e.textContent,style:e.tagName.toLowerCase()};
  if(e.matches('p'))return {text:e.textContent,margin:[0,0,0,7]};
  if(e.matches('.table-wrap')){
   const t=e.querySelector('table');return {table:{headerRows:1,dontBreakRows:true,keepWithHeaderRows:1,widths:t.rows[0].cells.length===6?[58,39,'*',72,85,'*']:t.rows[0].cells.length===5&&t.rows[0].cells[0].textContent==='Sampling site'?['*',60,78,75,75]:t.rows[0].cells.length===5?['*',65,'*','*','*']:t.rows[0].cells.length===4&&t.rows[0].cells[0].textContent==='Sampling site'?['*',65,75,75]:t.rows[0].cells.length===4?[65,45,'*','*']:Array.from(t.rows[0].cells,()=>'*'),body:Array.from(t.rows,r=>Array.from(r.cells,c=>({text:c.textContent.replace(/^↑ Higher$/,'Higher').replace(/^↓ Lower$/,'Lower'), bold:c.tagName==='TH',fillColor:c.tagName==='TH'?'#eaf2ed':undefined,color:c.classList.contains('better')?'#17643c':c.classList.contains('worse')?'#a32626':'#222222'})))},layout:'lightHorizontalLines',margin:[0,0,0,8]};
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
  }else{const n=convert(child);if(n){if(first){if(!singleSite)n.pageBreak='before';else n.margin=[0,12,0,8];first=false;}content.push(n);}}
  }
 }else{const n=convert(e);if(n)overview.push(n);}}
 content.unshift(...overview);
 return window.pdfMake.createPdf({pageSize:'A4',pageOrientation:'portrait',pageMargins:[34,34,34,38],defaultStyle:{fontSize:9},styles:{h2:{fontSize:19,bold:true,color:'#246348',margin:[0,0,0,10]},h3:{fontSize:16,bold:true,color:'#246348',margin:[0,0,0,8]},h4:{fontSize:12,bold:true,color:'#246348',margin:[0,8,0,5]}},content,footer:(p,n)=>({text:`UrbanWise. London and Queen’s Park Trust · Canal Watch | v33 | Page ${p} of ${n}`,alignment:'right',margin:[34,8,34,0],fontSize:8}),pageBreakBefore:(current,following)=>{
  if((current.id?.startsWith('measurement-')||current.id?.startsWith('comparison-')) && current.pageNumbers?.length>1){
   // A section already at the top may be longer than a full page.
   return (current.startPosition?.top ?? 34)>35;
  }
  return ['h3','h4'].includes(current.style)&&following.length===0;
 }});
}
return {create};})();
