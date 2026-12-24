/* Canal Watch – sampling site word cloud. Uses the existing report selection. */
'use strict';
window.CanalWordCloud=(()=>{
 const palette=['#126f48','#742269','#087c95','#a13f13','#656600','#263c37','#3c6794','#566065'];
 const byId=id=>document.getElementById(id);
 const emptyDetail='Select a word to see its count.';
 function frequencies(rows){
  const words=new Map();
  for(const row of rows){
   const tokens=String(row.site||'').normalize('NFKC').match(/[\p{L}\p{N}]+/gu)||[];
   const seen=new Set();
   for(const token of tokens){
    const key=token.toLocaleLowerCase('en-GB');
    if(!words.has(key))words.set(key,{word:token,count:0,records:0});
    const item=words.get(key);
    item.count++;
    if(!seen.has(key)){item.records++;seen.add(key);}
   }
  }
  return [...words.values()].sort((a,b)=>b.count-a.count||a.word.localeCompare(b.word,'en-GB',{numeric:true}));
 }
 function clear(){
  byId('site-word-cloud-scope').textContent='Loading sample records…';
  byId('site-word-cloud-detail').textContent=emptyDetail;
  byId('site-word-cloud').replaceChildren();
 }
 function render(rows,scope){
  const cloud=byId('site-word-cloud'),detail=byId('site-word-cloud-detail');
  const words=frequencies(rows),n=rows.length;
  byId('site-word-cloud-scope').textContent=scope+' · '+n+' sample record'+(n===1?'':'s')+' · '+words.length+' distinct word'+(words.length===1?'':'s');
  cloud.replaceChildren();
  detail.textContent=words.length?emptyDetail:'No site names to display for this selection.';
  if(!words.length)return;
  const max=words[0].count;
  // Interleave the most and least frequent words for a balanced, naturally wrapping cloud.
  const ordered=[];
  let lo=0,hi=words.length-1;
  while(lo<=hi){ordered.push(words[lo++]);if(lo<=hi)ordered.push(words[hi--]);}
  const fragment=document.createDocumentFragment();
  for(const [i,item] of ordered.entries()){
   const percentage=(100*item.records/n).toLocaleString('en-GB',{maximumFractionDigits:1,minimumFractionDigits:1});
   const label=item.word+' — '+item.count+' occurrence'+(item.count===1?'':'s')+' · '+item.records+' of '+n+' sample records ('+percentage+'%)';
   const button=document.createElement('button');
   button.type='button';
   button.className='site-word-cloud-word';
   button.textContent=item.word;
   button.title=label;
   button.setAttribute('aria-label',label);
   button.style.setProperty('--word-size',String(1+3*item.count/max));
   button.style.setProperty('--word-colour',palette[i%palette.length]);
   const show=()=>{detail.textContent=label;};
   button.addEventListener('pointerenter',show);
   button.addEventListener('focus',show);
   button.addEventListener('click',show);
   fragment.append(button);
  }
  cloud.append(fragment);
 }
 return {frequencies,render,clear};
})();
