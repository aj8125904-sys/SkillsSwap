'use strict'
const Skills = (() => {
  const hour = 3600000, week = 168*hour
  const people = ['Ari Sen','Mira Roy','Dev Shah','Tara Jain','Kabir Das','Lina Noor','Zoya Ali','Kai Rao']
  const cats = ['Coding','Design','Music','Languages','Academics','Creative']
  const levels = ['Beginner','Intermediate','Advanced']
  const titles = [
    ['Python Essentials',0,0,3,60],['UI Design in Figma',1,1,4,60],['Acoustic Guitar',2,0,2,30],
    ['Conversational Spanish',3,0,3,30],['Data Structures',0,2,5,60],['Street Photography',5,1,3,60],
    ['Calculus Made Simple',4,0,2,60],['Jazz Piano',2,2,5,60],['Digital Illustration',1,0,3,60],
    ['French Conversation',3,1,2,30],['Creative Writing',5,0,1,30],['Physics of Motion',4,1,4,60],
    ['React Components',0,1,4,60],['Typography Studio',1,2,5,60],['Songwriting Basics',2,0,2,30],
    ['Public Speaking',5,0,3,30]
  ]
  const check=(ok,msg)=>{ if(!ok) throw Error(msg) }
  const offer=(s,id)=>s.offers.find(o=>o.id===id)
  const ledger=(s,u)=>s.entries.filter(e=>e.u===u)
  const balance=(s,u)=>ledger(s,u).reduce((n,e)=>n+e.amount,10)
  const active=(s,u)=>s.sessions.filter(b=>b.user===u && b.status==='Booked')
  const refund=(b,now)=>b.start-now>=2*hour ? b.cost : Math.floor(b.cost/2)
  const overlap=(a,d,b,f)=>a<b+f*60000 && b<a+d*60000
  function rating(s,o){
    const votes=(s.reviews||s.sessions).filter(b=>b.offer===o.id && b.stars)
    return votes.length ? votes.reduce((sum,b)=>sum+b.stars,0)/votes.length : 0
  }
  function occupied(s,o,start) {
    return s.sessions.some(b=>b.status!=='Cancelled' && (b.mentor===o.mentor||b.user===o.mentor) &&
      overlap(b.start,b.duration,start,o.duration))
  }
  const available=(s,o,now)=>o.slots.filter(t=>t>now&&!occupied(s,o,t))
  function reason(s,u,o,start,now){
    if(u===o.mentor) return 'You cannot book your own offer.'
    if(!o.slots.includes(start)||start<=now||occupied(s,o,start)) return 'Slot unavailable. It has started or is already taken.'
    if(balance(s,u)<o.cost) return 'Not enough credits. Teach a session to earn more.'
    if(active(s,u).length>=3) return 'Booking limit reached. You can have 3 active bookings.'
    if(s.sessions.some(b=>b.status!=='Cancelled' && (b.user===u||b.mentor===u)
      && overlap(b.start,b.duration,start,o.duration))) return 'Time overlap with another learning or teaching session.'
    return ''
  }
  function withoutBooking(s,b){
    return {...s,sessions:s.sessions.filter(x=>x.id!==b.id),
      entries:s.entries.filter(x=>x.id!==b.id)}
  }
  function transact(s,u,action,p={},now=Date.now()){
    check(Number.isInteger(u)&&(s.live?s.names:people)[u],'Unknown member.')
    const entry=(b,type,amount)=>s.entries.push({u,type,amount,at:now,id:b.id,offer:b.offer})
    if(action==='reset'){
      const generation=(s.generation||0)+1
      Object.assign(s,seed(now),{generation})
      return generation
    }
    if(action==='archive'){
      const target=offer(s,p.offer)
      check(target&&target.mentor===u&&(s.live||target.id>=titles.length)&&!target.archived,'Only your published offers can be removed.')
      check(!s.sessions.some(b=>b.offer===target.id&&b.status==='Booked'),'This offer still has a booking. Finish the session before removing it.')
      target.archived=true
      target.slots=[]
      s.saved=s.saved.filter(k=>!k.endsWith('-'+target.id))
      return target
    }
    if(action==='save'){
      check(offer(s,p.offer)&&!offer(s,p.offer).archived&&typeof p.value==='boolean','Choose an existing offer.')
      const key=u+'-'+p.offer
      s.saved=s.saved.filter(x=>x!==key)
      if(p.value)s.saved.push(key)
      return p.value
    }
    if(action==='withdraw'){
      const target=offer(s,p.offer)
      check(target&&!target.archived&&target.mentor===u,'Only this mentor can remove a slot.')
      check(target.slots.includes(p.start)&&p.start>now,'Select a future slot.')
      check(!s.sessions.some(b=>b.offer===p.offer&&b.start===p.start&&b.status!=='Cancelled'),'A learner booked this slot. Keep their booking.')
      target.slots=target.slots.filter(t=>t!==p.start)
      return target
    }
    if(action==='extend'){
      const target=offer(s,p.offer)
      check(target&&!target.archived&&target.mentor===u,'Only the mentor can add times.')
      // Reuse all publication checks without publishing a duplicate offer.
      const extra=transact({...s,offers:s.offers.slice()},u,'create',{...target,slots:p.slots},now)
      target.slots=target.slots.concat(extra.slots).sort((a,b)=>a-b)
      return target
    }
    if(action==='create'){
      const {title,category,level,duration,cost,slots}=p
      check(typeof title==='string'&&title.trim()&&title.length<=72&&!/[\x00-\x1f\x7f]/.test(title),'Enter a title of 1 to 72 characters.')
      check(cats.includes(category)&&levels.includes(level),'Select a category and level.')
      check([30,60].includes(duration)&&Number.isInteger(cost)&&cost>=1&&cost<=5,'Use 30 or 60 minutes and 1–5 whole credits.')
      check(Array.isArray(slots)&&slots.length,'Add at least one time slot.')
      const times=[...slots].sort((a,b)=>a-b)
      times.forEach((t,i)=>{
        check(Number.isSafeInteger(t)&&t>now&&t<=now+week,'Choose future slots in the next 7 days.')
        check(!i||!overlap(times[i-1],duration,t,duration),'Your slots overlap.')
        check(!s.offers.some(o=>o.mentor===u&&o.slots.some(a=>overlap(a,o.duration,t,duration)))&&
          !s.sessions.some(b=>b.user===u&&b.status!=='Cancelled'&&overlap(t,duration,b.start,b.duration)), 'This time overlaps your existing schedule.')
      })
      const goal=p.goal??''
      check(typeof goal==='string'&&goal.length<=160&&!/[\x00-\x1f\x7f]/.test(goal),'Use a single line of up to 160 characters.')
      const o={id:s.offers.length,mentor:u,title:title.trim(),category,level,duration,cost,slots:times,goal:goal.trim()}
      s.offers.push(o)
      return o
    }
    if(action==='move'){
      const session=s.sessions.find(b=>b.id===p.id)
      check(session&&session.user===u&&session.status==='Booked','Choose your own active booking.')
      check(session.start===p.previous,'The time changed. Reopen My Sessions.')
      check(session.start-now>=2*hour,'Changes close two hours before the session.')
      check(session.start!==p.start,'Choose a different slot.')
      const error=reason(withoutBooking(s,session),u,offer(s,session.offer),p.start,now)
      check(!error,error)
      session.start=p.start
      session.sequence=(session.sequence||0)+1
      return session
    }
    if(action==='book'){
      const o=offer(s,p.offer)
      check(o,'Offer unavailable.')
      const error=reason(s,u,o,p.start,now)
      check(!error,error)
      const b={id:'SS-'+String(s.next++).padStart(4,'0'),user:u,mentor:o.mentor,offer:o.id,cost:o.cost,duration:o.duration,start:p.start,status:'Booked'}
      s.sessions.push(b)
      entry(b,'Booking',-b.cost)
      return b
    }
    const b=s.sessions.find(b=>b.id===p.id)
    check(b,'Booking unavailable.')
    if(action==='rate'){
      check(b.user===u&&b.status==='Completed','Only the learner can rate a completed session.')
      check(!b.stars,'You have already rated this session.')
      check(Number.isInteger(p.stars)&&p.stars>=1&&p.stars<=5,'Select 1 to 5 stars.')
      const review=p.review??''
      check(typeof review==='string'&&review.length<=350,'Keep the review within 350 characters.')
      b.review=review.trim();b.ratedAt=now
      b.stars=p.stars
      return b
    }
    check(b.status==='Booked','Only a Booked session can be changed.')
    if(action==='complete'){
      check(u===b.mentor,'Only this mentor can complete the session.')
      check(now>b.start,'You can complete this session only after its start time.')
      b.status='Completed'
      entry(b,'Earning',b.cost)
    } else if(action==='cancel'){
      check(u===b.user,'Only the learner can cancel.')
      const amount=refund(b,now)
      check(p.expected===undefined||p.expected===amount,'Refund changed. Close and check the new amount.')
      b.refund=amount
      b.status='Cancelled'
      entry(b,'Refund',b.refund)
      s.retained+=b.cost-b.refund
    } else throw Error('Unknown action.')
    return b
  }
  const examples=[
   'The list exercises helped me understand why my loop skipped the last item. I left with a practice file.',
   'We rebuilt a signup screen using auto layout. I would have liked a little more time on responsive frames.',
   'Switching between G and C finally clicked when we slowed the strumming pattern down.',
   'Ordering lunch in Spanish was fun. The last conversation went a bit fast for me.',
   'Tracing a queue on paper made the implementation easier to follow.',
   'We reviewed three of my photos and tried different crops. The feedback was specific.',
   'The slope example helped me see what the derivative represents. More practice problems would help.',
   'We broke a chord progression into two bars at a time and practised with a metronome.',
   'Seeing the sketch turn into separate colour layers was useful. The shading demo was short.',
   'I got to practise directions and hear how to improve my pronunciation.',
   'The opening paragraph exercise was helpful, but we ran out of time for a second draft.',
   'Drawing the force diagram first made the equations much less confusing.',
   'We fixed a state update in a small counter and then tried the same pattern on a list.',
   'The before and after spacing comparison made my poster easier to read.'
  ]
  const extraReviews=[
   [1, 5, 'Component variants and spacing tokens finally made sense after rebuilding a real navbar together.'],
   [2, 3, 'Helpful chord transitions, though I needed a few extra minutes to match the strumming tempo.'],
   [3, 5, 'Role-playing café dialogues felt super natural and boosted my confidence immediately.'],
   [4, 4, 'Walking through BFS and DFS step by step cleared up my confusion before mock interviews.'],
   [5, 4, 'Great tips on metering in harsh sunlight; we practiced framing candid scenes in ten minutes.'],
   [6, 3, 'Clear intuition on limits, would love one more worked chain-rule sheet next session.'],
   [7, 5, 'Voicing ii-V-I progressions smoothly across octaves unlocked my left-hand comping.'],
   [8, 4, 'Brush settings and clipping masks saved me hours of messy coloring work.'],
   [9, 5, 'Patient corrections on vowel sounds and practical travel phrases I can use right away.'],
   [10, 4, 'Strong structure for hooks and pacing; we trimmed a clunky intro down to three crisp lines.'],
   [11, 5, 'Breaking projectile motion into x and y tables made every textbook problem straightforward.'],
   [12, 3, 'Good walkthrough of controlled inputs; we rushed slightly through custom hooks at the end.'],
   [13, 5, 'Optical kerning and hierarchy checks transformed my slide deck from cramped to balanced.'],
   [1, 4, 'Clean figma shortcuts and constraints demo—immediately sped up my prototyping workflow.'],
   [4, 5, 'Dry-running recursion trees on paper made memoization click on the very first try.'],
   [7, 4, 'Solid ear-training warmups and guide-tone drills with realistic practice goals.'],
   [11, 4, 'Clear free-body sketches and unit checks that caught two sign mistakes I always made.']
  ]
  function labelExamples(state){
    if(state.live)return state
    for(const b of state.sessions){
      if(b.id==='SS-'+(1001+b.offer)&&b.offer<14&&b.stars&&b.status==='Completed'&&!b.review){
        b.review=examples[b.offer];b.sample=true;b.ratedAt=b.start+b.duration*60000
      }
    }
    return state
  }
  function seed(now=Date.now()){
    const s={offers:[],sessions:[],entries:[],next:1001,retained:0,saved:[]}
    const base=Math.ceil(now/900000)*900000
    titles.forEach(([title,c,l,cost,duration],i)=>{
      const mentor=i===15?0:i%7+1
      const slots=[1,5,28,76,124].map(h=>base+(h+Math.floor(i/7)*1.5)*hour)
      s.offers.push({title,category:cats[c],level:levels[l],cost,duration,id:i,mentor,slots})
    })
    // Completed demo exchanges are recorded through the same ledger as new ones.
    for(let i=0;i<14;i++){
      const o=s.offers[i], u=o.mentor%7+1, t=base-(30-i)*2*hour
      o.slots.unshift(t)
      const b=transact(s,u,'book',{offer:i,start:t},t-hour)
      transact(s,o.mentor,'complete',b,t+hour)
      transact(s,u,'rate',{id:b.id,stars:[5,4,4,4,5,5,4][i%7]},t+hour)
    }
    // Additional balanced peer reviews across offers 1..13 for distinct realistic star averages.
    extraReviews.forEach(([offerIdx,stars,review],idx)=>{
      const o=s.offers[offerIdx]
      const u=[1,2,3,4,5,6,7].filter(m=>m!==o.mentor).sort((a,b)=>balance(s,b)-balance(s,a))[0]
      const t=base-(70+idx*3)*hour
      o.slots.unshift(t)
      const b=transact(s,u,'book',{offer:offerIdx,start:t},t-hour)
      transact(s,o.mentor,'complete',b,t+hour)
      transact(s,u,'rate',{id:b.id,stars,review},t+hour)
      b.sample=true
    })
    const o=s.offers[14]
    o.slots=[base-hour,base+8*hour,base+10*hour]
    transact(s,3,'book',{offer:14,start:o.slots[0]},base-2*hour)
    for(let i=1;i<3;i++)transact(s,3+i,'book',{offer:14,start:o.slots[i]},now)
    return labelExamples(s)
  }
  return {labelExamples,withoutBooking,seed,transact,offer,ledger,balance,active,refund,available,rating,reason,people,cats,levels,hour,week}
})()
if(typeof module!=='undefined') module.exports=Skills
