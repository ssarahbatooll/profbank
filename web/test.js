import test from 'node:test'
import assert from 'node:assert/strict'
import {run} from './api/study.js'
import {sample,change,fresh} from './engine.js'
test('demo tutor, notes, incorrect filter and history',async()=>{
 let p
 async function send(op,b={}){const d=await run({guest:true,op,...b,progress:p});p=d.progress;return d}
 let d=await send('start',{count:1});const id=p.tests[0].ids[0]
 assert.equal(d.bank.find(q=>q.id===id).answer,undefined)
 d=await send('answer',{id,pick:-1});assert.ok(d.bank.find(q=>q.id===id).why)
 await send('note',{id,text:'hello'});assert.equal(p.notes[id],'hello')
 await send('start',{pool:'Incorrect'});assert.deepEqual(p.tests[0].ids,[id])
 await assert.rejects(send('answer',{id,pick:77}))
})
test('timer',()=>{
 let p=change(fresh(),{op:'start',timed:true},sample);p.tests[0].until=1
 assert.throws(()=>change(p,{op:'answer',pick:1,id:p.tests[0].ids[0]},sample))
})
test('demo isolation',async()=>{for(let op of ['admin','block','ai','forum','pay','billing'])await assert.rejects(run({guest:true,op}))})
