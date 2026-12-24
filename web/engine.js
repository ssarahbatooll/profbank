export const sample=[
 ['Study design','Which design starts with cases and controls and looks back at exposure?',['Cohort','Case-control','Randomised trial'],1,'Participants are selected by outcome. Their exposure histories are then compared.'],
 ['Statistics','Which measure is the middle value of an ordered list of five observations?',['Median','Range','Mean'],0,'The median is the third observation when five observations are sorted.'],
 ['Screening','Of 100 people with a condition, 85 test positive. What is the sensitivity?',['15%','50%','85%'],2,'Sensitivity is true positives divided by everyone with the condition.'],
 ['Screening','Of 200 people without a condition, 180 test negative. What is the specificity?',['90%','10%','80%'],0,'Divide true negatives by all people without the condition.'],
 ['Statistics','A sample has values 2, 3 and 10. What is the arithmetic mean?',['3','5','8'],1,'Add the three values and divide 15 by three.']
].map(([topic,stem,choices,answer,why],i)=>({id:'demo-'+i,subject:'Research methods',topic,stem,choices,answer,why,ref:'LockinDoc demo',demo:true}))
export function check(ok,msg='Invalid request'){if(!ok)throw Object.assign(new Error(msg),{safe:true})}
export function fresh(){return {tests:[],notes:{},flags:[],cards:[],tasks:[]}}
export function change(p,b,bank){
 let t=p.tests[0],q=bank.find(x=>x.id===b.id)
 if(b.op==='start'){
 check(!t||t.done,'Resume the current test first')
 let pool=bank.filter(x=>(!b.subject||x.subject===b.subject)&&(!b.topic||x.topic===b.topic))
 const past=p.tests.flatMap(r=>r.answers)
 if(b.pool==='Unused')pool=pool.filter(x=>!past.some(a=>a.id===x.id))
 if(b.pool==='Marked')pool=pool.filter(x=>p.flags.includes(x.id))
 if(b.pool==='Incorrect')pool=pool.filter(x=>past.find(a=>a.id===x.id)?.ok===false)
 check(pool.length,'No questions match these filters')
 for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 const ids=pool.slice(0,Math.max(1,Math.min(40,Number(b.count)||5))).map(x=>x.id)
 p.tests.unshift({ids,answers:[],started:Date.now(),until:b.timed?Date.now()+ids.length*90000:0,done:false})
 }else if(b.op==='answer'){
 check(t&&!t.done&&q&&t.ids[t.answers.length]===q.id,'Question changed. Refresh.')
 check(!t.until||Date.now()<t.until,'Time expired. End the test.')
 check(Number.isInteger(b.pick)&&b.pick>=-1&&b.pick<q.choices.length)
 t.answers.push({id:q.id,pick:b.pick,ok:b.pick===q.answer})
 t.done=t.answers.length===t.ids.length
 }else if(b.op==='finish'){check(t&&!t.done);t.done=true}
 else if(b.op==='flag'){check(q);p.flags=p.flags.includes(q.id)?p.flags.filter(i=>i!==q.id):[...p.flags,q.id]}
 else if(b.op==='note'){check(q&&typeof b.text==='string');p.notes[q.id]=b.text.slice(0,2000)}
 else if(['cards','tasks'].includes(b.op)){
 let a=p[b.op]
 if(Number.isInteger(b.index)){check(a[b.index]);if(b.remove)a.splice(b.index,1);else a[b.index].done=!a[b.index].done}
 else{check(typeof b.text==='string'&&b.text.trim()&&typeof b.detail==='string'&&b.detail.trim());a.unshift({text:b.text.slice(0,500),detail:b.detail.slice(0,1000),done:false})}
 }else check(false)
 return p
}
export function display(p,bank){
 const visible=new Set(p.tests.flatMap(t=>t.done||!t.until?t.answers.map(a=>a.id):[]))
 return bank.map(({answer,why,ref,...q})=>visible.has(q.id)?{...q,answer,why,ref}:q)
}
