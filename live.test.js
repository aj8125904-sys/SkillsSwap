const test=require('node:test'),assert=require('node:assert/strict')
const {seed,transact,available,balance,hour}=require('./engine')
const {createServer}=require('./server')
const now=Date.UTC(2026,11,14,10)
test('rescheduling keeps ID and balance, frees old seat and respects the two-hour cutoff',()=>{
  const s=seed(now),o=s.offers[0], [early,start,later]=available(s,o,now)
  const b=transact(s,0,'book',{offer:0,start},now)
  const snapshot=JSON.stringify(s)
  const move=(u,t,target)=>transact(s,u,'move',{id:b.id,start:target,previous:start},t)
  assert.throws(()=>move(1,now,later),/own/)
  assert.throws(()=>move(0,start-2*hour+1,later),/two hours/)
  assert.throws(()=>move(0,now,early-1),/unavailable/)
  assert.equal(snapshot,JSON.stringify(s))
  const id=b.id
  move(0,start-2*hour,later)
  assert.equal(b.id,id)
  assert.equal(balance(s,0),7)
  assert.ok(available(s,o,now).includes(start))
  assert.ok(!available(s,o,now).includes(later))
  assert.throws(()=>move(0,now,early),/changed/)
})
test('mentor extends availability without duplicate offers or collisions',()=>{
  const s=seed(now),o=s.offers[0],t=now+165*hour
  const extend=(u,time)=>transact(s,u,'extend',{offer:0,slots:[time]},now)
  assert.throws(()=>extend(0,t),/mentor/)
  extend(1,t)
  assert.throws(()=>extend(1,t),/overlap/)
  assert.equal(s.offers.length,16)
  assert.ok(available(s,o,now).includes(t))
})
test('bookmark requests are repeatable and isolated by member',()=>{
  const s=seed(now)
  for(const i of [0,0,1])transact(s,i,'save',{offer:2,value:true})
  transact(s,0,'save',{offer:2,value:false})
  assert.deepEqual(s.saved,['1-2'])
})
test('live notifications, seat contention, stale reset rejection and persistence',{timeout:7000},async()=>{
  const fs=require('node:fs'),path=require('node:path')
  const file=path.join(require('node:os').tmpdir(),'exchange-'+crypto.randomUUID()+'.json')
  let server
  async function open(){
    server=createServer(file)
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    return 'http://127.0.0.1:'+server.address().port
  }
  const stop=()=>{server.closeAllConnections();server.close()}
  try{
    let url=await open()
    const get=async()=> (await (await fetch(url+'/state')).json()).state
    const send=(u,action,data,generation=0,revision=0)=>fetch(url+'/change',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({u,action,data,generation,revision})})
    const s=await get(),start=available(s,s.offers[0],Date.now())[0]
    const events=await fetch(url+'/events',{signal:AbortSignal.timeout(4500)})
    const reader=events.body.pipeThrough(new TextDecoderStream()).getReader()
    assert.match((await reader.read()).value,/data: 0/)
    const res=await Promise.all([0,2].map(i=>send(i,'book',{offer:0,start})))
    assert.deepEqual(res.map(r=>r.status).sort(),[200,400])
    assert.match((await reader.read()).value,/data: 1/)
    await reader.cancel()
    assert.equal((await send(0,'reset',{})).status,409)
    stop()
    url=await open()
    assert.equal((await get()).revision,1)
    assert.equal((await send(0,'reset',{},0,1)).status,200)
    assert.equal((await send(0,'book',{offer:0,start})).status,409)
  }finally{stop();fs.unlinkSync(file)}
})
test('live server exposes a safe same-origin tutor route without a configured key',{timeout:5000},async()=>{
  const server=createServer(null,{tutorEnv:{}})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url='http://127.0.0.1:'+server.address().port
  try{
    const method=await fetch(url+'/api/tutor')
    assert.equal(method.status,405)
    const response=await fetch(url+'/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:'How do I book?'})})
    assert.equal(response.status,503)
    assert.equal((await response.json()).configured,false)
    assert.equal((await fetch(url+'/accounts.js')).status,200)
  }finally{server.closeAllConnections();server.close()}
})
test('withdrawal cannot override a concurrent booking, even with a stale mentor view',()=>{
  const s=seed(now),o=s.offers[0],start=available(s,o,now)[0]
  const withdraw=u=>transact(s,u,'withdraw',{offer:0,start},now)
  assert.throws(()=>withdraw(2),/mentor/)
  const b=transact(s,0,'book',{offer:0,start},now)
  assert.throws(()=>withdraw(o.mentor),/booked/)
  assert.equal(balance(s,0),7)
  transact(s,0,'cancel',{id:b.id},now)
  withdraw(o.mentor)
  assert.ok(!available(s,o,now).includes(start))
  assert.throws(()=>transact(s,2,'book',{offer:0,start},now),/unavailable/)
})
test('learning outcome is validated and retained across time changes',()=>{
  const s=seed(now),input={title:'Voice',goal:'  Sing a scale.  ',category:'Music',level:'Beginner',cost:1,duration:30,slots:[now+157*hour]}
  assert.throws(()=>transact(s,0,'create',{...input,goal:'a'.repeat(161)},now),/160/)
  const o=transact(s,0,'create',input,now)
  transact(s,0,'extend',{offer:o.id,slots:[now+158*hour]},now)
  assert.equal(o.goal,'Sing a scale.')
})
