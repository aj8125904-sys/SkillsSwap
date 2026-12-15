'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {createServer}=require('./server.js')
async function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'skillswap-'))
 let server,root
 async function open(){
  server=createServer(path.join(dir,'demo.json'))
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  root='http://127.0.0.1:'+server.address().port+'/members/'
 }
 async function close(){await new Promise(r=>server.close(r))}
 await open()
 t.after(async()=>{await close();fs.rmSync(dir,{recursive:true,force:true})})
 function client(){
  let cookie='',owner
  const req=async(route,data,status=200)=>{
   const response=await fetch(root+route,{headers:{'Content-Type':'application/json',cookie},...(data?{method:'POST',body:JSON.stringify({owner,...data})}:{})})
   if(response.headers.get('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0]
   const json=await response.json()
   assert.equal(response.status,status,route+' '+json.error)
   if(json.state)owner=json.state.owner
   return json
  }
  const state=async()=>(await req('state')).state
  const login=async username=>{const auth={username,password:'ExamplePass7!'};await req('login',auth);return state()}
  const join=async username=>{await req('register',{username,password:'ExamplePass7!'},201);return login(username)}
  const change=(action,data,status)=>req('change',{action,data},status)
  return {req,state,join,login,change}
 }
 return {client,restart:async()=>{await close();await open()}}
}
const lesson=start=>({title:'Matrices',goal:'Multiply two matrices',category:'Academics',level:'Beginner',duration:30,cost:3,slots:[start]})
test('new accounts have no sample records, cannot switch owners or reset the member exchange',async t=>{
 const {client}=await fixture(t),a=client()
 await a.req('state',null,401)
 const s=await a.join('Nova')
 assert.equal(s.total,10);assert.equal(s.offers.length+s.reviews.length+s.entries.length,0)
 await a.req('change',{owner:3,action:'create',data:lesson(Date.now()+3600000)},409)
 await a.change('reset',{},400)
 await a.req('logout',{});await a.req('state',null,401)
 await a.req('login',{username:'Nova',password:'WrongPassword4!'},401)
})
test('real participants, one seat, private ledger, cancellation, restart and private study work',async t=>{
 const {client,restart}=await fixture(t),a=client(),b=client(),c=client()
 await a.join('Nova');await b.join('Terra');await c.join('Luna')
 const start=Date.now()+6*3600000,info={offer:0,start}
 await a.change('create',lesson(start))
 await a.change('book',info,400)
 const results=await Promise.allSettled([b.change('book',info),c.change('book',info)])
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1)
 const [learner,other]=results[0].status==='fulfilled'?[b,c]:[c,b]
 const state=await learner.state(),id=state.sessions[0].id
 assert.equal(state.entries[0].amount,-3)
 assert.equal((await other.state()).sessions.length,0)
 assert.equal((await other.state()).entries.length,0)
 await other.change('cancel',{id},400)
 await learner.req('study',{version:0,value:{decks:[],videos:{},notes:'mine'}})
 await learner.req('study',{version:0,value:{decks:[],videos:{}}},409)
 assert.equal((await other.req('study')).value,null)
 await restart()
 const fresh=client();await fresh.login(state.me.username)
 assert.equal((await fresh.req('study')).value.notes,'mine')
 assert.equal((await fresh.state()).sessions[0].id,id)
 const result=await fresh.change('cancel',{id})
 assert.equal(result.state.total,30);assert.equal(result.state.held,0)
})
test('only a completed learner may leave a public review and the mentor earns once',async t=>{
 const {client}=await fixture(t),a=client(),b=client(),c=client()
 await a.join('Nova');await b.join('Terra');await c.join('Luna')
 const start=Date.now()+500
 await a.change('create',lesson(start))
 const {result:{id}}=await b.change('book',{offer:0,start})
 const review={id,stars:4,review:'Good matrix exercise.'}
 await b.change('rate',review,400);await a.change('complete',{id},400)
 await new Promise(r=>setTimeout(r,550))
 await a.change('complete',{id});await a.change('complete',{id},400)
 assert.equal((await a.state()).entries[0].amount,3)
 await c.change('rate',review,400)
 await b.change('rate',review);await b.change('rate',review,400)
 const publicView=await c.state()
 assert.equal(publicView.reviews[0].review,review.review)
 assert.equal(publicView.sessions.length,0)
 assert.equal(publicView.entries.length,0)
 assert.equal(publicView.total,30)
})

test('guest startup and signed-in study validation',async t=>{
 const {client}=await fixture(t), a=client()
 assert.equal((await a.req('bootstrap')).state,null)
 await a.join('Student')
 const value={notes:'Notebook',decks:[],videos:{rfscVS0vtbw:{notes:'Loops',position:30,progress:10}}}
 for(const bad of [{video:'invalid'},{videos:{rfscVS0vtbw:{notes:'',progress:102}}},{decks:[{title:'A',cards:[{q:'Q',a:[]}]}]}])
  await a.req('study',{version:0,value:{...value,...bad}},400)
 await a.req('study',{version:0,value})
 assert.deepEqual((await a.req('study')).value,value)
})

test('iframe-safe Bearer sessionToken auth, HTTPS Partitioned cookie, and x-forwarded-host origin',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'skillswap-bearer-'))
 const server=createServer(path.join(dir,'demo.json'))
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/members/'
 t.after(async()=>{await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true})})

 const proxyHeaders={'Content-Type':'application/json','x-forwarded-host':'preview.run.app','x-forwarded-proto':'https',origin:'https://preview.run.app'}
 const reg=await fetch(root+'register',{method:'POST',headers:proxyHeaders,body:JSON.stringify({username:'OrbitUser',password:'ExamplePass7!'})})
 assert.equal(reg.status,201)

 const loginRes=await fetch(root+'login',{method:'POST',headers:proxyHeaders,body:JSON.stringify({username:'OrbitUser',password:'ExamplePass7!'})})
 assert.equal(loginRes.status,200)
 const setCookie=loginRes.headers.get('set-cookie')||''
 assert.match(setCookie,/SameSite=None/)
 assert.match(setCookie,/Secure/)
 assert.match(setCookie,/Partitioned/)
 const loginJson=await loginRes.json()
 assert.ok(loginJson.sessionToken && loginJson.sessionToken.length>16)
 assert.equal(loginJson.state.me.username,'OrbitUser')

 // Subsequent state call using ONLY Authorization: Bearer (simulating blocked 3P cookies in iframe)
 const stateRes=await fetch(root+'state',{headers:{Authorization:'Bearer '+loginJson.sessionToken}})
 assert.equal(stateRes.status,200)
 const stateJson=await stateRes.json()
 assert.equal(stateJson.state.me.username,'OrbitUser')

 // Foreign origin is still rejected
 const evilRes=await fetch(root+'logout',{method:'POST',headers:{'Content-Type':'application/json','x-forwarded-host':'preview.run.app',origin:'https://evil.example',Authorization:'Bearer '+loginJson.sessionToken},body:'{}'})
 assert.equal(evilRes.status,403)
})

