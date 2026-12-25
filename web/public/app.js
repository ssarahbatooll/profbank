const $=s=>document.querySelector(s),main=$('main'),nav=$('nav'),dialog=$('dialog')
let token=sessionStorage.pb||'',guest=!token,data,p,view='Dashboard',busy=false,timer,focusId,offset=0,forum=[]
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(op,title,id='',cls='light')=>'<button type=button class="'+cls+'" data-op="'+op+'" data-id="'+esc(id)+'">'+esc(title)+'</button>'
const field=(name,label,type='text',extra='')=>'<label>'+label+'<input required name="'+name+'" type="'+type+'" '+extra+'></label>'
const select=(name,label,arr)=>'<label>'+label+'<select name="'+name+'">'+arr.map(v=>'<option>'+esc(v)+'</option>').join('')+'</select></label>'
const form=(op,html,label,id='')=>'<form data-op="'+op+'" data-id="'+esc(id)+'">'+html+'<button>'+label+'</button></form>'
const box=h=>'<section>'+h+'</section>',title=h=>'<h1>'+esc(h)+'</h1>'
const question=id=>data.bank.find(q=>q.id===id)
const score=t=>t.answers.filter(a=>a.ok).length+' / '+t.ids.length
async function api(op,body={}){
 const r=await fetch('/api/study',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({...body,op,guest:guest&&!['login','register'].includes(op),progress:guest?p:undefined,rev:data?.rev})})
 const d=await r.json();if(d.error)throw Error(d.error);return d
}
function welcome(register=false){
 nav.innerHTML='';$('#user').textContent='Final year MBBS'
 main.innerHTML='<article><small>DIMC  /  DMC</small>'+title('Ready for your next round?')+'<p>Build a test, review your reasoning and track what needs another look.</p>'+btn('demo','Try 5 demo questions','','')+'</article>'+box('<h2>'+(register?'Create your account':'Welcome back')+'</h2>'+form(register?'register':'login',field('email','Email','email')+field('password','Password','password','minlength=10')+(register?field('username','Username · lowercase letters, numbers or underscore')+select('college','College',['DIMC','DMC'])+field('exam','Expected exam date','date'):''),register?'Register':'Sign in')+btn('switch',register?'Already registered?':'Create account',register?'login':'register'))
}
async function sync(op='load',body={}){
 data=await api(op,body);p=data.progress
 if(guest)localStorage.pbDemo=JSON.stringify(p)
}
function review(a){
 const q=question(a.id)
 if(!q)return box('Question unavailable')
 return box('<small>'+esc(q.topic)+' · '+esc(q.id)+'</small><h3>'+esc(q.stem)+'</h3><p>Your answer · '+esc(q.choices[a.pick]??'Omitted')+'</p>'+(q.why?'<b>Answer · '+esc(q.choices[q.answer])+'</b><p>'+esc(q.why)+'</p><small>'+esc(q.ref)+'</small><p>'+btn('ai','Need Dr Cat help?',q.id)+'</p>':'Explanation available after submission.')+btn('flag',p.flags.includes(q.id)?'Unmark':'Mark for later',q.id)+form('note','<textarea name=text placeholder="Private note">'+esc(p.notes[q.id])+'</textarea>','Save note',q.id))
}
async function draw(page=view){
 clearInterval(timer);view=page
 const tests=p.tests,t=tests[0],active=t&&!t.done,answers=tests.filter(x=>x.done).flatMap(x=>x.answers),used=new Set(answers.map(a=>a.id)),catalog=data.catalog
 $('#user').textContent=data.username+' · '+data.plan
 nav.innerHTML=['Dashboard','Create test','Previous tests','Performance','Planner','Flashcards','Notebook','Discussion','Plans',...(data.role==='student'?[]:['Admin'])].map(x=>btn('go',x,x,x===view?'active':'')).join('')+btn('logout',guest?'Sign in':'Sign out')
 let h=title(page)
 if(page==='Dashboard'||page==='Performance'){
 const metrics=[[answers.length?Math.round(100*answers.filter(a=>a.ok).length/answers.length)+'%':'—','Accuracy on submitted answers'],[used.size+' / '+catalog.length,'Questions used'],[tests.filter(x=>x.done).length,'Tests completed'],[p.flags.length,'Marked']]
 if(page==='Dashboard')h='<article><small>'+esc(data.exam?'Exam · '+data.exam:'DEMO PRACTICE')+'</small>'+title('Welcome, '+data.username)+btn('go',active?'Continue test':'Create a test','Create test','')+'</article>'
 h+='<div class=grid>'+metrics.map(([n,l])=>box('<span class=metric>'+n+'</span><small>'+l+'</small>')).join('')+'</div>'
 const stats=new Map()
 for(const a of answers){let k=question(a.id)?.topic||'Archived',v=stats.get(k)||[0,0];v[0]+=Number(a.ok);v[1]++;stats.set(k,v)}
 h+=box('<h2>Topics to revisit</h2>'+([...stats].sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).map(([k,[n,m]])=>esc(k)+' · '+n+'/'+m+'<progress value="'+n+'" max="'+m+'"></progress>').join('')||'Finish a test to see your topic breakdown.'))
 h+=box('<h2>Study plan</h2>'+p.tasks.filter(x=>!x.done).slice(0,4).map(x=>'<p>'+esc(x.detail+' · '+x.text)+'</p>').join('')+btn('go','Open planner','Planner'))
 }else if(page==='Create test'){
 if(!active)h+=box(form('start',select('mode','Mode',['Tutor','Timed'])+select('pool','Question pool',['All','Unused','Incorrect','Marked'])+select('subject','Subject',['All',...new Set(catalog.map(q=>q.subject))])+select('topic','Topic',['All',...new Set(catalog.map(q=>q.topic))])+field('count','Questions · up to available count','number','min=1 max=40 value=5'),'Begin test'))
 else{
 const q=question(t.ids[t.answers.length])
 h=title('Question '+(t.answers.length+1)+' of '+t.ids.length)+'<p id=clock></p>'
 if(q)h+=box('<small>'+esc(q.subject)+' / '+esc(q.topic)+'</small><h2>'+esc(q.stem)+'</h2>'+q.choices.map((v,i)=>btn('pick',String.fromCharCode(65+i)+'   '+v,i,'choice')).join('')+btn('pick','Omit',-1)+btn('flag',p.flags.includes(q.id)?'Unmark':'Mark',q.id))
 else h+=box('Question unavailable. Check your plan or end this test.')
 h+=btn('finish','End test')
 if(t.until)timer=setInterval(()=>{let s=Math.max(0,Math.ceil((t.until-Date.now())/1000));if($('#clock'))$('#clock').textContent=s+' seconds left';if(!s&&!busy){clearInterval(timer);act('finish')}},500)
 }
 }else if(page==='Previous tests')h+=tests.map((v,i)=>box(new Date(v.started).toLocaleDateString()+' · '+(v.until?'Timed':'Tutor')+' · '+(v.done?score(v):'In progress')+' '+btn(v.done?'results':'go',v.done?'Review':'Resume',v.done?i:'Create test'))).join('')||box('No tests yet.')
 else if(page==='Planner'||page==='Flashcards'){
 const cards=page==='Flashcards',op=cards?'cards':'tasks'
 h+=box(form(op,field('text',cards?'Front':'Study task')+field('detail',cards?'Back':'Due date',cards?'text':'date'),'Add'))
 h+=p[op].map((x,i)=>box((x.done?'✓ ':'')+esc(x.text)+(cards?'<details><summary>Reveal answer</summary>'+esc(x.detail)+'</details>':'<p>'+esc(x.detail)+'</p>')+btn('toggle',x.done?'Reopen':cards?'Learned':'Done',i)+btn('remove','Remove',i))).join('')
 }else if(page==='Notebook')h+=Object.entries(p.notes).filter(([,s])=>s).map(([id,s])=>box(esc(question(id)?.stem||id)+form('note','<textarea name=text>'+esc(s)+'</textarea>','Save note',id))).join('')||box('Save a note when reviewing an answer.')
 else if(page==='Discussion'){
 if(guest)h+=box('Sign in to discuss questions.')
 else{
 forum=(await api('forum')).posts
 const post=x=>'<p><b>'+esc(x.username)+'</b> · '+esc(x.body)+'</p>'+(data.role==='student'?'':btn('delete','Remove',x.id))
 h+=box(form('post',field('text','Ask the group · no patient details'),'Post'))+forum.filter(x=>!x.parent).map(x=>box(post(x)+forum.filter(y=>y.parent===x.id).reverse().map(post).join('')+form('post',field('text','Reply'),'Reply',x.id))).join('')
 }
 }else if(page==='Plans'){
 const offers=guest?[{tier:'standard',price:1000,first:true},{tier:'medai',price:2500,first:true}]:(await api('billing')).offers
 h+=offers.map(x=>box('<h2>'+ (x.tier==='standard'?'LockinDoc':'LockinDoc + Dr Cat')+'</h2>All published MCQs'+(x.tier==='medai'?' · 100 tutor requests per rolling 30 days, subject to pilot availability':'')+'<p>'+(x.price?'PKR '+x.price+(x.first?' · first month':' · monthly renewal'):'Renewal price pending')+'</p>'+(x.price&&x.link?.startsWith('https://')?'<a target=_blank rel=noopener href="'+esc(x.link)+'">Pay via AbhiPay</a><p>Keep your receipt for manual activation.</p>':guest?btn('logout','Sign in'):'Payments unavailable'))).join('')
 }else if(page==='Admin'){
 const users=(await api('admin',{offset})).users
 h+=btn('page','Previous',-50)+btn('page','Next',50)+users.map(x=>box('<b>'+esc(x.username)+'</b> · '+esc(x.college+' · '+x.exam+' · '+x.plan)+'<p>Expiry · '+esc(x.expires||'—')+'</p>'+(x.role==='student'?btn(x.blocked?'enable':'disable',x.blocked?'Enable':'Suspend',x.id):'')+(data.role==='superadmin'?'<details><summary>Confirm verified AbhiPay receipt</summary>'+form('pay',field('txn','Merchant transaction ID')+field('amount','Amount in PKR','number')+select('tier','Plan',['standard','medai']),'Activate month',x.id)+'</details>':''))).join('')
 }
 main.innerHTML=h;scrollTo(0,0)
}
async function act(op,id='',b={}){
 if(busy)return
 busy=true;putError('')
 try{
 if(op==='switch')return welcome(id==='register')
 if(op==='logout'){sessionStorage.removeItem('pb');location.reload();return}
 if(op==='register'||op==='login'){token=(await api(op,b)).token;sessionStorage.pb=token;guest=false;await sync();return await draw('Dashboard')}
 if(op==='demo'){guest=true;token='';p=JSON.parse(localStorage.pbDemo||'null');await sync();return await draw('Dashboard')}
 if(op==='go'){if(!guest)await sync();return await draw(id)}
 if(op==='results'){const t=p.tests[+id];main.innerHTML=title('Score · '+score(t))+box((t.ids.length-t.answers.filter(a=>a.pick>=0).length)+' omitted')+t.answers.map(review).join('');scrollTo(0,0);return}
 if(op==='ai'){focusId=id;$('#chat').textContent=data.plan==='medai'?'Ask about the answer or a distractor.':'Dr Cat is available with the Dr Cat plan.';$('#ask').hidden=data.plan!=='medai';dialog.showModal();return}
 if(op==='ask'){$('#chat').textContent+='\n\nYou · '+b.text+'\n\n'+(await api('ai',{id:focusId,text:b.text})).reply;$('#ask').reset();return}
 if(op==='page'){offset=Math.max(0,offset+Number(id));return await draw()}
 if(['disable','enable','pay','post','delete'].includes(op)){
 if(['pay','delete','disable'].includes(op)&&!confirm(op==='pay'?'Have you verified the amount, payer and successful settlement in AbhiPay?':'Confirm action?'))return
 await api(['disable','enable'].includes(op)?'block':op,{...b,id,uid:id,blocked:op==='disable',parent:id||null});return await draw()
 }
 if(op==='start')b={...b,subject:b.subject==='All'?'':b.subject,topic:b.topic==='All'?'':b.topic,timed:b.mode==='Timed'}
 if(op==='toggle'||op==='remove'){b={index:+id,remove:op==='remove'};op=view==='Planner'?'tasks':'cards'}
 if(op==='pick'){
 const t=p.tests[0];await sync('answer',{id:t.ids[t.answers.length],pick:+id})
 const done=p.tests[0].done
 if(!t.until){main.innerHTML=title(p.tests[0].answers.at(-1).ok?'Correct':+id===-1?'Omitted':'Review this one')+review(p.tests[0].answers.at(-1))+btn(done?'results':'go',done?'View results':'Next question',done?0:'Create test','');return}
 }else await sync(op,{...b,id})
 if(op==='note'){putError('Note saved');return}
 if(op==='flag'&&!$('#clock')){putError(p.flags.includes(id)?'Marked':'Unmarked');return}
 if(['pick','finish'].includes(op)&&p.tests[0].done){clearInterval(timer);busy=false;return await act('results','0')}
 await draw()
 }catch(e){if(dialog.open)$('#chat').textContent+='\n'+e.message;else putError(e.message)}
 finally{busy=false}
}
function putError(s){$('#error').textContent=s}
$('#error').onclick=()=>putError('')
$('#close').onclick=()=>dialog.close()
document.onclick=e=>{let a=e.target.closest('button[data-op]');if(a)act(a.dataset.op,a.dataset.id)}
document.onsubmit=e=>{e.preventDefault();let f=e.target;act(f.dataset.op||f.id,f.dataset.id,Object.fromEntries(new FormData(f)))}
if(token){try{await sync();await draw()}catch(e){sessionStorage.removeItem('pb');welcome();putError(e.message)}}else welcome()
