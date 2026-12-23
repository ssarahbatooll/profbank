const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
class Element{
 constructor(){this.children=[];this.value='';this.style={}}
 add(x){this.children.push(x)}
 append(...xs){this.children.push(...xs)}
 replaceChildren(...xs){this.children=xs}
 querySelectorAll(){return this.children.map(x=>x.children[1])}
 click(){}
}
const nodes={},document={createElement:()=>new Element(),getElementById:k=>nodes[k]??=new Element()}
let blob
const ctx=vm.createContext({document,window:{},Option:Element,Blob,URL:{createObjectURL:b=>{blob=b}},setTimeout:()=>{},confirm:()=>true})
for(const f of ['private/records.js','editor.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx)
async function test(){
 assert.equal(nodes.count.textContent,'1 / 5410')
 nodes.queue.value='All queues';nodes.find.value='MED1-0106';nodes.find.oninput()
 assert.match(nodes.original.textContent,/Vancomycin/)
 nodes.note.value='test';nodes.save.onclick();nodes.export.onclick()
 const file=JSON.parse(await blob.text());assert.equal(file.drafts[0].id,'MED1-0106')
 file.drafts[0].note='reloaded'
 await nodes.load.onchange({target:{files:[{text:async()=>JSON.stringify(file)}]}})
 assert.equal(nodes.note.value,'reloaded')
 console.log('Search, save, export and reload passed with simulated DOM')
}
test()
