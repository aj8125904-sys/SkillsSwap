'use strict'
const palettes={aurora:'Obsidian Aurora',arctic:'Arctic Glass',emerald:'Emerald Intelligence',gold:'Midnight Gold'}
function applyTheme(t){
 document.body.dataset.theme=localStorage.universeTheme=palettes[t]?t:'aurora'
 document.body.classList.toggle('light',t==='arctic')
 document.body.dataset.motion=localStorage.motion||'on'
}
const navTo=(label,id,cls='ghost')=>btn(label,'nav',id,cls)
const action=(label,id,cls='ghost')=>btn(label,'extra',id,cls)
const model=name=>`<canvas class="model" role="img" aria-label="Interactive ${name} sculpture" data-scene="${name}" style="background-image:url(assets/${name}.webp)"></canvas>`
function themes(){modal('<h2>Appearance</h2><p>Choose a palette for your universe.</p>'+rail(Object.entries(palettes).map(([id,label])=>action(label,'palette-'+id,'palette '+id)))+action(localStorage.motion==='off'?'Standard motion':'Reduce motion','motion'));rails(dlg)}

// Flush horizontal carousel with boundary-disabled arrows and accurate right-edge counter
function rail(items){
 if(!items.length)return '<p>Be the first to teach a skill here.</p>'
 return `<div class="rail"><div class="strip" tabindex="0" aria-label="Carousel, use arrow keys">${items.join('')}</div><div class="paging"><button type="button" aria-label="Previous" data-step="-1" disabled>←</button><small class="railCount">1 / ${items.length}</small><button type="button" aria-label="Next" data-step="1">→</button></div></div>`
}
function rails(scope){
 for(const track of scope.querySelectorAll('.strip')){
  const prevBtn=track.parentNode.querySelector('[data-step="-1"]')
  const nextBtn=track.parentNode.querySelector('[data-step="1"]')
  const counter=track.parentNode.querySelector('.railCount')
  const stepWidth=()=>{
   const gap=parseFloat(getComputedStyle(track).columnGap||getComputedStyle(track).gap)||0
   return Math.max(1,(track.firstElementChild?.offsetWidth||260)+gap)
  }
  const syncPaging=()=>{
   const st=WorkspaceLogic.validateCarouselPaging({
    scrollLeft:track.scrollLeft,
    scrollWidth:track.scrollWidth,
    clientWidth:track.clientWidth,
    itemCount:track.children.length,
    stepWidth:stepWidth()
   })
   if(counter)counter.textContent=st.index+' / '+st.total
   if(prevBtn)prevBtn.disabled=st.atStart
   if(nextBtn)nextBtn.disabled=st.atEnd
  }
  const move=d=>{
   const maxScroll=Math.max(0,track.scrollWidth-track.clientWidth)
   const sw=stepWidth()
   let target=track.scrollLeft+d*sw
   if(d>0&&(maxScroll-target)<sw*0.45)target=maxScroll
   if(d<0&&target<sw*0.35)target=0
   track.scrollTo({left:Math.max(0,Math.min(maxScroll,target)),behavior:reduced.matches||localStorage.motion==='off'?'instant':'smooth'})
   setTimeout(syncPaging,260)
  }
  if(prevBtn)prevBtn.onclick=()=>move(-1)
  if(nextBtn)nextBtn.onclick=()=>move(1)
  track.onkeydown=e=>{dragged=false;if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}}
  track.onscroll=syncPaging
  let start,x,dragged
  track.onpointerdown=e=>{dragged=false;if(e.pointerType==='mouse'){start=e.clientX;x=track.scrollLeft}}
  track.onpointermove=e=>{if(start==null||!e.buttons)return;if(Math.abs(e.clientX-start)>6){dragged=true;track.setPointerCapture(e.pointerId);track.style.scrollSnapType='none';track.scrollLeft=x+start-e.clientX}}
  track.onpointerup=track.onpointercancel=()=>{start=null;track.style.scrollSnapType='';syncPaging()}
  track.addEventListener('click',e=>{if(dragged){e.stopPropagation();dragged=false}},true)
  syncPaging()
  requestAnimationFrame(syncPaging)
 }
}

const pages={home:'Home',market:'Marketplace',dashboard:'Dashboard',sessions:'My Sessions',mentor:'Mentor Desk',wallet:'Wallet',tutor:'NEXUS AI',stream:'SkillStream',lab:'SkillLab',activity:'Activity',account:'Account'}
function menu(){
 modal('<h2>Go to</h2><input id="findPage" placeholder="Find a page" aria-label="Find a page"><div class="dest">'+Object.entries(pages).map(([id,n])=>navTo(n,id)).join('')+action('Calendar','schedule')+btn('Leaderboard','leaders')+btn('Appearance','theme')+'</div>')
 $('#findPage').focus()
 $('#findPage').oninput=e=>dlg.querySelectorAll('.dest button').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();menu()}})

// Subtle atmospheric twilight particles on #home
let castleRaf=0, castleStop=null
function stopCastleFx(){
 if(castleRaf){cancelAnimationFrame(castleRaf);castleRaf=0}
 if(castleStop){castleStop();castleStop=null}
}
function startCastleFx(){
 stopCastleFx()
 const opening=$('.opening'), canvas=$('.castleFx'), viewEl=$('.opening .view')
 if(!opening||!canvas||reduced.matches||localStorage.motion==='off')return
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 let w=0,h=0,px=0,py=0,tx=0,ty=0
 const resize=()=>{
  const rect=opening.getBoundingClientRect()
  const dpr=Math.min(window.devicePixelRatio||1,2)
  w=Math.max(320,Math.round(rect.width));h=Math.max(400,Math.round(rect.height))
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  ctx.setTransform(dpr,0,0,dpr,0,0)
 }
 resize()
 const stars=Array.from({length:36},(_,i)=>({
  x:((i*73.1)%100)/100,y:((i*37.7)%46)/100,r:0.8+(i%3)*0.6,
  phase:i*0.9,speed:0.7+(i%5)*0.3
 }))
 const fireflies=Array.from({length:20},(_,i)=>({
  x:((i*41.3)%100)/100,y:0.42+((i*29.1)%52)/100,
  vx:((i%2?1:-1)*(0.008+(i%4)*0.004)),vy:-(0.006+(i%3)*0.005),
  r:1.5+(i%3)*0.8,phase:i*1.3,hue:i%3===0?'195,248,160':i%3===1?'255,236,168':'156,225,255'
 }))
 const onMove=e=>{
  const rect=opening.getBoundingClientRect()
  tx=((e.clientX-rect.left)/Math.max(1,rect.width)-0.5)*14
  ty=((e.clientY-rect.top)/Math.max(1,rect.height)-0.5)*8
 }
 const onLeave=()=>{tx=0;ty=0}
 opening.addEventListener('pointermove',onMove,{passive:true})
 opening.addEventListener('pointerleave',onLeave,{passive:true})
 window.addEventListener('resize',resize,{passive:true})
 castleStop=()=>{
  opening.removeEventListener('pointermove',onMove)
  opening.removeEventListener('pointerleave',onLeave)
  window.removeEventListener('resize',resize)
 }
 let last=performance.now()
 function frame(now){
  castleRaf=requestAnimationFrame(frame)
  if(document.hidden||page!=='home'||opening.classList.contains('space')||localStorage.motion==='off')return
  const dtMs=now-last
  if(scrollY>innerHeight*1.05||dtMs<33)return
  const dtSec=Math.min(0.05,dtMs/1000);last=now
  const t=now*0.001
  px+=(tx-px)*0.06;py+=(ty-py)*0.06
  if(viewEl&&scrollY<40){
   const breath=1.015+Math.sin(t*0.3)*0.015
   const driftX=Math.sin(t*0.2)*6-px
   const driftY=Math.cos(t*0.18)*3.5-py
   viewEl.style.transform=`translate3d(${driftX.toFixed(2)}px,${driftY.toFixed(2)}px,0) scale(${breath.toFixed(4)})`
  }
  ctx.clearRect(0,0,w,h)
  for(const st of stars){
   const a=0.25+0.68*(0.5+0.5*Math.sin(t*st.speed+st.phase))
   ctx.fillStyle=`rgba(255,250,224,${a.toFixed(3)})`
   ctx.beginPath();ctx.arc(st.x*w+px*0.3,st.y*h+py*0.2,st.r,0,Math.PI*2);ctx.fill()
  }
  for(const f of fireflies){
   f.x+=(f.vx+Math.sin(t*0.8+f.phase)*0.008)*dtSec
   f.y+=f.vy*dtSec
   if(f.y<0.28){f.y=0.96;f.x=0.06+Math.random()*0.88}
   if(f.x<0.02)f.x=0.98
   if(f.x>0.98)f.x=0.02
   const pulse=0.35+0.65*(0.5+0.5*Math.sin(t*2.1+f.phase))
   const fx=f.x*w+px*0.7, fy=f.y*h+py*0.5
   const halo=ctx.createRadialGradient(fx,fy,0,fx,fy,f.r*5)
   halo.addColorStop(0,`rgba(${f.hue},${(0.82*pulse).toFixed(3)})`)
   halo.addColorStop(1,`rgba(${f.hue},0)`)
   ctx.fillStyle=halo
   ctx.beginPath();ctx.arc(fx,fy,f.r*5,0,Math.PI*2);ctx.fill()
  }
 }
 castleRaf=requestAnimationFrame(frame)
}

let watch
function decorate(){
 watch?.disconnect()
 if(page==='home'){
  const id=activeIdentity()
  const authLabel=id?(identityAvatarHtml(id)+' '+esc(id.name.split(' ')[0])):'Sign in'
  $('header').innerHTML=`<div class="topline">${navTo('<img src="assets/mark.svg" width="41" alt="">SkillSwap','home','brand')}<div class="links">${navTo('Marketplace','market','')}${navTo('Dashboard','dashboard','')}${navTo('NEXUS AI','tutor','')}${navTo('SkillLab','lab','')}</div><div>${btn(icon('Sun'),'theme','','','aria-label="Appearance"')}${navTo(authLabel,'account','frame')}${id?btn('Sign out','signout','','frame'):''}${action('☰','menu','menu')}</div></div>`
  $('footer').innerHTML=`<div>SkillSwap · Beyond Learning. · Roll no. 2601010037 · SDG 4 — Quality Education</div><div>${Object.entries(pages).map(([pid,n])=>navTo(n,pid,'')).join('')}${action('Calendar','schedule')}${btn('Leaderboard','leaders')}${btn('Help','help')}${btn('Accessibility','theme')}${action('Privacy & credit policy','faq')}${action('Project information','info')}</div>`
  startCastleFx()
  bindHomeChapters()
 }else{
  homeChapterObs?.disconnect()
  main.insertAdjacentHTML('afterbegin','<div class="jump">'+action('☰  Menu','menu','')+['dashboard','lab','stream','tutor','activity'].map(k=>navTo(pages[k],k,page===k?'on':'')).join('')+'</div>')
  if(page==='tutor'){
   const speakingNow=Boolean(window.speechSynthesis?.speaking)
   $('.tutorPanel').insertAdjacentHTML('beforebegin','<div class="mini">'+model('core')+`<button type="button" id="readAnswerBtn" class="ghost" data-do="extra" data-id="voice">${speakingNow?'Stop reading':'Read answer'}</button>`+action('Clear chat','clearChat')+action('Save to notebook','saveChat')+'</div>')
  }
 }
 if(page!=='home'&&$('.jump'))$('.jump').insertAdjacentHTML('beforeend','<div class="localtime">'+icon('Clock',15)+'<time data-live></time></div>')
 else if(page==='home'&&$('.base'))$('.base').insertAdjacentHTML('afterbegin','<time data-live></time>')
 updateTime()
 if(s?.live&&['lab','stream','activity'].includes(page)&&$('.jump'))$('.jump').insertAdjacentHTML('afterend','<small id="studyStatus" role="status">'+(dirty?'Unsaved changes':'Study sync on')+'</small>')
 if(page!=='home'&&$('.jump'))$('.jump').insertAdjacentHTML('beforeend','<small class="scopeTag">'+(s?.live?'Private member account':'Public demo workspace')+'</small>')
 rails(main)
 document.dispatchEvent(new Event('scenechange'))
 if(!reduced.matches&&localStorage.motion!=='off'){
  watch=new IntersectionObserver(entries=>entries.forEach(e=>{
   if(!e.isIntersecting||localStorage.motion==='off'||reduced.matches)return
   watch.unobserve(e.target)
   e.target.animate([{opacity:.08,transform:'translateY(36px) scale(.978)'},{opacity:1,transform:'none'}],{duration:640,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'})
  }),{rootMargin:'-5% 0px',threshold:0.06})
  document.querySelectorAll('.chapter,.deck,.toolCard,.streamCard').forEach(el=>watch.observe(el))
 }
}

const faq=[
 ['How do I start?','Open Marketplace right away in Demo mode, or visit Account to create a personal account or continue with Google. Everyone starts with 10 time credits.'],
 ['Where do credits go?','Start with 10 credits. A booking deducts its full price immediately. The mentor earns the price only when they mark the session Completed after it starts.'],
 ['Can I cancel?','Cancel 2 hours or more before the start for a 100% full refund. Later cancellations while still Booked return 50% rounded down (e.g. 3 credits → 1 credit).'],
 ['Who can rate a session?','Only the learner can leave one rating from 1 to 5 stars after the session is marked Completed.'],
 ['What can NEXUS do?','Ask any SkillSwap rule or general learning question by typing or Voice Mic in English or Hindi. Review the transcript before sending.'],
 ['Where is my work saved?','Signed-in members save privately to the live server database; Demo workspace stays in browser storage for instant evaluation.']]

const subjects=['Programming','Artificial Intelligence','Creative Design','Mathematics','Languages','Science','Communication','Skill Exchange']

function metrics(){
 const done=own().filter(x=>x.status==='Completed'),taught=teaching().filter(x=>x.status==='Completed')
 const days=Array.from({length:7},(_,i)=>{
  const d=new Date(clock());d.setDate(d.getDate()-6+i)
  const n=done.filter(x=>dateKey(x.start)===dateKey(d.getTime())).length
  return {label:d.toLocaleDateString('en',{weekday:'short'}),n}
 })
 const hasActivity=days.some(d=>d.n>0)
 const chartHtml=hasActivity
  ?`<div class="weekplot">${days.map(d=>`<div><span>${d.n}</span><i style="height:${6+Math.min(84,d.n*22)}px"></i><small>${d.label}</small></div>`).join('')}</div>`
  :`<div class="emptyChart"><strong>No completed lessons in the past 7 days</strong><p>Book a peer session in Marketplace and complete it to track your weekly learning streak.</p>${navTo('Explore skills','market','primary')}</div>`
 const cardsReviewed=(study?.decks||[]).flatMap(d=>d.cards||[]).reduce((n,c)=>n+(c.reviews||0),0)
 const quizTotal=study?.quiz?.total||0, quizRight=study?.quiz?.right||0
 const quizLabel=quizTotal?`${quizRight}/${quizTotal} (${Math.round(quizRight*100/quizTotal)}%)`:'0 answered'
 const lessonsTracked=Object.values(study?.videos||{}).filter(v=>v&&(v.completed||(v.progress||0)>0)).length
 const noteWords=(study?.notes||'').trim()?(study.notes.trim().split(/\s+/).length):0
 const teachHours=taught.reduce((n,x)=>n+x.duration,0)/60
 const teachHoursLabel=(Number.isInteger(teachHours)?teachHours:Number(teachHours.toFixed(1)))+'h'
 return `<div class="numbers">${[[balance(s,u),'Available credits'],[active(s,u).filter(x=>x.start>clock()).length,'Upcoming sessions'],[new Set(done.map(x=>x.offer)).size,'Skills learned'],[teachHoursLabel,'Teaching hours']].map(([n,l],i)=>`<div>${icon(['Coins','CalendarDays','GraduationCap','Clock'][i],22)}<small>${l}</small><strong>${n}</strong></div>`).join('')}</div>
 <div class="studyPulse" aria-label="Real-time study progress">
  <div><small>Flashcard reviews</small><strong>${cardsReviewed}</strong></div>
  <div><small>SkillLab Quiz</small><strong>${quizLabel}</strong></div>
  <div><small>Lessons tracked</small><strong>${lessonsTracked}</strong></div>
  <div><small>Notebook words</small><strong>${noteWords}</strong></div>
 </div>
 <h2 class="minor">Learning activity · past 7 days</h2>${chartHtml}`
}

function milestones(){
 const items=WorkspaceLogic.deriveMilestones({
  ownSessions:own(),
  teachingSessions:teaching()
 })
 return `<h2 class="minor">Milestones</h2><div class="milestoneGrid">${items.map(m=>`<article class="milestoneCard state-${m.state}"><div class="milestoneTop"><strong>${esc(m.title)}</strong><span class="milestoneState">${esc(m.statusLabel)}</span></div><p>${esc(m.hint)}</p></article>`).join('')}</div>`
}

function dashboard(){
 loadStudy()
 main.innerHTML='<div class="vista"><h1>Your learning universe</h1>'+esc(people[u])+' · <span data-today></span></div>'+metrics()+nextLesson()+'<div class="row">'+navTo('View sessions','sessions','primary')+navTo('Activity feed','activity','ghost')+navTo('SkillLab','lab','ghost')+navTo('SkillStream','stream','ghost')+action('Weekly calendar','schedule')+btn('Top mentors','leaders')+'</div>'+milestones()+cloudUI()
}

// Interactive Meadow Flashcard showcase cards for #home
const meadowCards=[
 {tag:'Time Credits',q:'How many starting credits does every new SkillSwap member receive?',a:'10 starting credits — and every balance always equals 10 + the sum of every Booking, Refund, and Earning entry.'},
 {tag:'2-Hour Refund Rule',q:'You cancel a 3-credit booking 1 hour before start. How many credits return?',a:'1 credit (50% rounded down via Math.floor(3 / 2)), and the slot reopens immediately for other learners.'},
 {tag:'Mentor Economics',q:'When do time credits transfer into the mentor’s Credit Wallet?',a:'Only when the mentor marks the Booked session Completed after its scheduled start time — never at booking time.'},
 {tag:'Active Recall · Python',q:'What does a list comprehension [x*x for x in range(4)] return?',a:'[0, 1, 4, 9] — concise, readable iteration you can run live inside SkillLab → Playground.'},
 {tag:'Booking Safeguards',q:'How many active bookings can a learner hold at the same time?',a:'At most 3 active bookings — plus automatic blocks against overlaps, past/taken slots, low balance, and self-booking.'},
 {tag:'Spaced Repetition',q:'Why does SkillLab use SM-2 spaced repetition intervals?',a:'Reviewing cards right before you forget multiplies retention — moving intervals from 1 day to 2, 4, 8, and up to 60 days.'}
]
let meadowIdx=0, meadowFlipped=false, homeChapterObs=null

function renderMeadowCard(){
 const c=meadowCards[meadowIdx%meadowCards.length]
 const cardEl=$('#meadowCard'), countEl=$('#meadowCount')
 if(!cardEl)return
 cardEl.classList.toggle('isFlipped',meadowFlipped)
 cardEl.setAttribute('aria-pressed',String(meadowFlipped))
 const tag=$('#meadowTag'), front=$('#meadowFrontText'), back=$('#meadowBackText')
 if(tag)tag.textContent=c.tag
 if(front)front.textContent=c.q
 if(back)back.textContent=c.a
 if(countEl)countEl.textContent=(meadowIdx+1)+' / '+meadowCards.length
}

let chapterLockUntil=0, chapterSpyRaf=0
function setActiveChapter(idx){
 const dots=[...document.querySelectorAll('.chapterNav button')]
 if(!dots.length)return
 for(const d of dots){
  const on=d.dataset.jumpChapter===String(idx)
  d.classList.toggle('active',on)
  if(on)d.setAttribute('aria-current','location')
  else d.removeAttribute('aria-current')
 }
}
function syncActiveChapter(){
 if(page!=='home'||performance.now()<chapterLockUntil)return
 const secs=[...document.querySelectorAll('main > section[data-chapter]')]
 if(!secs.length)return
 const docH=document.documentElement.scrollHeight
 if(scrollY<80){setActiveChapter(secs[0].dataset.chapter);return}
 if(scrollY+innerHeight>=docH-48){setActiveChapter(secs[secs.length-1].dataset.chapter);return}
 const anchor=innerHeight*0.42
 let best=secs[0], bestDist=Infinity
 for(const sec of secs){
  const r=sec.getBoundingClientRect()
  if(r.top<=anchor&&r.bottom>=anchor){best=sec;break}
  const dist=Math.min(Math.abs(r.top-anchor),Math.abs(r.bottom-anchor))
  if(dist<bestDist){bestDist=dist;best=sec}
 }
 setActiveChapter(best.dataset.chapter)
}
function jumpToChapter(idx){
 const targetSec=document.querySelector('main > section[data-chapter="'+idx+'"]')
 if(!targetSec)return
 chapterLockUntil=performance.now()+(reduced.matches||localStorage.motion==='off'?80:700)
 setActiveChapter(idx)
 targetSec.scrollIntoView({behavior:reduced.matches||localStorage.motion==='off'?'auto':'smooth',block:'start'})
}
function bindHomeChapters(){
 homeChapterObs?.disconnect()
 const nav=$('.chapterNav')
 if(!nav)return
 chapterLockUntil=0
 syncActiveChapter()
 nav.onkeydown=e=>{
  const btns=[...nav.querySelectorAll('button[data-jump-chapter]')]
  const cur=btns.indexOf(document.activeElement)
  if(cur<0)return
  let next=cur
  if(e.key==='ArrowDown'||e.key==='ArrowRight')next=Math.min(btns.length-1,cur+1)
  else if(e.key==='ArrowUp'||e.key==='ArrowLeft')next=Math.max(0,cur-1)
  else if(e.key==='Home')next=0
  else if(e.key==='End')next=btns.length-1
  else return
  e.preventDefault()
  btns[next].focus()
  jumpToChapter(btns[next].dataset.jumpChapter)
 }
}

// Focused Home with Hero, 01 Orbit, 02 Featured Skills, 03 Meadow Flashcards, 04 Journey & Credits, 05 Tools & Mentors, FAQ + CTA
function home(){
 loadStudy()
 const id=activeIdentity()
 const now=clock()
 const signedInBanner=id?`<div class="heroSignedIn"><span>Signed in as <strong>${esc(id.name)}</strong> · ${credits(balance(s,u))}</span>${navTo('Open Dashboard →','dashboard','ghost')}</div>`:''
 const allActiveOffers=s.offers.filter(o=>!o.archived)
 const activeOffers=allActiveOffers.slice(0,12)
 const posters=activeOffers.map(o=>{
  const slots=available(s,o,now)
  const slotLine=slots.length?`${slots.length} open slot${slots.length===1?'':'s'} · ${dt(slots[0])}`:'Fully Booked'
  const art=typeof SkillCatalog!=='undefined'?SkillCatalog.posterFor(o):''
  return `<article class="poster tile">${art}<small class="meta">${esc(o.category)} · ${credits(o.cost)}</small><h3>${esc(o.title)}</h3><p class="posterSlot">${esc(slotLine)}</p>${action('Explore →','skill-'+o.id)}</article>`
 })
 const activeMentorSet=new Set(allActiveOffers.map(o=>o.mentor))
 const rankedMentors=WorkspaceLogic.rankMentors(s,people,{now,sortBy:'overall'}).filter(m=>activeMentorSet.has(m.i))
 const mentorCards=rankedMentors.map(m=>btn(avatar(m.i)+esc(m.name),'profile',m.i,'badge'))
 const mc=meadowCards[meadowIdx%meadowCards.length]
 const allCards=(study?.decks||[]).flatMap(d=>d.cards||[])
 const dueCardsCount=allCards.filter(c=>!c.due||c.due<=now).length
 const dueCardsLabel=dueCardsCount?`${dueCardsCount} card${dueCardsCount===1?'':'s'} due`:'All caught up'
 const catalogCount=typeof SkillCatalog!=='undefined'?SkillCatalog.entries.length:17
 const validCatIds=new Set((typeof SkillCatalog!=='undefined'?SkillCatalog.entries:[]).map(l=>l.videoId))
 const customVidCount=Object.keys(study?.videos||{}).filter(k=>!validCatIds.has(k)&&/^[\w-]{11}$/.test(k)).length
 const totalLessonsCount=catalogCount+customVidCount
 const trackedLessonsCount=Object.values(study?.videos||{}).filter(v=>v&&(v.completed||(v.progress||0)>0)).length
 const journeySteps=[
  {num:'01',title:'Discover',desc:`Search ${allActiveOffers.length} live peer skill offer${allActiveOffers.length===1?'':'s'} by title, mentor, category, level, credit cost, or average rating.`,cta:'Browse Marketplace →',route:'market'},
  {num:'02',title:'Book',desc:'Pick an open slot over the next 7 days. Credits deduct immediately with a unique booking ID and 5 built-in safeguards.',cta:'Choose a Slot →',route:'market'},
  {num:'03',title:'Learn',desc:'Track upcoming sessions in My Sessions. Cancel 2+ hours early for 100% refund or under 2 hours for 50% rounded down.',cta:'Open My Sessions →',route:'sessions'},
  {num:'04',title:'Teach',desc:'Publish your own 1–5 credit skill offers in Mentor Desk and mark sessions Completed after they start.',cta:'Open Mentor Desk →',route:'mentor'},
  {num:'05',title:'Earn',desc:'Every wallet starts at 10 credits and reconciles transparently: 10 + sum of Bookings, Refunds, and Earnings.',cta:'Inspect Wallet →',route:'wallet'},
  {num:'06',title:'Repeat',desc:'Leave one 1–5 star rating after completion to lift top mentors and spend earned credits on your next skill.',cta:'Explore Next Skill →',route:'market'}
 ]
 const chaptersMeta=[['0','Hero'],['1','Universe'],['2','Skills'],['3','Flashcards'],['4','Credits'],['5','Tools'],['6','FAQ'],['7','Enter']]
 main.innerHTML=`
  <div class="scrollProgress" aria-hidden="true"><i id="scrollProgressBar"></i></div>
  <nav class="chapterNav" aria-label="Home sections">
   ${chaptersMeta.map(([ci,label],i)=>`<button type="button" class="${i===0?'active':''}" data-jump-chapter="${ci}" aria-label="Jump to ${label}" title="${label}"><span>${label}</span><i></i></button>`).join('')}
  </nav>

  <section class="opening" data-chapter="0">
   <div class="view"></div><canvas class="castleFx" aria-hidden="true"></canvas><div class="showcase" hidden>${model('infinity')}</div>
   <div class="skytext">
    <div class="pre">✦　 A new era of learning　 ✦</div>
    <h1>SkillSwap</h1>
    <strong>The world is your classroom.</strong>
    <span>Knowledge is your currency.</span>
    <div class="cta">${navTo('Enter the Universe','dashboard','launch')}${navTo('Explore Skills →','market','frame')}</div>
    ${signedInBanner}
   </div>
   <div class="base">ROLL NO. 2601010037 ${action('Scroll to discover ↓','discover','')} ${action('3D view ↗','toggle3d','frame')}</div>
  </section>

  <section class="chapter rings" data-chapter="1">
   <div>
    <small>01 / The Knowledge Universe</small>
    <h2>Everything begins with curiosity.</h2>
    <p>Exchange skills with peers using honest time credits, guided by AI tutoring and hands-on practice tools.</p>
   </div>
   <div class="orbitZone">
    ${model('rings')}
    <svg class="orbitLines" aria-hidden="true"></svg>
    <div class="chips">${subjects.map((l,i)=>action(l,'subject-'+i,'orbitNode')).join('')}</div>
   </div>
  </section>

  <section class="chapter featured" data-chapter="2">
   <div>
    <small>02 / Featured Skills</small>
    <h2>Discover your next superpower.</h2>
    ${rail(posters)}
   </div>
  </section>

  <section class="chapter meadow" data-chapter="3">
   <div class="meadowInner">
    <small class="meadowEyebrow">03 / Active Recall · Interactive Flashcards</small>
    <h2>Flip, recall, master.</h2>
    <p class="meadowLead">Tap the card below to test your recall right here — then unlock full SM-2 spaced-repetition decks inside SkillLab.</p>
    <div class="meadowStage">
     <button type="button" id="meadowCard" class="meadowCard ${meadowFlipped?'isFlipped':''}" data-do="extra" data-id="meadowFlip" aria-pressed="${meadowFlipped}" aria-label="Flip interactive flashcard">
      <span class="meadowFace meadowFront">
       <em id="meadowTag">${esc(mc.tag)}</em>
       <strong id="meadowFrontText">${esc(mc.q)}</strong>
       <small>Tap card to reveal answer ↻</small>
      </span>
      <span class="meadowFace meadowBack">
       <em>Answer</em>
       <strong id="meadowBackText">${esc(mc.a)}</strong>
       <small>Tap card to flip back ↻</small>
      </span>
     </button>
     <div class="meadowControls">
      ${action('← Prev','meadowPrev','frame')}
      <span id="meadowCount" class="meadowCount">${meadowIdx+1} / ${meadowCards.length}</span>
      ${action('Flip card ↻','meadowFlip','frame')}
      ${action('Next →','meadowNext','frame')}
     </div>
    </div>
    <div class="meadowCta">${action('Open SkillLab Decks →','tab-Decks','launch')}${action('Try SkillLab Quiz','tab-Quiz','frame')}</div>
   </div>
  </section>

  <section class="chapter split token" data-chapter="4">
   <div>
    <small>04 / Learning journey &amp; time credits</small>
    <h2>Teach what you know. Learn what you love.</h2>
    <div class="journeyRail">
     ${rail(journeySteps.map(st=>`<article class="journeyStep"><div class="journeyHead"><span class="journeyNum">STEP ${st.num} / 06</span><strong>${st.title}</strong></div><p>${st.desc}</p>${navTo(st.cta,st.route,'ghost journeyCta')}</article>`))}
    </div>
    <div class="creditExample">
     <strong>Worked time-credit example</strong>
     <p>Start with 10 credits. Book a 3-credit session → balance becomes 7. Cancel 2+ hours early → full 3-credit refund. Cancel under 2 hours → 1 credit back (50% rounded down). Mentors earn only after marking Completed.</p>
    </div>
    <div class="row">${navTo('Open wallet','wallet','primary')}${action('See my matches','match')}</div>
   </div>
   ${model('token')}
  </section>

  <section class="chapter toolsChapter" data-chapter="5">
   <div>
    <small>05 / Learning Tools &amp; Mentors</small>
    <h2>Turn knowledge into action.</h2>
    <div class="toolTrio">
     <article class="panel toolCard">
      <div class="toolPreview previewNexus" aria-hidden="true">
       <div class="tpHead"><span class="tpDot"></span><b>NEXUS AI · Live</b><em>EN / हिन्दी</em></div>
       <div class="tpChat">
        <span class="tpBubble q">Cancel 3 cr under 2h?</span>
        <span class="tpBubble a">1 credit refunded (50% floor) + slot reopens.</span>
       </div>
       <div class="tpWave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><span>Voice Mic ready</span></div>
      </div>
      <div class="toolBody">
       <div class="eyebrow">NEXUS AI</div>
       <h3>Guided study tutor</h3>
       <p>Step-by-step answers in English or Hindi, plus real Voice Mic transcription before sending.</p>
      </div>
      <div class="toolActions">${navTo('Ask NEXUS AI','tutor','primary')}</div>
     </article>
     <article class="panel toolCard">
      <div class="toolPreview previewStream" aria-hidden="true">
       <div class="tpHead"><span class="tpDot cyan"></span><b>SkillStream · HD</b><em>${totalLessonsCount} lessons</em></div>
       <div class="tpPlayer">
        <span class="tpPlay">▶</span>
        <div class="tpMeta"><b>Python &amp; Any YouTube Link</b><small>${trackedLessonsCount?trackedLessonsCount+' tracked · Auto-resume':'Timestamped notes · Auto-resume'}</small></div>
       </div>
       <div class="tpBar"><i></i></div>
      </div>
      <div class="toolBody">
       <div class="eyebrow">SKILLSTREAM</div>
       <h3>Curated video lessons</h3>
       <p>${catalogCount} verified lessons across all 6 skill categories, plus any YouTube link with saved notes and real playback tracking.</p>
      </div>
      <div class="toolActions">${navTo('Open SkillStream','stream','primary')}</div>
     </article>
     <article class="panel toolCard">
      <div class="toolPreview previewLab" aria-hidden="true">
       <div class="tpHead"><span class="tpDot lime"></span><b>SkillLab Studio</b><em>5 tools</em></div>
       <div class="tpTiles">
        <div class="tpTile"><b>SM-2 Decks</b><small>${esc(dueCardsLabel)}</small></div>
        <div class="tpTile"><b>JS Sandbox</b><small>floor(3/2) → 1</small></div>
        <div class="tpTile"><b>Whiteboard</b><small>Undo · PNG</small></div>
       </div>
      </div>
      <div class="toolBody">
       <div class="eyebrow">SKILLLAB</div>
       <h3>Interactive study studio</h3>
       <p>SM-2 flashcard decks, quizzes, autosaved + explicit-save Notebook, JS Playground, and Whiteboard.</p>
      </div>
      <div class="toolActions">${navTo('Open SkillLab','lab','primary')}${action('Whiteboard','board','ghost')}</div>
     </article>
    </div>
    <h3 class="minor">Community mentors</h3>
    ${rail(mentorCards)}
    <div class="row">${navTo('Mentor Desk','mentor','primary')}${btn('Offer a skill','create','','ghost')}${btn('Top mentors','leaders','','ghost')}</div>
   </div>
  </section>

  <section class="chapter faqChapter" data-chapter="6">
   <div>
    <small>FAQ</small>
    <h2>Curiosity deserves answers.</h2>
    ${faq.map(([q,a],i)=>`<details><summary>0${i+1}　${q}</summary><p>${a}</p></details>`).join('')}
   </div>
  </section>

  <section class="chapter split portal" data-chapter="7">
   <div>
    <small>Learn. Teach. Exchange. Evolve.</small>
    <h2>Your next chapter starts here.</h2>
    ${navTo('Enter SkillSwap','market','launch')}
   </div>
   ${model('portal')}
  </section>`
}

addEventListener('scroll',()=>{
 if(page==='home'){
  const bar=$('#scrollProgressBar')
  if(bar){
   const docH=Math.max(1,document.documentElement.scrollHeight-innerHeight)
   bar.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/docH)).toFixed(4)+')'
  }
  if(!chapterSpyRaf){
   chapterSpyRaf=requestAnimationFrame(()=>{chapterSpyRaf=0;syncActiveChapter()})
  }
 }
 if(!reduced.matches&&localStorage.motion!=='off'&&$('.view')&&scrollY>40&&scrollY<innerHeight*1.3)$('.view').style.transform='scale('+(1+scrollY/innerHeight*.13)+') translateY('+scrollY*.16+'px)'
},{passive:true})

// Study state & Activity feed (persisted locally or per signed-in member on SQLite)
let tabName='Decks',study,deckIndex=0,cardIndex=0,activityFilter='All',streamCategory='All'
const defaultDecks=()=>[
 ['SkillSwap Rules & Credits',
  ['How many starting time credits does every new member receive?','10 starting credits'],
  ['What is the valid credit cost range for a SkillSwap session?','1 to 5 whole credits'],
  ['How must every member wallet balance reconcile?','10 starting credits + sum of all ledger entries'],
  ['When do credits move into the mentor wallet?','Only when the mentor marks the session Completed after its start time']],
 ['Booking & 2-Hour Refund Policy',
  ['What is the maximum number of active bookings per learner?','3 active bookings at any time'],
  ['What refund do you receive when cancelling 2+ hours before start?','100% full refund and the slot reopens'],
  ['What refund do you receive when cancelling less than 2 hours before start?','50% refund rounded down (Math.floor(cost / 2))'],
  ['Name the 5 SkillSwap booking blocks.','Insufficient credits, taken/past slot, 3 active bookings, time overlap, self-booking']],
 ['Mentor Desk & Peer Coding',
  ['How many ratings can a learner submit per completed session?','One rating from 1 to 5 stars'],
  ['Which Python keyword defines a reusable function?','def'],
  ['Which Python data structure stores key-value pairs?','dict'],
  ['What is Figma Auto Layout used for?','Building responsive frames with automatic spacing and alignment']]
].map(([title,...pairs])=>({title,cards:pairs.map(([q,a])=>({q,a}))}))

const defaultNotebookTemplate=`SkillSwap Peer Session Study Notes
------------------------------------
Skill / Topic: 
Mentor / Partner: 
Key Concepts Learned:
- 
- 
Practice Action Items (Before Next Session):
1. 
2. 
Questions for NEXUS AI or Mentor:
- `

const playgroundPresets={
 refund:{
  label:'2-Hour Refund Simulator',
  code:`// SkillSwap 2-Hour Cancellation Refund Policy
function calculateRefund(cost, hoursBeforeStart) {
  return hoursBeforeStart >= 2 ? cost : Math.floor(cost / 2);
}

for (const cost of [1, 2, 3, 4, 5]) {
  const early = calculateRefund(cost, 5);
  const late = calculateRefund(cost, 1);
  console.log(\`Cost \${cost} cr -> 5h early: \${early} cr (100%) | 1h late: \${late} cr (50% floor)\`);
}`
 },
 ledger:{
  label:'Ledger Reconciliation',
  code:`// SkillSwap Credit Wallet Reconciliation Check
const startingCredits = 10;
const ledger = [
  { id: 'SS-1001', type: 'Booking', amount: -3 },
  { id: 'SS-1001', type: 'Refund',  amount: +1 }, // cancelled < 2h before start
  { id: 'SS-1002', type: 'Earning', amount: +4 }  // completed teaching session
];

const balance = ledger.reduce((sum, entry) => sum + entry.amount, startingCredits);
console.log('Ledger entries:', ledger.length);
console.log('Reconciled balance:', balance, 'credits');
console.log('Invariant holds:', balance === 10 + ledger.reduce((a, e) => a + e.amount, 0));`
 },
 overlap:{
  label:'Slot Overlap Checker',
  code:`// SkillSwap Time-Slot Overlap Rule (adjacent slots allowed, partial overlap blocked)
function overlaps(startA, durAMin, startB, durBMin) {
  const endA = startA + durAMin * 60000;
  const endB = startB + durBMin * 60000;
  return startA < endB && startB < endA;
}

const t0 = Date.UTC(2026, 11, 15, 14, 0); // 14:00
console.log('14:00 (60m) vs 14:30 (30m) overlap?', overlaps(t0, 60, t0 + 30*60000, 30));
console.log('14:00 (60m) vs 15:00 (30m) overlap?', overlaps(t0, 60, t0 + 60*60000, 30));`
 }
}

const problemQuizBank=[
 {q:'How many time credits does every new member receive on SkillSwap?',options:['5 credits','10 credits','15 credits','20 credits'],answer:1,explain:'Every new member starts with exactly 10 time credits so they can begin learning immediately.'},
 {q:'What is the maximum number of active (Booked) sessions a learner can hold at the same time?',options:['2 active bookings','3 active bookings','5 active bookings','Unlimited bookings'],answer:1,explain:'Learners are capped at 3 active bookings at any time to keep slots fair across the community.'},
 {q:'You book a 3-credit session and cancel it 5 hours before start time. How many credits are refunded?',options:['0 credits','1 credit','2 credits','3 credits (full refund)'],answer:3,explain:'Cancelling at least 2 hours before start returns 100% of the credits and reopens the slot.'},
 {q:'You book a 3-credit session and cancel it 1 hour before start time. How many credits are refunded?',options:['3 credits','2 credits','1 credit (50% rounded down)','0 credits'],answer:2,explain:'Late cancellations (< 2 hours before start) refund Math.floor(cost / 2) — for 3 credits, floor(1.5) = 1 credit.'},
 {q:'When do time credits move into a mentor’s wallet?',options:['Immediately when the learner books','2 hours before the session starts','Only after the mentor marks the session Completed after its start time','Only after the learner submits a 5-star review'],answer:2,explain:'Booking deducts credits from the learner immediately, while the mentor earns them only upon marking the session Completed after start.'},
 {q:'Which of the following is one of SkillSwap’s 5 enforced booking blocks?',options:['Booking a 30-minute session','Booking your own skill offer','Booking a Beginner-level skill','Booking a session 6 days in advance'],answer:1,explain:'The 5 blocks are: insufficient credits, taken/past slot, 3 active bookings, overlapping time, and booking your own offer.'},
 {q:'What is the allowed credit cost range for any SkillSwap skill offer?',options:['0 to 10 credits','1 to 5 whole credits','2 to 8 credits','Any decimal number'],answer:1,explain:'Every session must cost between 1 and 5 whole credits and last either 30 or 60 minutes.'},
 {q:'What happens to a time slot immediately after a learner cancels a future booking?',options:['It stays locked forever','It becomes available again for other learners','Only the mentor can re-book it','It is deleted from the offer'],answer:1,explain:'Cancelling frees the slot immediately so another peer can book it if it is still in the future.'},
 {q:'How many ratings can a learner leave for a Completed session?',options:['Unlimited updates','Up to 3 ratings','One rating from 1 to 5 stars','Mentors rate themselves'],answer:2,explain:'Each completed session allows a single learner rating from 1 to 5 stars, which updates the offer’s average rating.'},
 {q:'Which formula must EVERY member’s credit wallet always satisfy?',options:['Balance = 10 + bookings count','Balance = 10 + sum of all ledger entries','Balance = completed sessions × 2','Balance = 10 − cancellations'],answer:1,explain:'Credit integrity requires that every member balance always reconciles to 10 starting credits plus the sum of every Booking, Refund, and Earning entry.'}
]

function studyKey(){return 'universe.study.'+u}
function loadStudy(){
 study=(s?.live?privateStudy:JSON.parse(localStorage.getItem(studyKey())||'null'))||{
  notes:'',
  notesSavedAt:0,
  code:playgroundPresets.refund.code,
  videos:{},
  videoTitles:{},
  history:[],
  dismissedIds:[],
  quiz:{right:0,total:0,index:0},
  decks:defaultDecks()
 }
 if(!Array.isArray(study.decks))study.decks=defaultDecks()
 if(!study.videos||typeof study.videos!=='object')study.videos={}
 if(!study.videoTitles||typeof study.videoTitles!=='object')study.videoTitles={}
 if(!Array.isArray(study.history))study.history=[]
 if(!Array.isArray(study.dismissedIds))study.dismissedIds=[]
 if(!study.quiz||typeof study.quiz!=='object')study.quiz={right:0,total:0,index:0}
 if(typeof study.quiz.index!=='number')study.quiz.index=study.quiz.total%problemQuizBank.length
 if(typeof study.notesSavedAt!=='number')study.notesSavedAt=0
}
function saveStudy(){
 if(s?.live)return queueStudy()
 try{localStorage.setItem(studyKey(),JSON.stringify(study))}catch{message('Browser storage is full. Changes could not be saved.',true)}
}
function logActivity(type,title,detail='',skill='',route=''){
 try{
  if(!s)return
  loadStudy()
  study.history=WorkspaceLogic.coalesceHistoryEvent(study.history,{
   type,title,detail,skill,route,at:Date.now()
  })
  saveStudy()
 }catch{}
}

// Private Activity route (#activity) with category filters, View links, dismiss + Undo, and Clear history + Undo
function activityPage(){
 loadStudy()
 const allItems=WorkspaceLogic.buildActivityFeed({
  state:s,
  userIndex:u,
  studyHistory:study.history,
  dismissedIds:study.dismissedIds,
  filter:'All',
  offerLookup:id=>offer(s,id)
 })
 const categories=['All','Booking','Wallet','Mentor Desk','Reviews','SkillStream','SkillLab','NEXUS AI','Account']
 const visible=activityFilter==='All'?allItems:allItems.filter(it=>it.category===activityFilter)
 main.innerHTML=`<div class="sectionhead"><div><div class="eyebrow">PRIVATE TIMELINE · ${esc(people[u])}</div><h1>Activity</h1></div>
  <div class="row">${allItems.length?action(icon('Trash',15)+' Clear history','confirmClearHistory','ghost dangerBtn'):''}</div></div>
  <p>Your bookings, wallet movements, reviews, and study milestones in one private feed. Dismissing items hides them from this feed without altering your Credit Wallet ledger or sessions.</p>
  <div class="activityFilters" role="tablist" aria-label="Filter activity by category">
   ${categories.map(cat=>`<button type="button" role="tab" aria-selected="${activityFilter===cat}" class="${activityFilter===cat?'primary':'ghost'}" data-act-filter="${esc(cat)}">${esc(cat)}</button>`).join('')}
  </div>
  ${visible.length?`<div class="activityList">${visible.map(it=>`<article class="activityItem" data-activity-id="${esc(it.id)}">
   <span class="historyTag">${esc(it.category)}</span>
   <div class="historyBody">
    <strong>${esc(it.title)}</strong>
    ${it.detail?`<p>${esc(it.detail)}</p>`:''}
    <small>${it.at?dt(it.at):''}</small>
   </div>
   <div class="activityActions">
    ${it.route?navTo('View →',it.route,'ghost'):''}
    <button type="button" class="ghost historyDel" data-do="extra" data-id="dismissAct-${esc(it.id)}" aria-label="Remove ${esc(it.title)} from activity feed" title="Dismiss item">${icon('X',15)}</button>
   </div>
  </article>`).join('')}</div>`
  :empty(allItems.length?'No activity in this category yet. Choose All to see your full timeline.':'No activity yet. Book a skill, watch a lesson, or save notes in SkillLab to see your timeline.'+navTo('Explore skills','market','primary'))}`
}

function lab(){
 loadStudy()
 const tabs=['Decks','Quiz','Notebook','Playground','Whiteboard']
 main.innerHTML='<div class="vista"><h1>SkillLab</h1>'+esc(people[u])+' · Interactive Peer-Learning Studio</div><div class="chips">'+tabs.map(t=>action(t,'tab-'+t,t===tabName?'primary':'ghost')).join('')+'</div><section id="studio"></section>'
 const area=$('#studio')
 if(tabName==='Decks'){
  const cards=study.decks.flatMap(d=>d.cards)
  area.innerHTML=`<p>${cards.length} cards · ${cards.filter(c=>!c.due||c.due<=Date.now()).length} due · ${cards.reduce((n,c)=>n+(c.reviews||0),0)} reviews</p>${action('+ Create deck','newdeck','primary')}<div class="decks">${study.decks.map((d,i)=>{
   const n=d.cards.filter(c=>c.due>Date.now()).length,pct=Math.round(n*100/(d.cards.length||1))
   return `<article class="deck"><div style="--pct:${pct}%" class="meter"><b>${pct}%</b></div><h2 class="minor">${esc(d.title)}</h2><p>${d.cards.length} cards · ${d.cards.length-n} due</p>${action('Study','study-'+i,'primary')}${action('Manage','manage-'+i)}</article>`
  }).join('')}</div>`
 }else if(tabName==='Quiz'){
  study.quiz??={right:0,total:0,index:0}
  const idx=(study.quiz.index||0)%problemQuizBank.length
  const item=problemQuizBank[idx]
  const letters=['A','B','C','D']
  const pct=study.quiz.total?Math.round((study.quiz.right/study.quiz.total)*100):0
  area.innerHTML=`<div class="quizCard">
   <div class="quizHead"><span class="eyebrow">SKILLSWAP KNOWLEDGE CHECK · QUESTION ${idx+1} OF ${problemQuizBank.length}</span><strong id="score">Score · ${study.quiz.right} / ${study.quiz.total} (${pct}%)</strong></div>
   <div class="quizProgress"><i style="width:${((idx+1)/problemQuizBank.length)*100}%"></i></div>
   <h2>${esc(item.q)}</h2>
   <div class="quizOptions" role="group" aria-label="Multiple choice options">
    ${item.options.map((opt,i)=>`<button type="button" class="quizOpt" data-opt="${i}"><span class="optLetter">${letters[i]}</span><span>${esc(opt)}</span></button>`).join('')}
   </div>
   <div id="verdict" class="quizVerdict" role="status" hidden></div>
   <div class="quizActions"><button type="button" id="nextQuizBtn" class="primary">Next question →</button><button type="button" id="resetQuizBtn" class="ghost">Reset quiz</button></div>
  </div>`
  let answered=false
  area.querySelectorAll('.quizOpt').forEach(btnEl=>{
   btnEl.onclick=()=>{
    if(answered)return
    answered=true
    const chosen=Number(btnEl.dataset.opt)
    const correct=chosen===item.answer
    study.quiz.total++
    if(correct)study.quiz.right++
    saveStudy()
    logActivity('quiz',correct?'Quiz correct · Q'+(idx+1):'Quiz reviewed · Q'+(idx+1),'Score '+study.quiz.right+'/'+study.quiz.total,'SkillLab Quiz','lab')
    area.querySelectorAll('.quizOpt').forEach((b,bi)=>{
     b.disabled=true
     if(bi===item.answer)b.classList.add('isRight')
     else if(bi===chosen)b.classList.add('isWrong')
    })
    const newPct=Math.round((study.quiz.right/study.quiz.total)*100)
    $('#score').textContent=`Score · ${study.quiz.right} / ${study.quiz.total} (${newPct}%)`
    const vEl=$('#verdict')
    vEl.hidden=false
    vEl.className='quizVerdict '+(correct?'right':'wrong')
    vEl.innerHTML=`<strong>${correct?'Correct!':'Not quite — correct answer is '+letters[item.answer]+'.'}</strong><p>${esc(item.explain)}</p>`
   }
  })
  $('#nextQuizBtn').onclick=()=>{study.quiz.index=(idx+1)%problemQuizBank.length;saveStudy();lab();decorate()}
  $('#resetQuizBtn').onclick=()=>{study.quiz={right:0,total:0,index:0};saveStudy();lab();decorate();message('Quiz score reset.')}
 }else if(tabName==='Notebook'){
  const wordCount=t=>t.trim()?t.trim().split(/\s+/).length:0
  const savedStamp=study.notesSavedAt?'Last saved '+dt(study.notesSavedAt):'Not saved yet'
  area.innerHTML=`<div class="noteBar"><div class="noteSaveBar"><strong id="noteSaveState">${esc(savedStamp)}</strong><small id="noteCount">${wordCount(study.notes)} words · ${study.notes.length} chars</small></div>
   <div class="row"><button type="button" id="noteSaveBtn" class="primary" data-do="extra" data-id="saveNote">Save notes</button>${action('Insert template','noteTemplate','ghost')}${action('Export .txt','exportNote','ghost')}${action('Clear notes','confirmClearNote','ghost dangerBtn')}</div></div>
   <label class="srOnly" for="notes">Study notes</label><textarea id="notes" rows="13" placeholder="Capture mentoring notes, questions, booking takeaways, or formulas…">${esc(study.notes)}</textarea>`
  $('#notes').oninput=e=>{
   study.notes=e.target.value
   const c=$('#noteCount');if(c)c.textContent=`${wordCount(study.notes)} words · ${study.notes.length} chars`
   const st=$('#noteSaveState');if(st)st.textContent='Unsaved changes…'
   saveStudy()
  }
 }else if(tabName==='Playground'){
  area.innerHTML=`<div class="pgHeader"><div><strong>JavaScript Sandbox</strong><p>Test SkillSwap credit formulas, refund rules, overlap logic, or any JS snippet safely in an isolated worker.</p></div>
   <div class="pgPresets">${Object.entries(playgroundPresets).map(([k,p])=>`<button type="button" class="ghost" data-preset="${k}">${esc(p.label)}</button>`).join('')}</div></div>
   <label class="srOnly" for="code">JavaScript code</label><textarea id="code" rows="10" spellcheck="false">${esc(study.code??playgroundPresets.refund.code)}</textarea>
   <div class="row"><button type="button" id="execute" class="primary">Run code</button><button type="button" id="resetCode" class="ghost">Reset preset</button></div>
   <pre id="result" class="pgOutput" role="status">Click "Run code" to view output…</pre>`
  area.querySelectorAll('[data-preset]').forEach(b=>{
   b.onclick=()=>{
    const p=playgroundPresets[b.dataset.preset]
    if(!p)return
    $('#code').value=p.code;study.code=p.code;saveStudy()
    $('#result').textContent='Loaded preset: '+p.label+'. Click "Run code".'
   }
  })
  $('#resetCode').onclick=()=>{$('#code').value=playgroundPresets.refund.code;study.code=playgroundPresets.refund.code;saveStudy();$('#result').textContent='Reset to 2-Hour Refund Simulator.'}
  $('#execute').onclick=()=>{
   study.code=$('#code').value;saveStudy()
   logActivity('code','Ran Playground script','JavaScript sandbox','Playground','lab')
   const output=$('#result');output.textContent='Running…'
   const frame=document.createElement('iframe');frame.sandbox='allow-scripts';frame.hidden=true
   frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:"><script>onmessage=e=>{let worker=new Worker(URL.createObjectURL(new Blob(["onmessage=e=>{const out=[];console.log=(...a)=>out.push(a.join(' '));try{eval(e.data);postMessage(out.join(String.fromCharCode(10))||'Done')}catch(err){postMessage(String(err))}}"],{type:"text/javascript"})));worker.onmessage=r=>{parent.postMessage(String(r.data).slice(0,4000),'*');worker.terminate()};worker.postMessage(e.data);setTimeout(()=>worker.terminate(),1200)}</script>`
   function done(value){output.textContent=value;frame.remove();removeEventListener('message',listen);clearTimeout(timer)}
   function listen(e){if(e.source===frame.contentWindow)done(String(e.data).slice(0,4000))}
   addEventListener('message',listen);const timer=setTimeout(()=>done('Execution time exceeded.'),1800)
   frame.onload=()=>frame.contentWindow.postMessage(study.code,'*');area.append(frame)
  }
 }else{
  const swatches=['#393695','#0ea5e9','#10b981','#f59e0b','#ef4444','#111827']
  area.innerHTML=`<div class="wbGuide"><strong>How to use Whiteboard</strong><p>Sketch credit-ledger flows, data-structure trees, Figma wireframes, math graphs, or guitar chord diagrams during peer sessions. Pick a tool, draw freely, Undo/Redo, or Export PNG.</p></div>
   <div class="wbToolbar">
    <div class="wbGroup" role="group" aria-label="Drawing tools">${[['pen','Pen'],['highlight','Highlight'],['line','Line'],['box','Box'],['circle','Circle'],['text','Text'],['eraser','Eraser']].map(([id,l],i)=>`<button type="button" class="${i?'ghost':'primary'}" data-wb-tool="${id}">${l}</button>`).join('')}</div>
    <div class="wbGroup wbColors" role="group" aria-label="Ink colors">${swatches.map((hex,i)=>`<button type="button" class="wbSwatch" data-wb-color="${hex}" style="background:${hex}" aria-label="Color ${hex}" aria-pressed="${i===0}"></button>`).join('')}</div>
    <label class="wbSize">Size <input type="range" id="wbSize" min="2" max="24" value="4"></label>
    <div class="wbGroup"><button type="button" id="wbGrid" class="ghost" aria-pressed="false">Grid</button><button type="button" id="wbUndo" class="ghost" disabled>Undo</button><button type="button" id="wbRedo" class="ghost" disabled>Redo</button><button type="button" id="wbExport" class="ghost">Export PNG</button><button type="button" id="erase" class="ghost dangerBtn">Clear</button></div>
   </div>
   <div class="wbTextBar" id="wbTextBar" hidden><input id="wbTextInput" maxlength="80" placeholder="Type label text, then click anywhere on the canvas to place it…"></div>
   <div class="wbStage" id="wbStage"><canvas width="1000" height="480" id="board" aria-label="Interactive drawing whiteboard"></canvas></div>`
  const board=$('#board'), ctx=board.getContext('2d',{willReadFrequently:true})
  let tool='pen', color=swatches[0], width=4, drawing=false, startPt=null, snapshot=null
  const undoStack=[], redoStack=[]
  const updateHistoryBtns=()=>{$('#wbUndo').disabled=undoStack.length<=1;$('#wbRedo').disabled=!redoStack.length}
  const pushSnap=()=>{
   undoStack.push(ctx.getImageData(0,0,1000,480))
   if(undoStack.length>25)undoStack.shift()
   redoStack.length=0
   updateHistoryBtns()
  }
  const persistBoard=()=>{study.drawing=board.toDataURL('image/png');saveStudy()}
  const resetWhite=()=>{ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1000,480)}
  resetWhite()
  if(study.drawing){
   const pic=new Image()
   pic.onload=()=>{resetWhite();ctx.drawImage(pic,0,0,1000,480);pushSnap()}
   pic.src=study.drawing
  }else pushSnap()
  const point=e=>[e.offsetX*1000/board.clientWidth,e.offsetY*480/board.clientHeight]
  const applyStroke=()=>{
   ctx.lineCap='round';ctx.lineJoin='round'
   if(tool==='eraser'){ctx.globalAlpha=1;ctx.strokeStyle='#ffffff';ctx.lineWidth=width*3}
   else if(tool==='highlight'){ctx.globalAlpha=0.28;ctx.strokeStyle=color;ctx.lineWidth=Math.max(14,width*3)}
   else{ctx.globalAlpha=1;ctx.strokeStyle=color;ctx.lineWidth=width}
  }
  area.querySelectorAll('[data-wb-tool]').forEach(b=>{
   b.onclick=()=>{
    tool=b.dataset.wbTool
    area.querySelectorAll('[data-wb-tool]').forEach(x=>x.className=x===b?'primary':'ghost')
    $('#wbTextBar').hidden=tool!=='text'
    if(tool==='text')$('#wbTextInput').focus()
   }
  })
  area.querySelectorAll('[data-wb-color]').forEach(b=>{
   b.onclick=()=>{color=b.dataset.wbColor;area.querySelectorAll('[data-wb-color]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}
  })
  $('#wbSize').oninput=e=>{width=Number(e.target.value)||4}
  $('#wbGrid').onclick=e=>{const on=$('#wbStage').classList.toggle('showGrid');e.currentTarget.setAttribute('aria-pressed',String(on))}
  $('#wbUndo').onclick=()=>{if(undoStack.length<=1)return;redoStack.push(undoStack.pop());ctx.putImageData(undoStack[undoStack.length-1],0,0);updateHistoryBtns();persistBoard()}
  $('#wbRedo').onclick=()=>{if(!redoStack.length)return;const next=redoStack.pop();undoStack.push(next);ctx.putImageData(next,0,0);updateHistoryBtns();persistBoard()}
  $('#wbExport').onclick=()=>{const link=document.createElement('a');link.href=board.toDataURL('image/png');link.download='SkillSwap-Whiteboard.png';link.click();logActivity('whiteboard','Exported Whiteboard PNG','PNG snapshot','Whiteboard','lab')}
  board.onpointerdown=e=>{
   const pt=point(e)
   if(tool==='text'){
    const label=$('#wbTextInput').value.trim()||'SkillSwap Note'
    ctx.save();ctx.globalAlpha=1;ctx.fillStyle=color;ctx.font=`700 ${Math.max(18,width*4)}px DM, sans-serif`
    ctx.fillText(label,pt[0],pt[1]);ctx.restore()
    pushSnap();persistBoard();return
   }
   board.setPointerCapture(e.pointerId)
   drawing=true;startPt=pt
   snapshot=ctx.getImageData(0,0,1000,480)
   if(['pen','highlight','eraser'].includes(tool)){applyStroke();ctx.beginPath();ctx.moveTo(pt[0],pt[1])}
  }
  board.onpointermove=e=>{
   if(!drawing||!board.hasPointerCapture(e.pointerId))return
   const pt=point(e)
   if(['pen','highlight','eraser'].includes(tool)){ctx.lineTo(pt[0],pt[1]);ctx.stroke()}
   else{
    ctx.putImageData(snapshot,0,0)
    applyStroke();ctx.beginPath()
    if(tool==='line'){ctx.moveTo(startPt[0],startPt[1]);ctx.lineTo(pt[0],pt[1]);ctx.stroke()}
    else if(tool==='box'){ctx.strokeRect(startPt[0],startPt[1],pt[0]-startPt[0],pt[1]-startPt[1])}
    else if(tool==='circle'){
     const rx=Math.abs(pt[0]-startPt[0])/2, ry=Math.abs(pt[1]-startPt[1])/2
     const cx=(startPt[0]+pt[0])/2, cy=(startPt[1]+pt[1])/2
     ctx.ellipse(cx,cy,Math.max(1,rx),Math.max(1,ry),0,0,Math.PI*2);ctx.stroke()
    }
   }
  }
  board.onpointerup=()=>{if(!drawing)return;drawing=false;ctx.globalAlpha=1;pushSnap();persistBoard()}
  $('#erase').onclick=()=>{resetWhite();pushSnap();persistBoard();message('Whiteboard cleared.')}
 }
}

function manageDeck(){
 const d=study.decks[deckIndex]
 modal(`<h2>${esc(d.title)}</h2><div class="row">${action('Rename','rename')}${action('Delete deck','deldeck','ghost dangerBtn')}</div><p>${d.cards.length} cards</p>${d.cards.map((c,i)=>`<div class="rank">${esc(c.q)} ${action('Edit','edit-'+i)}</div>`).join('')}${action('Add card','addcard','primary')}`)
}
function editor(type){
 const d=study.decks[deckIndex],card=type==='card',c=d?.cards[cardIndex]
 modal(`<h2>${card?'Flashcard':'Deck'}</h2><form id="editor"><label>${card?'Question':'Deck title'}<input required maxlength="120" value="${esc(card?c?.q||'':type==='rename'?d.title:'')}" id="front"></label>${card?`<label>Answer<textarea required maxlength="800" id="back">${esc(c?.a||'')}</textarea></label>`:''}<div class="modalActions"><button class="primary">Save</button>${card&&c?action('Delete card','delcard','ghost dangerBtn'):btn('Cancel','close','','ghost')}</div></form>`)
 $('#editor').onsubmit=e=>{
  e.preventDefault()
  const q=$('#front').value.trim(),a=$('#back')?.value.trim()
  if(!q||card&&!a)return message('Complete all fields.',true)
  if(card)d.cards[cardIndex]={q,a}
  else if(type==='rename')d.title=q
  else{deckIndex=study.decks.push({title:q,cards:[]})-1;logActivity('deck','Created flashcard deck',q,q,'lab')}
  saveStudy();go('lab');manageDeck()
 }
}
function review(){
 const d=study.decks[deckIndex];cardIndex=d.cards.findIndex(c=>!c.due||c.due<=Date.now())
 const c=d.cards[cardIndex]
 if(!c)return modal('<h2>No cards due</h2><p>New cards are ready immediately. Reviewed cards return on their next due date.</p>'+action('Manage cards','manage-'+deckIndex))
 modal(`<h2>${esc(c.q)}</h2>${action('Reveal answer','reveal','primary')}<div id="solution" hidden><p>${esc(c.a)}</p><div class="modalActions">${action('Again · 1 min','again')}${action('Got it · '+Math.min(60,(c.interval||.5)*2)+' days','got','primary')}</div></div>`)
}

// SkillStream — 17 verified catalog lessons in responsive grid + custom YouTube URL loader
function catalogLessons(){
 return typeof SkillCatalog!=='undefined'?SkillCatalog.entries:[]
}
function lessonMetaFor(id){
 const entry=typeof SkillCatalog!=='undefined'?SkillCatalog.findByVideoId(id):null
 if(entry)return entry
 return {
  videoId:id,
  title:study?.videoTitles?.[id]||('Custom YouTube Lesson · '+id),
  videoTitle:study?.videoTitles?.[id]||('Custom YouTube Lesson · '+id),
  category:'Custom',
  level:'Self-paced',
  creator:'YouTube',
  language:'Auto',
  durationLabel:'Custom'
 }
}
function lessonTitleFor(id){
 const m=lessonMetaFor(id)
 return m.title===m.videoTitle?m.title:(m.title+' · '+m.videoTitle)
}
async function resolveVideoTitle(id){
 if(catalogLessons().some(l=>l.videoId===id)||study.videoTitles?.[id])return
 try{
  const res=await fetch('/api/youtube/oembed?videoId='+encodeURIComponent(id))
  if(!res.ok)return
  const meta=await res.json()
  if(meta.title){
   loadStudy()
   study.videoTitles[id]=meta.title+(meta.author?' · '+meta.author:'')
   saveStudy()
   if(page==='stream'&&study.video===id){
    const h=$('#streamTitle')
    if(h)h.innerHTML=`<strong>${esc(meta.title)}</strong>${meta.author?' · '+esc(meta.author):''} (YouTube)`
    const libLabel=$('[data-title="'+id+'"]');if(libLabel)libLabel.textContent=meta.title
    const subLabel=$('[data-sub="'+id+'"]');if(subLabel&&meta.author)subLabel.textContent=meta.author
   }
  }
 }catch{}
}
function stream(){
 loadStudy()
 const list=catalogLessons()
 const validIds=new Set(list.map(l=>l.videoId))
 const id=(study.video&&/^[\w-]{11}$/.test(study.video))?study.video:(list[0]?.videoId||'rfscVS0vtbw')
 const v=study.videos[id]??={notes:'',progress:0,position:0,watchedSec:0,completed:false}
 const meta=lessonMetaFor(id)
 const customKeys=Object.keys(study.videos).filter(k=>!validIds.has(k)&&/^[\w-]{11}$/.test(k))
 const allCards=[
  ...list.map(e=>({...e})),
  ...customKeys.map(k=>lessonMetaFor(k))
 ]
 const streamCats=['All',...cats,...(customKeys.length?['Custom']:[])]
 const filteredCards=streamCategory==='All'?allCards:allCards.filter(c=>c.category===streamCategory)
 const embedUrl=`https://www.youtube.com/embed/${id}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1&origin=${encodeURIComponent(location.origin)}&start=${Math.floor(Number(v.position)||0)}`
 main.innerHTML=`<div class="sectionhead"><div><div class="eyebrow">SKILLSTREAM · ${esc(meta.category)} · ${esc(meta.level)}</div><h1>SkillStream</h1></div><small>${allCards.length} lessons available</small></div>
  <p id="streamTitle"><strong>${esc(meta.title)}</strong> — ${esc(meta.videoTitle)} · ${esc(meta.creator)} (${esc(meta.language)} · ${esc(meta.durationLabel)})</p>
  <div class="watch">
   <div>
    <iframe id="player" title="${esc(meta.videoTitle)}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen src="${embedUrl}"></iframe>
    <div class="transport">
     <div><button type="button" class="ghost" id="rewind" disabled aria-label="−10s · Back 10 seconds">−10s</button><output id="elapsed" aria-live="off">${stamp(v.position||0)} / --:--</output><button type="button" class="ghost" id="forward" disabled aria-label="+10s · Forward 10 seconds">+10s</button></div>
     <input id="progress" type="range" min="0" max="1" value="0" disabled aria-label="Seek through video">
     <div class="transportMeta"><small id="watched">${v.completed?'Completed (100%)':(v.progress||0)+'% watched · resume '+stamp(v.position||0)}</small><button type="button" class="ghost retryBtn" id="retryEmbed" hidden>Retry in-app player</button></div>
    </div>
    <a class="external" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Open on YouTube ↗</a>
   </div>
   <div>
    <div class="streamNoteHead"><label for="videoNotes">Lesson notes</label><small id="streamNoteStatus">${v.notes?'Saved in workspace':'Type notes below'}</small></div>
    <textarea id="videoNotes" rows="7" placeholder="Take timestamped notes while watching…">${esc(v.notes)}</textarea>
    <div class="row">${action('Save notes','saveStreamNotes','primary')}${action('Clear notes','clearStreamNotes','ghost dangerBtn')}${action('Ask NEXUS about my notes','asknotes','ghost')}${action('Make flashcard','clipcard')}${action(v.completed?'Completed ✓':'Mark complete','finishvideo',v.completed?'primary':'ghost')}</div>
   </div>
  </div>
  <div class="ytBar"><label>Paste any YouTube link (watch, youtu.be, shorts, live, embed, or 11-char ID)<input id="yt" type="text" placeholder="e.g. https://youtu.be/rfscVS0vtbw"></label>${action('Load in-app','loadvideo','primary')}</div>
  <div class="sectionhead"><h2>Lesson library <small>${filteredCards.length}</small></h2>
   <div class="activityFilters" role="tablist" aria-label="Filter lessons by category">${streamCats.map(c=>`<button type="button" role="tab" aria-selected="${streamCategory===c}" class="${streamCategory===c?'primary':'ghost'}" data-stream-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  </div>
  <div class="streamGrid">${filteredCards.map(c=>{
   const st=study.videos[c.videoId]||{progress:0,completed:false}
   const isCurrent=c.videoId===id
   return `<article class="streamCard ${isCurrent?'activeVideo':''}">
    <div class="streamCardTop"><span class="historyTag">${esc(c.category)}</span><small>${esc(c.durationLabel)} · ${esc(c.language)}</small></div>
    <h3 data-title="${esc(c.videoId)}">${esc(c.title)}</h3>
    <p class="streamSub" data-sub="${esc(c.videoId)}">${esc(c.videoTitle)}</p>
    <div class="streamFoot"><span>${esc(c.creator)}</span><strong data-pct="${esc(c.videoId)}">${st.completed?'Completed':(st.progress||0)+'%'}</strong></div>
    ${action(isCurrent?'Now watching':'Watch lesson','video-'+esc(c.videoId),isCurrent?'primary':'ghost')}
   </article>`
  }).join('')}</div>`
 const player=$('#player')
 $('#yt').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('[data-id=loadvideo]').click()}}
 $('[data-id="finishvideo"]').onclick=()=>{
  study.videos[id]=WorkspaceLogic.markVideoComplete(v,Number($('#progress')?.max)||0)
  saveStudy()
  logActivity('video','Completed video lesson',meta.title,meta.title,'stream')
  go('stream')
 }
 $('[data-id="clipcard"]').onclick=()=>{
  if(!v.notes.trim())return message('Add a lesson note first.',true)
  let i=study.decks.findIndex(d=>d.title==='Video notes')
  if(i<0)i=study.decks.push({title:'Video notes',cards:[]})-1
  deckIndex=i;cardIndex=study.decks[i].cards.length;tabName='Decks';editor('card');$('#back').value=v.notes.slice(0,800)
 }
 $('#videoNotes').oninput=e=>{
  v.notes=e.target.value
  const st=$('#streamNoteStatus');if(st)st.textContent='Unsaved changes…'
  saveStudy()
 }
 $('#retryEmbed').onclick=()=>{player.src=embedUrl+'&t='+Date.now();$('#retryEmbed').hidden=true;$('#watched').textContent=(v.progress||0)+'% watched'}
 bindTransport(player,v,id)
 resolveVideoTitle(id)
}

// Dual-Mode NEXUS AI Voice Mic: MediaRecorder + Gemini /api/transcribe (primary) with Web SpeechRecognition fallback
let micState='idle', micSessionText='', micCancelled=false, micBaseText=''
let mediaRec=null, mediaStream=null, mediaChunks=[], micElapsedTimer=null, micStartedAt=0

function setMicUI(state,hintText){
 micState=state
 micActive=state==='listening'||state==='requesting'
 const micBtn=$('#tutorMic'), cancelBtn=$('#tutorMicCancel'), retryBtn=$('#tutorMicRetry'), hint=$('#micHint')
 if(micBtn){
  micBtn.classList.toggle('primary',micActive)
  micBtn.classList.toggle('ghost',!micActive)
  micBtn.classList.toggle('isRecording',state==='listening')
  micBtn.setAttribute('aria-pressed',String(micActive))
  const span=micBtn.querySelector('span')
  if(span)span.textContent=state==='requesting'?'Starting…':state==='listening'?'Stop & Transcribe':state==='processing'?'Transcribing…':'Voice Mic'
 }
 if(cancelBtn)cancelBtn.hidden=!(state==='listening'||state==='requesting')
 if(retryBtn)retryBtn.hidden=!(state==='error')
 if(hint&&hintText)hint.textContent=hintText
}
function stopSpeechSynthesis(){
 if(window.speechSynthesis){
  window.speechSynthesis.cancel()
  const rb=$('#readAnswerBtn')
  if(rb)rb.textContent='Read answer'
 }
}
function releaseMicResources(){
 if(micElapsedTimer){clearInterval(micElapsedTimer);micElapsedTimer=null}
 if(mediaStream){mediaStream.getTracks().forEach(t=>{try{t.stop()}catch{}});mediaStream=null}
}
function stopTutorMicSession(cancel=false){
 if(cancel)micCancelled=true
 if(mediaRec&&mediaRec.state!=='inactive'){try{mediaRec.stop()}catch{}}
 if(speechRec){try{speechRec.abort?.();speechRec.stop?.()}catch{};speechRec=null}
 releaseMicResources()
 micActive=false
 if(cancel)micState='idle'
}
function blobToBase64(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onloadend=()=>{
   const str=String(reader.result||'')
   const comma=str.indexOf(',')
   resolve(comma>=0?str.slice(comma+1):str)
  }
  reader.onerror=()=>reject(new Error('Could not encode audio clip.'))
  reader.readAsDataURL(blob)
 })
}
function startBrowserSpeechFallback(input){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!SR){
  setMicUI('error','Microphone capture is unavailable in this browser. Type your question below instead.')
  return
 }
 try{
  speechRec=new SR()
  speechRec.lang=tutorLang==='hi'?'hi-IN':'en-IN'
  speechRec.interimResults=true
  speechRec.continuous=false
  speechRec.onstart=()=>setMicUI('listening','Listening ('+(tutorLang==='hi'?'Hindi':'English')+')… Speak clearly, then tap Stop.')
  speechRec.onresult=e=>{
   let text=''
   for(let i=0;i<e.results.length;i++)text+=e.results[i][0].transcript
   micSessionText=text.trim()
   const merged=WorkspaceLogic.mergeTranscript(micBaseText,micSessionText)
   if(input&&merged.ok)input.value=merged.text
  }
  speechRec.onerror=e=>{
   const code=e?.error||'unknown'
   const map={
    'not-allowed':'Microphone permission was denied. Allow mic access in browser settings or type below.',
    'no-speech':'No speech detected. Check your microphone and tap Retry mic.',
    'audio-capture':'No microphone found on this device. Type your question below.',
    'aborted':'Voice capture cancelled.'
   }
   if(micCancelled||code==='aborted'){setMicUI('idle','Voice capture cancelled.');return}
   setMicUI('error',map[code]||'Voice capture stopped ('+code+'). Tap Retry mic or type below.')
  }
  speechRec.onend=()=>{
   speechRec=null
   if(micCancelled){setMicUI('idle','Voice capture cancelled.');return}
   if(micState==='error')return
   const merged=WorkspaceLogic.mergeTranscript(micBaseText,micSessionText)
   if(!merged.ok){setMicUI('error','No speech detected. Tap Retry mic or type your question.');return}
   if(input)input.value=merged.text
   setMicUI('review','Voice captured. Review your question below and press Send.')
   input?.focus({preventScroll:true})
  }
  speechRec.start()
 }catch{
  setMicUI('error','Could not start microphone. Check browser permissions and tap Retry mic.')
 }
}
async function toggleTutorMic(){
 const input=$('#tutorQuestion')
 if(micActive){
  setMicUI('processing','Transcribing your voice with NEXUS AI…')
  if(mediaRec&&mediaRec.state!=='inactive'){try{mediaRec.stop()}catch{};return}
  if(speechRec){try{speechRec.stop()}catch{};return}
  return
 }
 stopSpeechSynthesis()
 micCancelled=false
 micSessionText=''
 micBaseText=input?.value||''
 setMicUI('requesting','Requesting microphone permission…')
 if(navigator.mediaDevices?.getUserMedia&&typeof MediaRecorder!=='undefined'){
  try{
   mediaStream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(micCancelled){releaseMicResources();setMicUI('idle','Voice capture cancelled.');return}
   const mimeCandidates=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg']
   const chosenMime=mimeCandidates.find(m=>typeof MediaRecorder.isTypeSupported==='function'&&MediaRecorder.isTypeSupported(m))||''
   mediaChunks=[]
   mediaRec=chosenMime?new MediaRecorder(mediaStream,{mimeType:chosenMime}):new MediaRecorder(mediaStream)
   mediaRec.ondataavailable=ev=>{if(ev.data&&ev.data.size>0)mediaChunks.push(ev.data)}
   mediaRec.onstop=async()=>{
    releaseMicResources()
    const blob=new Blob(mediaChunks,{type:mediaRec?.mimeType||'audio/webm'})
    mediaRec=null;mediaChunks=[]
    if(micCancelled){setMicUI('idle','Voice capture cancelled.');return}
    if(blob.size<400){setMicUI('error','Recording was too short. Tap Retry mic and speak clearly.');return}
    setMicUI('processing','Transcribing your speech with Gemini…')
    try{
     const base64=await blobToBase64(blob)
     const res=await fetch('/api/transcribe',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({audio:base64,mimeType:(blob.type||'audio/webm').split(';')[0],language:tutorLang}),
      signal:AbortSignal.timeout(24000)
     })
     const data=await res.json().catch(()=>({}))
     if(!res.ok)throw Error(data.error||'Could not transcribe voice right now.')
     const transcript=String(data.text||'').trim()
     const merged=WorkspaceLogic.mergeTranscript(micBaseText,transcript)
     if(!merged.ok){setMicUI('error','No speech detected. Check your microphone and tap Retry mic.');return}
     if(input)input.value=merged.text
     setMicUI('review','Voice transcribed! Review your question below and press Send.')
     input?.focus({preventScroll:true})
    }catch(err){
     setMicUI('error',err?.message||'Voice transcription failed. Tap Retry mic or type below.')
    }
   }
   mediaRec.start()
   micStartedAt=Date.now()
   const updateTimer=()=>{
    const secs=Math.floor((Date.now()-micStartedAt)/1000)
    const hint=$('#micHint')
    if(hint&&micState==='listening')hint.textContent=`Listening (${tutorLang==='hi'?'Hindi':'Auto/English'}) · 0:${String(secs).padStart(2,'0')} — Tap "Stop & Transcribe" when done.`
    if(secs>=45&&mediaRec&&mediaRec.state==='recording')mediaRec.stop()
   }
   setMicUI('listening','Listening… Speak clearly, then tap "Stop & Transcribe".')
   micElapsedTimer=setInterval(updateTimer,500)
   return
  }catch(err){
   releaseMicResources()
   if(err?.name==='NotAllowedError'||err?.name==='PermissionDeniedError'){
    setMicUI('error','Microphone permission was blocked. Allow mic access in your browser/preview settings and tap Retry mic.')
    return
   }
   if(err?.name==='NotFoundError'||err?.name==='DevicesNotFoundError'){
    setMicUI('error','No microphone detected on this device. Type your question below instead.')
    return
   }
   // Fall back to Web SpeechRecognition if MediaRecorder threw another error
   startBrowserSpeechFallback(input)
   return
  }
 }
 startBrowserSpeechFallback(input)
}

document.addEventListener('click',async e=>{
 const jumpChap=e.target.closest('[data-jump-chapter]')
 if(jumpChap){
  jumpToChapter(jumpChap.dataset.jumpChapter)
  return
 }
 const actTab=e.target.closest('[data-act-filter]')
 if(actTab){activityFilter=actTab.dataset.actFilter;activityPage();decorate();return}
 const streamTab=e.target.closest('[data-stream-cat]')
 if(streamTab){streamCategory=streamTab.dataset.streamCat;stream();decorate();return}
 const el=e.target.closest('[data-do="extra"]');if(!el)return
 const id=el.dataset.id,k=id.slice(id.indexOf('-')+1),d=study?.decks[deckIndex]
 if(id==='meadowFlip'){meadowFlipped=!meadowFlipped;renderMeadowCard();return}
 if(id==='meadowNext'){meadowIdx=(meadowIdx+1)%meadowCards.length;meadowFlipped=false;renderMeadowCard();return}
 if(id==='meadowPrev'){meadowIdx=(meadowIdx-1+meadowCards.length)%meadowCards.length;meadowFlipped=false;renderMeadowCard();return}
 if(id==='saveStreamNotes'){
  loadStudy()
  const vid=(study.video&&/^[\w-]{11}$/.test(study.video))?study.video:(catalogLessons()[0]?.videoId||'rfscVS0vtbw')
  study.videos[vid]??={notes:'',progress:0,position:0,watchedSec:0,completed:false}
  const ta=$('#videoNotes');if(ta)study.videos[vid].notes=ta.value
  const ok=await flushStudyNow()
  if(ok){
   const st=$('#streamNoteStatus');if(st)st.textContent='Saved '+dt(Date.now())
   logActivity('video','Saved lesson notes',lessonMetaFor(vid).title,lessonMetaFor(vid).title,'stream')
   message('Lesson notes saved.')
  }
  return
 }
 if(id==='clearStreamNotes'){
  loadStudy()
  const vid=(study.video&&/^[\w-]{11}$/.test(study.video))?study.video:(catalogLessons()[0]?.videoId||'rfscVS0vtbw')
  study.videos[vid]??={notes:'',progress:0,position:0,watchedSec:0,completed:false}
  const prevText=study.videos[vid].notes||''
  if(!prevText.trim()){message('Lesson notes are already empty.');return}
  study.videos[vid].notes=''
  const ta=$('#videoNotes');if(ta)ta.value=''
  const st=$('#streamNoteStatus');if(st)st.textContent='Cleared'
  await flushStudyNow()
  message('Lesson notes cleared.',false,async()=>{
   loadStudy()
   study.videos[vid]??={notes:'',progress:0,position:0,watchedSec:0,completed:false}
   study.videos[vid].notes=prevText
   await flushStudyNow()
   if(page==='stream'){
    const box=$('#videoNotes');if(box)box.value=prevText
    const stEl=$('#streamNoteStatus');if(stEl)stEl.textContent='Restored'
   }
   message('Lesson notes restored.')
  })
  return
 }
 if(id==='googleSignIn'){googleSignInFlow();return}
 if(id==='mic'){toggleTutorMic();return}
 if(id==='micCancel'){
  stopTutorMicSession(true)
  const input=$('#tutorQuestion');if(input)input.value=micBaseText
  setMicUI('idle','Voice capture cancelled.')
  return
 }
 if(id==='micRetry'){toggleTutorMic();return}
 if(id.startsWith('lang-')){tutorLang=k;if(page==='tutor'){tutor();decorate()};return}
 if(id==='dismissAct-'||id.startsWith('dismissAct-')){
  const targetId=id.slice('dismissAct-'.length)
  loadStudy()
  const prevDismissed=[...study.dismissedIds]
  if(!study.dismissedIds.includes(targetId))study.dismissedIds.push(targetId)
  await flushStudyNow()
  if(page==='activity'){activityPage();decorate()}
  message('Removed from activity feed.',false,async()=>{
   loadStudy()
   study.dismissedIds=prevDismissed
   await flushStudyNow()
   if(page==='activity'){activityPage();decorate()}
   message('Activity item restored.')
  })
  return
 }
 if(id==='confirmClearHistory'){
  loadStudy()
  const allItems=WorkspaceLogic.buildActivityFeed({state:s,userIndex:u,studyHistory:study.history,dismissedIds:study.dismissedIds,filter:'All',offerLookup:oid=>offer(s,oid)})
  modal(`<h2>Clear ${allItems.length} activity item${allItems.length===1?'':'s'}?</h2><p>This hides all ${allItems.length} items from your Activity feed. Your Credit Wallet ledger, bookings, and reviews stay intact.</p><div class="modalActions">${action('Clear activity feed','clearHistory','primary')}${btn('Cancel','close','','ghost')}</div>`)
  return
 }
 if(id==='clearHistory'){
  loadStudy()
  const prevHistory=structuredClone(study.history)
  const prevDismissed=[...study.dismissedIds]
  const allItems=WorkspaceLogic.buildActivityFeed({state:s,userIndex:u,studyHistory:study.history,dismissedIds:study.dismissedIds,filter:'All',offerLookup:oid=>offer(s,oid)})
  const dismissedSet=new Set(study.dismissedIds)
  for(const it of allItems)dismissedSet.add(it.id)
  study.dismissedIds=[...dismissedSet].slice(-500)
  study.history=[]
  await flushStudyNow()
  dlg.close()
  if(page==='activity'){activityPage();decorate()}
  message('Activity feed cleared.',false,async()=>{
   loadStudy()
   study.history=prevHistory
   study.dismissedIds=prevDismissed
   await flushStudyNow()
   if(page==='activity'){activityPage();decorate()}
   message('Activity feed restored.')
  })
  return
 }
 if(id==='saveNote'){
  loadStudy()
  const ta=$('#notes')
  if(ta)study.notes=ta.value
  study.notesSavedAt=Date.now()
  const ok=await flushStudyNow()
  if(ok){
   logActivity('notebook','Saved Notebook notes','Study notebook updated','Notebook','lab')
   const st=$('#noteSaveState');if(st)st.textContent='Saved '+dt(study.notesSavedAt)
   message('Notes saved.')
  }
  return
 }
 if(id==='noteTemplate'){
  loadStudy()
  study.notes=(study.notes?study.notes+'\n\n':'')+defaultNotebookTemplate
  study.notesSavedAt=Date.now()
  await flushStudyNow()
  lab();decorate()
  return
 }
 if(id==='confirmClearNote'){
  modal('<h2>Clear all notebook notes?</h2><p>This empties your study notebook. You can immediately restore it with Undo.</p><div class="modalActions">'+action('Clear notes','clearNote','primary')+btn('Cancel','close','','ghost')+'</div>')
  return
 }
 if(id==='clearNote'){
  loadStudy()
  const prevNotes=study.notes
  const prevSavedAt=study.notesSavedAt
  study.notes=''
  study.notesSavedAt=Date.now()
  if(typeof cancelPendingStudyTimer==='function')cancelPendingStudyTimer()
  await flushStudyNow()
  dlg.close()
  lab();decorate()
  message('Notebook cleared.',false,async()=>{
   loadStudy()
   study.notes=prevNotes
   study.notesSavedAt=prevSavedAt||Date.now()
   await flushStudyNow()
   if(page==='lab'&&tabName==='Notebook'){lab();decorate()}
   message('Notebook notes restored.')
  })
  return
 }
 if(id==='exportNote'){
  loadStudy()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([study.notes||''],{type:'text/plain'}))
  a.download='SkillSwap-Notes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  return
 }
 if(id==='toggle3d'){
  const on=$('.opening').classList.toggle('space')
  $('.showcase').hidden=!on;window.scrollTo({top:0,behavior:'instant'});document.dispatchEvent(new Event('scenechange'))
  el.textContent=on?'Valley view ↗':'3D view ↗'
  el.setAttribute('aria-pressed',String(on))
 }
 if(id==='menu')menu()
 if(id==='discover')$('.chapter').scrollIntoView({behavior:reduced.matches||localStorage.motion==='off'?'auto':'smooth'})
 if(id==='faq')$('.faqChapter')?.scrollIntoView({behavior:reduced.matches||localStorage.motion==='off'?'auto':'smooth'})
 if(id==='info')modal('<h2>SkillSwap</h2><p>A peer learning exchange for SDG 4. Members share time credits transparently. Roll no. 2601010037.</p>')
 if(id.startsWith('palette-')){applyTheme(k);dlg.close()}
 if(id==='motion'){
  $('.view')?.style.removeProperty('transform')
  localStorage.motion=localStorage.motion==='off'?'on':'off'
  applyTheme(localStorage.universeTheme)
  if(page==='home'){localStorage.motion==='off'?stopCastleFx():startCastleFx()}
  dlg.close()
 }
 if(id.startsWith('subject-')||id.startsWith('skill-')||id==='match'){
  if(id==='subject-1')return go('tutor')
  go('market')
  if(id==='match')mode='For you'
  else if(id.startsWith('skill'))filter.q=offer(s,+k).title
  else if([0,2,4].includes(+k))filter.category=['Coding','','Design','','Languages'][k]
  else filter.q=({3:'Calculus',5:'Physics',6:'Public Speaking'})[k]||''
  market();decorate();$('.sectionhead').scrollIntoView()
 }
 if(id==='schedule'||id.startsWith('date-')){dlg.close();go('sessions');calendar=true;day=id==='schedule'?dateKey(clock()):k;go('sessions',false)}
 if(id==='clearChat'){stopSpeechSynthesis();if(tutorBusy)return message('Wait for the reply first.');tutorHistory=[];go('tutor')}
 if(id==='saveChat'){
  const reply=tutorHistory.filter(m=>m.role==='assistant').at(-1)
  if(!reply)return message('Ask a question first.',true)
  loadStudy();study.notes+=(study.notes?'\n\n':'')+reply.text;study.notesSavedAt=Date.now();await flushStudyNow();tabName='Notebook';go('lab')
 }
 if(id==='voice'){
  if(!window.speechSynthesis)return message('Speech synthesis is unavailable in this browser.',true)
  if(window.speechSynthesis.speaking){stopSpeechSynthesis();return}
  const text=[...document.querySelectorAll('.tutorReply:not([hidden]) .tutorMsg')].at(-1)?.textContent||''
  if(!text.trim())return
  const utt=new SpeechSynthesisUtterance(text)
  utt.onend=utt.onerror=()=>{const rb=$('#readAnswerBtn');if(rb)rb.textContent='Read answer'}
  const rb=$('#readAnswerBtn');if(rb)rb.textContent='Stop reading'
  window.speechSynthesis.speak(utt)
  return
 }
 if(id==='board'||id.startsWith('tab-')){tabName=id==='board'?'Whiteboard':k;go('lab')}
 if(id==='newdeck'||id==='rename')editor(id)
 if(id.startsWith('manage-')){deckIndex=+k;manageDeck()}
 if(id.startsWith('study-')){deckIndex=+k;review()}
 if(id==='addcard'||id.startsWith('edit-')){cardIndex=id==='addcard'?d.cards.length:+k;editor('card')}
 if(id==='deldeck')modal('<h2>Delete this deck and its cards?</h2><div class="modalActions">'+action('Delete','confirmdeck','primary')+btn('Cancel','close','','ghost')+'</div>')
 if(id==='confirmdeck'){study.decks.splice(deckIndex,1);saveStudy();dlg.close();go('lab')}
 if(id==='delcard'){d.cards.splice(cardIndex,1);saveStudy();go('lab');manageDeck()}
 if(id==='reveal'){el.hidden=true;$('#solution').hidden=false}
 if(id==='got'||id==='again'){
  const c=d.cards[cardIndex];c.reviews=(c.reviews||0)+1;c.interval=id==='got'?Math.min(60,(c.interval||.5)*2):0;c.due=Date.now()+(c.interval*86400000||60000)
  saveStudy();logActivity('flashcard',(id==='got'?'Mastered flashcard':'Reviewed flashcard'),d.title,d.title,'lab')
  go('lab');review()
 }
 if(id==='loadvideo'||id.startsWith('video-')){
  const raw=id==='loadvideo'?$('#yt').value:''
  const video=id==='loadvideo'?videoId(raw):k
  if(!video)return message('Paste any YouTube link (watch, youtu.be, shorts, live, embed) or 11-character ID.',true)
  loadStudy()
  study.video=video;study.videos[video]??={notes:'',progress:0,position:0,watchedSec:0,completed:false}
  const t=videoTime(raw);if(id==='loadvideo'&&t)study.videos[video].position=t
  saveStudy()
  logActivity('video','Opened video lesson',lessonMetaFor(video).title,lessonMetaFor(video).title,'stream')
  go('stream')
  if(id==='loadvideo')message('Loaded YouTube video ('+video+').')
 }
 if(id==='asknotes'){const notes=$('#videoNotes').value;if(!notes.trim())return message('Add notes before asking.',true);go('tutor');$('#tutorQuestion').value='Help me understand this lesson: '+notes.slice(0,600);$('#tutorQuestion').focus()}
})

// Firebase Auth -> Server-Verified Google Sign-In (/members/google)
let fbRuntime=null
async function loadFirebaseRuntime(){
 if(fbRuntime)return fbRuntime
 const config=await fetch('/api/config').then(r=>r.json()).catch(()=>({}))
 if(!config.apiKey||!config.projectId)return null
 const [app,auth]=await Promise.all(['app','auth'].map(k=>import('https://www.gstatic.com/firebasejs/11.10.0/firebase-'+k+'.js')))
 const project=app.getApps()[0]||app.initializeApp(config)
 const authInstance=auth.getAuth(project)
 fbRuntime={app,auth,project,authInstance,config}
 return fbRuntime
}

async function googleSignInFlow(){
 const btnEl=$('#googleSignInBtn')
 if(btnEl)btnEl.disabled=true
 try{
  const rt=await loadFirebaseRuntime()
  if(!rt)return message('Google sign-in is not configured on this server.',true)
  const provider=new rt.auth.GoogleAuthProvider()
  provider.setCustomParameters({prompt:'select_account'})
  const cred=await rt.auth.signInWithPopup(rt.authInstance,provider)
  const idToken=await cred.user.getIdToken(true)
  // Server verifies Firebase ID token signature & claims, sets Partitioned HttpOnly cookie, and returns sessionToken + state
  const authRes=await memberCall('google',{idToken})
  const dest=pendingRoute||'dashboard';pendingRoute=''
  await enterMemberWorkspace(authRes,dest)
 }catch(err){
  // Never fall back to Ari Sen or any demo account on error, cancel, or popup block
  if(err?.code==='auth/popup-closed-by-user'||err?.code==='auth/cancelled-popup-request'){
   message('Google sign-in popup was closed before completing.',true)
  }else if(err?.code==='auth/popup-blocked'){
   message('Browser blocked the Google sign-in popup. Allow popups for this site and try again.',true)
  }else if(err?.code==='auth/unauthorized-domain'){
   message('Add this domain ('+location.hostname+') to Firebase Authentication → Settings → Authorized domains, or sign in with Username & Password.',true)
  }else{
   message(err?.message||'Google sign-in could not complete. Please try again.',true)
  }
 }finally{
  if(btnEl)btnEl.disabled=false
 }
}

async function signOutGoogleSession(){
 googleUser=null
 if(fbRuntime?.authInstance){
  await fbRuntime.auth.signOut(fbRuntime.authInstance).catch(()=>{})
 }
}

function cloudUI(){
 if(s.live)return '<section class="panel cloudStatus"><div class="eyebrow">PRIVATE MEMBER SYNC · LIVE</div><p>Flashcards, notebook, whiteboard, quiz scores, activity history, and lesson progress save privately to your server account.</p></section>'
 return '<section class="panel cloudStatus"><div class="eyebrow">PUBLIC DEMO MODE</div><p>You are testing in the public demo workspace. Create a free account or sign in with Google on the Account page for a private synced workspace.</p></section>'
}

const clockFormat=new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true,timeZoneName:'short'})
function updateTime(){
 const now=new Date(clock())
 const live=$('[data-live]')
 if(live){live.textContent=clockFormat.format(now);live.dateTime=now.toISOString()}
 if($('[data-today]'))$('[data-today]').textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})
 const up=$('#nextLesson')
 if(up){const html=nextLesson();if(html!==up.outerHTML)up.outerHTML=html}
}
function nextLesson(){
 const t=clock(),b=s.sessions.filter(b=>(b.user===u||b.mentor===u)&&b.status==='Booked'&&b.start+b.duration*60000>t).sort((a,b)=>a.start-b.start)[0]
 const mins=b?Math.ceil((b.start-t)/60000):0
 return `<section id="nextLesson">${b?`<small>${b.mentor===u?'Teaching':'Learning'} · ${mins>0?'Starts in '+Math.floor(mins/60)+'h '+mins%60+'m':'In progress'}</small><h2 class="minor">${esc(offer(s,b.offer).title)}</h2>${dt(b.start)}`:'No upcoming sessions. '+navTo('Explore skills','market')}</section>`
}
function reviewList(votes){
 if(!votes.length)return '<h3>Learner reviews</h3><p>No reviews yet. Only learners who completed a session can rate it.</p>'
 const sorted=[...votes].sort((a,b)=>(b.ratedAt||b.start)-(a.ratedAt||a.start))
 const bars=[5,4,3,2,1].map(n=>{
  const count=votes.filter(b=>b.stars===n).length
  return `<div class="distribution"><span>${n} ★</span><meter min="0" max="${votes.length}" value="${count}" aria-label="${n} stars"></meter>${count}</div>`
 }).join('')
 return '<h3>Learner reviews</h3>'+bars+sorted.map(b=>`<article class="review"><div class="row">${avatar(b.user)}<b>${people[b.user]}</b><small>${s.live?'Completed session':b.sample?'Verified peer review':'Session review'}</small></div><strong aria-label="${b.stars} out of 5 stars">${'★'.repeat(b.stars)}${'☆'.repeat(5-b.stars)}</strong><small>${esc(offer(s,b.offer).title)} · ${new Date(b.ratedAt||b.start).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</small>${b.review?'<p>'+esc(b.review)+'</p>':''}</article>`).join('')
}
function showReviews(id){
 const votes=(s.reviews||s.sessions).filter(b=>b.offer===id&&b.stars)
 modal('<h2>'+esc(offer(s,id).title)+'</h2><p>'+(votes.length?rating(s,{id}).toFixed(1)+' / 5 · '+votes.length+' ratings':'New offer')+'</p>'+reviewList(votes))
 dlg.dataset.reviews=String(id)
}
function reviewForm(id){
 const b=s.sessions.find(b=>b.id===id)
 modal(`<h2>Rate your session</h2><p>${esc(offer(s,b.offer).title)} · ${people[b.mentor]}</p><form id="reviewForm" data-id="${id}"><fieldset><legend>Choose one rating</legend><div class="stars">${[1,2,3,4,5].map(n=>`<label><input type="radio" required name="stars" value="${n}"><span>${n} ★</span></label>`).join('')}</div></fieldset><label>Review (optional)<textarea rows="4" maxlength="350" name="review" placeholder="What helped you learn?"></textarea></label><small>Your rating and review will be visible to others. You can submit once.</small><div class="modalActions"><button class="primary">Submit review</button>${btn('Cancel','close','','ghost')}</div></form>`)
}

function videoId(value){
 return WorkspaceLogic.parseYouTubeUrl(value)?.id
}
function memberAnswer(question){
 const q=question.toLowerCase()
 if(/my balance|my credits|how many credits do i|mera balance|mere credit|मेरे क्रेडिट/.test(q))return people[u]+' · '+credits(balance(s,u))+' available. '+active(s,u).length+' of 3 active bookings. See Wallet for your full ledger.'
 if(/my next|my schedule|meri class|अगली क्लास/.test(q)){
  const b=[...own(),...teaching()].filter(b=>b.status==='Booked'&&b.start+b.duration*60000>clock()).sort((a,b)=>a.start-b.start)[0]
  return b?(b.user===u?'Learning':'Teaching')+' · '+offer(s,b.offer).title+' · '+dt(b.start)+' · '+tz+' · '+b.id:'No upcoming sessions for '+people[u]+'. Explore Skills to book one.'
 }
 if(/top mentor|leaderboard|best mentor|mentor rank/.test(q)){
  const top=WorkspaceLogic.rankMentors(s,people,{now:clock(),sortBy:'overall'}).slice(0,3)
  return 'Live Top Mentors (by taught → avg rating → reviews → credits earned): '+top.map(r=>`#${r.rank} ${r.name} (${r.taught} taught, ${r.reviewCount?r.avgRating.toFixed(1)+'★':'New'}, ${r.creditsEarned} cr)`).join(' · ')+'. Open Top Mentors to filter by any criterion.'
 }
 if(/what should i study|recommend|suggest a skill/.test(q)){
  const now=clock(),seen=own().filter(b=>b.status!=='Cancelled').map(b=>offer(s,b.offer).category)
  const score=o=>Number(seen.includes(o.category))*6+rating(s,o)
  const options=s.offers.filter(o=>!o.archived&&o.slots.some(t=>!reason(s,u,o,t,now))).sort((a,b)=>score(b)-score(a))
  return options.length?'Available for your current schedule and balance · '+options.slice(0,3).map(o=>o.title+' ('+credits(o.cost)+')').join(', ')+'. Search by title in Marketplace.':'No matching sessions right now. Check your active bookings and wallet.'
 }
}
addEventListener('storage',e=>{
 if(!s)return
 if(!s.live&&e.key===studyKey()){
  loadStudy()
  if(['dashboard','activity','home'].includes(page)&&!dlg.open){go(page,false)}
 }else if(!s.live&&e.key&&e.key.startsWith('ss.demo.dp.')){
  if(!dlg.open)go(page,false)
 }
})

function portrait(value){
 if(/^https:\/\//.test(value||''))return `<img class="portrait" alt="" referrerpolicy="no-referrer" src="${esc(value)}">`
 if(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value))return `<img class="portrait" alt="" src="${value}">`
 const i=Number(value)||0
 const [bg,face,trim]=[['#392576','#eee0ff','#ad84ff'],['#183741','#aaffde','#28b58a'],['#55273c','#ffe8dd','#ff8565'],['#17357a','#ddeaff','#43bdff'],['#54371c','#fff4bb','#ffa735'],['#4c215d','#ffdcff','#ef81c7'],['#1d3752','#befaff','#41e0dd'],['#313557','#e4ffcf','#8acc54']][i]||['#392576','#eee0ff','#ad84ff']
 const hat=['M4 11V4H7V7H17V4H20V11Z','M6 10V6H10V3H14V6H18V10Z','M4 11V6H7V4H16V6H19V9H22V11Z','M3 14V8H6V5H18V8H21V14H18V9H6V14Z','M5 10V4H8V7H11V3H13V7H16V4H19V10Z','M3 11V5H8V8H16V5H21V11Z','M5 11V6H11V2H13V6H19V11Z','M3 11V8H7V5H10V3H14V5H17V8H21V11Z'][i]||'M4 11V4H7V7H17V4H20V11Z'
 return `<svg class="portrait" aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="${bg}" d="M0 0h24v24H0z"/><path fill="${trim}" d="M5 24v-3h4v-3h6v3h4v3z"/><rect x="5" y="8" width="14" height="11" rx="3" fill="${face}"/><path fill="${trim}" d="${hat}"/><path fill="#181c35" d="M8 12h2v3H8zm6 0h2v3h-2zm-3 4h2v1h-2z"/></svg>`
}
function portraitPicker(kind){
 const demoIdx=typeof selectedDemoIdx==='number'&&people[selectedDemoIdx]?selectedDemoIdx:0
 const initialsOpt=kind==='demo'?`<button type="button" data-face="initials" aria-label="Use initials monogram" title="Use initials (${initial(demoIdx)})" aria-pressed="true"><i class="avatar c${demoIdx%6}">${initial(demoIdx)}</i></button>`:''
 const hint=kind==='demo'?'Default shows initials ('+initial(demoIdx)+'). Or pick a pixel avatar / upload a device photo.':'Pick a pixel avatar or upload a JPG/PNG/WebP photo.'
 return `<fieldset class="portraits"><legend>Profile picture</legend><div class="choices">${initialsOpt}${Array.from({length:8},(_,i)=>`<button type="button" data-face="${i}" aria-label="Avatar ${i+1}" aria-pressed="${kind==='register'&&!i}">${portrait(i)}</button>`).join('')}</div><div class="uploadLine"><button class="ghost" type="button" data-upload>Upload device photo</button><input hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile photo"><span class="preview"></span></div><small>${hint}</small></fieldset>`
}
function setPortrait(form,value){
 form.dataset.portrait=value
 form.querySelectorAll('[data-face]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.face===value)))
 const prev=form.querySelector('.preview')
 if(prev)prev.innerHTML=value&&value!=='initials'&&value.length>1?portrait(value):''
}
document.addEventListener('click',e=>{
 const pick=e.target.closest('[data-face],[data-upload]')
 if(!pick||!pick.form)return
 const file=pick.form.querySelector('[type=file]')
 if(pick.dataset.face!==undefined){if(file)file.value='';setPortrait(pick.form,pick.dataset.face)}
 else if(file)file.click()
})
document.addEventListener('change',async e=>{
 const file=e.target.files?.[0]
 if(!file||!e.target.closest('.portraits'))return
 const form=e.target.form,submit=form.querySelector('.primary')
 if(submit)submit.disabled=true
 try{
  if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
  const photo=await createImageBitmap(file)
  const c=document.createElement('canvas'),size=Math.min(photo.width,photo.height)
  c.width=c.height=160
  const ctx=c.getContext('2d');ctx.fillStyle='#252448';ctx.fillRect(0,0,160,160)
  ctx.drawImage(photo,(photo.width-size)/2,(photo.height-size)/2,size,size,0,0,160,160)
  photo.close()
  if(e.target.files[0]===file)setPortrait(form,c.toDataURL('image/jpeg',.85))
 }catch{message('Choose a valid JPG, PNG or WebP photo up to 5 MB.',true)}
 finally{if(submit)submit.disabled=false}
})

function videoTime(raw){
 return WorkspaceLogic.parseYouTubeUrl(raw)?.start||0
}
function stamp(t){
 t=Math.max(0,Math.floor(t))
 return [Math.floor(t/3600)||null,Math.floor(t/60)%60,t%60].filter(n=>n!==null).map(n=>String(n).padStart(2,'0')).join(':')
}
let releasePlayer=()=>{}
function bindTransport(player,v,id){
 const origin='https://www.youtube.com',seek=$('#progress'),back=$('#rewind'),forward=$('#forward'),elapsed=$('#elapsed'),pct=$('#watched'),retryBtn=$('#retryEmbed')
 let duration=0,time=v.position||0,lastSavedPos=time,lastSavedWatch=v.watchedSec||0,lastTickMs=0,lastState=-1,editing=false,target=null,until=0
 const post=data=>player.contentWindow?.postMessage(JSON.stringify(data),origin)
 const listen=()=>post({event:'listening',id:1,channel:'widget'})
 player.onload=listen
 let attempts=0
 const retry=setInterval(()=>{if(duration||++attempts>8)clearInterval(retry);else listen()},750)
 function show(seconds){
  elapsed.textContent=stamp(seconds)+' / '+stamp(duration)
  seek.value=seconds
  seek.setAttribute('aria-valuetext',elapsed.textContent)
 }
 function updateState(seconds,playerState,force=false){
  const nowMs=performance.now()
  const dtSec=(playerState===1&&lastState===1&&lastTickMs)?Math.min(3,(nowMs-lastTickMs)/1000):0
  lastTickMs=nowMs;lastState=playerState
  const next=WorkspaceLogic.observePlaybackTick(v,{currentTime:seconds,duration,playerState,dtSec})
  Object.assign(v,next)
  time=next.position
  show(time)
  pct.textContent=v.completed?'Completed (100%)':(v.progress||0)+'% watched · resume '+stamp(v.position)
  const label=$('[data-pct="'+id+'"]')
  if(label)label.textContent=v.completed?'Completed':(v.progress||0)+'%'
  if(force||v.completed||Math.abs(v.position-lastSavedPos)>=3||Math.abs((v.watchedSec||0)-lastSavedWatch)>=3){
   lastSavedPos=v.position;lastSavedWatch=v.watchedSec||0
   saveStudy()
  }
 }
 function jump(seconds){
  if(!duration)return
  target=Math.min(duration,Math.max(0,seconds));until=performance.now()+1600
  post({event:'command',func:'seekTo',args:[target,true],id:1,channel:'widget'})
  // Seeking updates resume position ONLY (playerState = -1), never inflates watchedSec/progress
  updateState(target,-1,true)
 }
 back.onclick=()=>jump(time-10);forward.onclick=()=>jump(time+10)
 seek.oninput=()=>{editing=true;show(+seek.value)}
 seek.onchange=()=>{editing=false;jump(+seek.value)}
 seek.onpointercancel=()=>{editing=false}
 function receive(e){
  if(e.origin!==origin||e.source!==player.contentWindow)return
  let data
  try{data=JSON.parse(e.data)}catch{return}
  if(data.event==='onError'){
   pct.textContent='Player hit a temporary embed restriction. Click Retry or pick another lesson.'
   if(retryBtn)retryBtn.hidden=false
   return
  }
  const info=data.info
  if(Number.isFinite(info?.duration)&&info.duration>0){
   duration=info.duration;seek.max=Math.ceil(duration);seek.disabled=back.disabled=forward.disabled=false
   if(retryBtn)retryBtn.hidden=true
  }
  if(!duration||editing||!Number.isFinite(info?.currentTime))return
  if(target!==null&&Math.abs(info.currentTime-target)>2&&performance.now()<until)return
  target=null
  if(data.event==='initialDelivery'&&time>1&&info.currentTime===0){show(Math.min(time,duration));return}
  updateState(info.currentTime,Number.isFinite(info.playerState)?info.playerState:-1,false)
 }
 window.addEventListener('message',receive)
 const flush=()=>{if(lastSavedPos!==v.position||lastSavedWatch!==(v.watchedSec||0)){saveStudy();lastSavedPos=v.position;lastSavedWatch=v.watchedSec||0}}
 window.addEventListener('pagehide',flush)
 releasePlayer=()=>{flush();clearInterval(retry);window.removeEventListener('message',receive);window.removeEventListener('pagehide',flush);releasePlayer=()=>{}}
}
