'use strict'
const $=s=>document.getElementById(s), put=(s,t)=>$(s).textContent=t
let edits=new Map(),list=records,i=0,current,dirty=false,unsaved=false
const hash=records[0].master_sha256,ids=new Set(records.map(r=>r.id))
for(const b of new Set(records.map(r=>r.source.book)))$('book').add(new Option(b,b))
function status(){put('status',edits.size+' saved drafts'+(unsaved?' · export pending':''))}
function choice(v){
 const a=String.fromCharCode(97+$('choices').children.length),l=document.createElement('label'),t=document.createElement('textarea')
 t.rows=2;t.value=v;l.append(a.toUpperCase(),t);$('choices').append(l);$('key').add(new Option(a.toUpperCase(),a))
}
function render(){
 current=list[i];dirty=false;$('panel').hidden=!current;$('panel').style.display=current?'':'none'
 put('count',current?(i+1)+' / '+list.length:'No matches')
 $('prev').disabled=i===0;$('next').disabled=i+1>=list.length
 if(!current)return
 const r=current,x=r.source,d=edits.get(r.id)
 put('meta',[r.id,x.book,'PDF '+x.pdf_page+'–'+x.pdf_page_end,r.queue].join(' · '));put('title',x.topic)
 put('issues',[...r.issues,r.note].filter(Boolean).join(' · ')||'Awaiting medical review')
 put('original',[x.stem,...Object.entries(r.options).map(([a,v])=>a.toUpperCase()+'. '+v),'Source key  '+(x.possible_key||'Unknown'),x.explanation,x.reference].join('\n\n'))
 put('raw',x.pdf_file+'\n'+x.flags+'\n'+x.raw_ocr)
 $('stem').value=d?.stem??x.stem;$('choices').replaceChildren();$('key').replaceChildren(new Option('Unresolved',''))
 for(const v of d?.options??Object.values(r.options))choice(v)
 $('key').value=d?.key??(Object.keys(r.options).every((a,j)=>a===String.fromCharCode(j+97))?x.possible_key:'')
 if($('key').selectedIndex<0)$('key').value=''
 $('why').value=d?.why??x.explanation;$('ref').value=d?.ref??x.reference;$('note').value=d?.note??'';put('feedback',d?'Draft loaded':'')
}
function save(){
 if(!current)return
 const d={id:current.id,options:Array.from($('choices').querySelectorAll('textarea'),t=>t.value)}
 for(const k of ['stem','key','why','ref','note'])d[k]=$(k).value
 edits.set(d.id,d);dirty=false;unsaved=true;status();put('feedback','Saved in memory')
}
function filter(){
 if(dirty)save()
 const q=$('queue').value,b=$('book').value,t=$('find').value.toLowerCase()
 list=records.filter(r=>(q==='All queues'||q===r.queue||q==='Editor notes'&&r.note||q==='Edited'&&edits.has(r.id))&&(!b||b===r.source.book)&&(!t||[r.id,r.source.topic,r.source.raw_ocr,...r.issues].join(' ').toLowerCase().includes(t)))
 i=0;render()
}
for(const k of ['queue','book','find'])$(k).oninput=filter
for(const [k,n] of [['prev',-1],['next',1]])$(k).onclick=()=>{if(dirty)save();i+=n;render()}
$('panel').oninput=()=>{dirty=true;put('feedback','Editing')}
$('save').onclick=save
$('add').onclick=()=>{if($('choices').children.length<26){choice('');dirty=true}}
$('remove').onclick=()=>{if($('choices').lastChild){$('choices').lastChild.remove();$('key').remove($('key').length-1);dirty=true}}
$('export').onclick=()=>{
 if(dirty)save()
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({hash,drafts:[...edits.values()]},null,2)],{type:'application/json'}));a.download='LockinDoc-edits.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);unsaved=false;status()
}
$('load').onchange=async e=>{
 try{
 const data=JSON.parse(await e.target.files[0].text())
 if(data.hash!==hash||!Array.isArray(data.drafts)||!data.drafts.every(d=>ids.has(d.id)&&Array.isArray(d.options)&&d.options.length<=26&&[...d.options,d.key,d.stem,d.ref,d.why,d.note].every(v=>typeof v==='string')))throw Error()
 if((dirty||edits.size)&&!confirm('Replace all current drafts with the selected file?'))return
 edits=new Map(data.drafts.map(d=>[d.id,d]));dirty=unsaved=false;status();filter()
 }catch{alert('Invalid edits or different master version.')}finally{e.target.value=''}
}
window.onbeforeunload=e=>{if(dirty||unsaved){e.preventDefault();e.returnValue=true}}
status();render()
