const test=require('node:test'), assert=require('node:assert/strict')
const {seed,transact,balance,people,active,available,rating,hour,week}=require('./engine.js')
const now=Date.UTC(2026,11,14,10)
const book=(s,i,j=0,u=0)=>transact(s,u,'book',{offer:i,start:s.offers[i].slots.filter(t=>t>now)[j]},now)
const cancel=(s,b,t=now)=>transact(s,b.user,'cancel',{id:b.id},t)
function conserved(s){
  const pending=s.sessions.filter(b=>b.status==='Booked').reduce((a,b)=>a+b.cost,0)
  assert.equal(people.reduce((a,_,i)=>a+balance(s,i),0)+pending+s.retained,people.length*10)
  for(let u=0;u<people.length;u++)assert.ok(balance(s,u)>=0)
  assert.equal(new Set(s.sessions.map(b=>b.id)).size,s.sessions.length)
}
function run(name,fn){
  test(name,()=>{const s=seed(now);fn(s);conserved(JSON.parse(JSON.stringify(s)))})
}
run('16 offers and a fully reserved one',s=>{
  assert.equal(s.offers.length,16);assert.equal(available(s,s.offers[14],now).length,0)
})
run('immediate debit, no early earnings',s=>{
  assert.equal(balance(s,0),10);const mentor=balance(s,1), b=book(s,0)
  assert.equal(balance(s,0),7);assert.equal(balance(s,1),mentor);assert.equal(s.entries.at(-1).id,b.id)
})
run('4 credits cannot buy a 5-credit lesson',s=>{
  book(s,0);book(s,3,1);assert.equal(balance(s,0),4);assert.throws(()=>book(s,4,2),/Not enough/)
})
run('self booking',s=>assert.throws(()=>book(s,15),/own offer/))
run('taken slot',s=>{book(s,0);assert.throws(()=>book(s,0,0,2),/unavailable/)})
run('past slot and fabricated time',s=>{
  for(const start of [s.offers[0].slots[0],now+60000])assert.throws(()=>transact(s,0,'book',{offer:0,start},now),/unavailable/)
})
run('three active bookings',s=>{
  book(s,0);book(s,2,1);book(s,6,2);assert.equal(active(s,0).length,3)
  assert.throws(()=>book(s,10,3),/limit reached/)
})
run('partial overlap blocked and exact adjacency allowed',s=>{
  const b=book(s,0);s.offers[2].slots=[b.start+30*60000,b.start+hour]
  assert.throws(()=>book(s,2),/overlap/);book(s,2,1)
})
for(const [delta,cost] of [[5*hour,3],[2*hour,3],[2*hour-1,1],[hour,1]]){
  run('refund with '+delta+'ms remaining',s=>{
    const b=book(s,0,1);cancel(s,b,b.start-delta)
    assert.equal(b.refund,cost);assert.equal(s.entries.at(-1).amount,cost)
    assert.ok(available(s,s.offers[0],b.start-delta).includes(b.start))
    assert.throws(()=>cancel(s,b),/Booked/)
    assert.throws(()=>transact(s,b.mentor,'complete',b,b.start+1),/Booked/)
  })
}
run('late 1-credit cancellation has a zero refund entry',s=>{
  const b=book(s,10);cancel(s,b,b.start-hour);assert.equal(s.entries.at(-1).amount,0)
})
run('mentor-only completion, after start, no duplicate pay or cancel',s=>{
  const b=book(s,0);const before=balance(s,1)
  for(const t of [now,b.start])assert.throws(()=>transact(s,1,'complete',b,t),/after/)
  assert.throws(()=>transact(s,2,'complete',b,b.start+1),/mentor/)
  transact(s,1,'complete',b,b.start+1);assert.equal(balance(s,1),before+3)
  assert.throws(()=>transact(s,1,'complete',b,b.start+2),/Booked/);assert.throws(()=>cancel(s,b),/Booked/)
})
run('rating once after completion and recompute average',s=>{
  const b=book(s,0), vote=stars=>transact(s,0,'rate',{id:b.id,stars},b.start+2)
  assert.throws(()=>vote(1),/completed/);transact(s,1,'complete',b,b.start+1)
  for(const n of [0,6,2.5])assert.throws(()=>vote(n),/stars/)
  vote(3);assert.equal(rating(s,s.offers[0]),4);assert.throws(()=>vote(5),/already/)
})
run('new offers require valid fields and real future slots',s=>{
  const valid={title:'Drawing',category:'Design',level:'Beginner',duration:30,cost:1,slots:[now+hour]}
  for(const invalid of [{slots:[]},{cost:0},{cost:6},{cost:1.1},{duration:40},{title:' '},{category:''},{level:null},{slots:[now]},{slots:[now+week+1]},{slots:[now+hour,now+hour]}]){
    assert.throws(()=>transact(s,0,'create',{...valid,...invalid},now))
  }
  const o=transact(s,0,'create',valid,now)
  assert.equal(o.mentor,0);assert.throws(()=>transact(s,0,'create',valid,now),/overlap/)
})
run('serialized offers, reviews, ledgers and bookings survive reload',s=>{
  book(s,0);assert.deepEqual(JSON.parse(JSON.stringify(s)),s)
})
run('a mentor attending another lesson cannot teach simultaneously',s=>{
  const b=book(s,0,0,2),o=s.offers[1]
  assert.equal(b.start, o.slots.find(t=>t>now))
  assert.ok(!available(s,o,now).includes(b.start))
  assert.throws(()=>book(s,1),/unavailable/)
  cancel(s,b)
  assert.ok(available(s,o,now).includes(b.start))
  book(s,1)
})
run('rejected refund at the two-hour boundary leaves the session untouched',s=>{
  const b=book(s,0,1),snapshot=JSON.stringify(s)
  assert.throws(()=>transact(s,0,'cancel',{id:b.id,expected:3},b.start-2*hour+1),/changed/)
  assert.equal(JSON.stringify(s),snapshot)
  cancel(s,b,b.start-hour)
  assert.equal(balance(s,0),8)
  const second=book(s,0,1,2)
  assert.notEqual(b.id,second.id)
})
run('unrelated members cannot cancel, review or claim another booking',s=>{
  const b=book(s,0)
  const snapshot=JSON.stringify(s)
  for(const action of ['cancel','complete','rate'])assert.throws(()=>transact(s,2,action,{id:b.id,stars:5},b.start+1))
  assert.equal(JSON.stringify(s),snapshot)
})
run('a published slot exactly seven days away can be booked after reload',s=>{
  const o=transact(s,0,'create',{title:'Piano',category:'Music',level:'Beginner',duration:30,cost:1,slots:[now+week]},now)
  const copy=JSON.parse(JSON.stringify(s))
  const b=transact(copy,2,'book',{offer:o.id,start:o.slots[0]},now)
  transact(copy,0,'complete',b,b.start+1)
  assert.equal(balance(copy,0),11)
  conserved(copy)
})
run('all five costs reconcile under both refund policies',s=>{
  for(let price=1;price<=5;price++){
    s.offers[0].cost=price
    for(const left of [hour,2*hour]){
      const t=seed(now)
      t.offers[0].cost=price
      const b=book(t,0,1)
      cancel(t,b,b.start-left)
      assert.equal(balance(t,0),10-price+(left===hour?Math.floor(price/2):price))
      conserved(t)
    }
  }
})

function publishDemo(s){
 return transact(s,0,'create',{title:'Demo class',level:'Beginner',category:'Coding',cost:3,duration:30,slots:[now+6*hour]},now)
}
test('only creator can archive a custom offer and stale actions cannot revive it',()=>{
 const s=seed(now),o=publishDemo(s)
 transact(s,1,'save',{offer:o.id,value:true},now)
 for(const [u,id] of [[1,o.id],[0,15]])assert.throws(()=>transact(s,u,'archive',{offer:id},now))
 transact(s,0,'archive',{offer:o.id},now)
 assert.equal(s.saved.length,0)
 for(const action of ['extend','book','save','archive'])assert.throws(()=>transact(s,action==='book'?1:0,action,{offer:o.id,start:now+6*hour,slots:[now+6*hour],value:true},now))
 assert.notEqual(publishDemo(s).id,o.id);conserved(s)
})
test('cannot remove a booked class, even with stale UI',()=>{
 const s=seed(now),o=publishDemo(s),b=book(s,o.id,0,1)
 assert.throws(()=>transact(s,0,'archive',{offer:o.id},now),/booking/)
 cancel(s,b);transact(s,0,'archive',{offer:o.id},now)
 assert.equal(b.status,'Cancelled');conserved(s)
})
test('written review survives offer archival and cannot be submitted twice',()=>{
 const s=seed(now),o=publishDemo(s),b=book(s,o.id,0,1)
 const submit=review=>transact(s,1,'rate',{id:b.id,stars:4,review},now+7*hour)
 assert.throws(()=>submit('early'))
 transact(s,0,'complete',{id:b.id},now+7*hour)
 for(const val of ['x'.repeat(351),{}])assert.throws(()=>submit(val))
 submit('  Clear  ');assert.throws(()=>submit('second'))
 transact(s,0,'archive',{offer:o.id},now+7*hour)
 assert.equal(JSON.parse(JSON.stringify(s)).sessions.at(-1).review,'Clear')
 assert.equal(rating(s,o),4);conserved(s)
})
test('balances and reserved credits reconcile after every action across all members',()=>{
 const s=seed(now)
 function audit(){conserved(s);people.forEach((_,i)=>assert.equal(balance(s,i),10+s.entries.filter(e=>e.u===i).reduce((n,e)=>n+e.amount,0)))}
 audit()
 const b=book(s,0);audit();cancel(s,b);audit()
 const repeat=book(s,0);audit();transact(s,repeat.mentor,'complete',{id:repeat.id},repeat.start+1);audit()
})
