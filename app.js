'use strict'
const {seed,transact,offer,ledger,balance,active,refund,available,rating,reason,people,cats,levels,hour,week}=Skills
const currentAccount=()=>shared?s?.me||null:Accounts.current()
const createAccount=(username,password,portrait)=>shared?memberCall('register',{username,password,portrait}):Accounts.create(username,password,portrait)
const signIn=(username,password,portrait)=>shared?memberCall('login',{username,password,portrait}):Accounts.signIn(username,password,portrait)
const $=sel=>document.querySelector(sel), main=$('main'), dlg=$('dialog')
const key='skillswap.v1'
let s, u=0, page='market', mode='All', filter={}, timer, calendar=false, day='', view='All', tutorHistory=[], tutorBusy=false, tutorLang='auto', pendingRoute='', speechRec=null, micActive=false
let googleUser=null, authTab='create', toastUndoFn=null
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const btn=(label,act,id='',cls='',attrs='')=>`<button type="button" class="${cls}" data-do="${act}" data-id="${id}" ${attrs}>${label}</button>`
const opts=(values,selected)=>values.map(v=>`<option ${v===selected?'selected':''}>${v}</option>`).join('')
const dt=t=>new Date(t).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const inputDate=t=>new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,16)
const dateKey=t=>inputDate(t).slice(0,10)
const tz=Intl.DateTimeFormat().resolvedOptions().timeZone
const credits=n=>n+' credit'+(Math.abs(n)===1?'':'s')
const initial=i=>(people[i]||'?').split(' ').map(x=>x[0]).join('')
const avatar=i=>{
  const custom=!s?.live?localStorage.getItem('ss.demo.dp.'+i):null
  if(custom&&custom!=='initials'&&typeof portrait==='function')return portrait(custom)
  return `<i class="avatar c${i%6}">${initial(i)}</i>`
}
const own=()=>s.sessions.filter(b=>b.user===u)
const teaching=()=>s.sessions.filter(b=>b.mentor===u)
const saved=id=>s.saved.includes(u+'-'+id)
const categoryIcon=['CodeXml','PenTool','Guitar','Languages','Atom','Camera']
const empty=msg=>`<div class="empty">${icon('Orbit',34)}<p>${msg}</p></div>`

function isAuthenticatedMember(){
  return Boolean(s?.live||currentAccount())
}
// Public evaluation flow remains open without signing in
function hasWorkspaceAccess(){
  return true
}
function activeIdentity(){
  const acct=currentAccount()
  if(acct){
    const isGoogle=acct.provider==='google'
    return {
      kind:isGoogle?'google':(s?.live?'member':'local'),
      name:acct.username,
      email:acct.email||'',
      portrait:acct.portrait||'0',
      photoURL:/^https:\/\//.test(acct.portrait||'')?acct.portrait:''
    }
  }
  return null
}
function identityAvatarHtml(id){
  if(!id)return icon('Users')
  if(id.photoURL)return `<img class="portrait" alt="" referrerpolicy="no-referrer" src="${esc(id.photoURL)}">`
  return portrait(id.portrait||'0')
}
function identityBadgeHtml(){
  const id=activeIdentity()
  if(!id)return icon('Users')+'<span>Sign in</span>'
  return identityAvatarHtml(id)+'<span>'+esc(id.name.split(' ')[0])+'</span>'
}

function message(msg,error=false,undoFn=null){
  clearTimeout(timer)
  toastUndoFn=typeof undoFn==='function'?undoFn:null
  const el=dlg.open?$('#error'):$('aside')
  el.hidden=false
  el.className=error?'error':''
  if(toastUndoFn&&el===$('aside')){
    el.innerHTML=`<span>${esc(msg)}</span><button type="button" class="toastUndo" data-toast-undo>Undo</button>`
  }else{
    el.textContent=msg
  }
  if(dlg.open)el.scrollIntoView({block:'nearest'})
  if(el===$('aside'))timer=setTimeout(()=>{el.hidden=true;toastUndoFn=null},toastUndoFn?8000:5000)
}
function modal(html){
  delete dlg.dataset.manage
  delete dlg.dataset.profile
  delete dlg.dataset.leaders
  delete dlg.dataset.reviews
  $('aside').hidden=true
  dlg.innerHTML=btn(icon('X'),'close','','close','aria-label="Close"')+html+'<div id="error" role="alert" hidden></div>'
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
  dlg.setAttribute('aria-label',dlg.querySelector('h2')?.textContent||'SkillSwap')
}
function read(){
  const raw=localStorage.getItem(key)
  if(!raw){localStorage.setItem(key,JSON.stringify(seed()))}
  const data=JSON.parse(localStorage.getItem(key))
  if(!data?.entries||!data?.sessions||!data?.offers)throw Error('Could not read saved demo. Check browser storage.')
  return Skills.labelExamples(data)
}
let saving=false,ledgerMode='All'
async function update(action,data,after){
  if(saving)return
  saving=true
  const who=u, generation=s.generation
  const commit=()=>{
    if(who!==u)throw Error('Member changed. Try again.')
    const copy=read()
    if(generation!==copy.generation)throw Error('The demo was reset. Refresh to load the new schedule.')
    const result=transact(copy,u,action,data)
    localStorage.setItem(key,JSON.stringify(copy))
    s=copy
    dlg.close();after(result)
  }
  try{
    if(shared){
      const response=await request({u:who,action,data,generation:generation||0,revision:s.revision})
      s=response.state;setNames(s)
      dlg.close()
      if(u===who)after(response.result)
      else refresh()
    }else if(navigator.locks)await navigator.locks.request(key,commit);else commit()}
  catch(e){message(e.message,true)}
  finally{saving=false;sync()}
}
function go(next,reset=true){
  if(page==='stream')releasePlayer()
  if(page==='home'&&typeof stopCastleFx==='function')stopCastleFx()
  if(page==='market'){
    const ms=$('#marketScene')
    if(ms&&typeof ms.__castleCleanup==='function')ms.__castleCleanup()
  }
  if(typeof stopTutorMicSession==='function')stopTutorMicSession(true)
  else if(micActive&&speechRec){try{speechRec.abort?.();speechRec.stop?.()}catch{};micActive=false}
  if(reset&&dlg.open)dlg.close()
  page=next
  document.body.dataset.page=page
  $('aside').hidden=true
  if(reset&&!reduced.matches&&localStorage.motion!=='off'&&main.animate){
    main.animate(
      [{opacity:0,transform:'translateY(24px) scale(.988)'},{opacity:1,transform:'none'}],
      {duration:440,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}
    )
  }
  if(reset){
    if(location.hash!=='#'+page&&location.protocol!=='file:')history.replaceState(null,'','#'+page)
    ledgerMode='All'
  }
  if(reset){mode='All';filter={};calendar=false;day='';view='All'}
  const links=[['market','Compass','Marketplace'],['sessions','CalendarDays','My Sessions'],['mentor','GraduationCap','Mentor Desk'],['wallet','Coins','Wallet']]
  const authed=isAuthenticatedMember()
  const id=activeIdentity()
  $('header').innerHTML=`<div class="bar">
    ${btn('<img width="36" alt="" src="assets/mark.svg">SkillSwap','nav','home','brand')}
    <nav>${links.map(([v,i,label])=>btn(icon(i)+label,'nav',v,v===page?'on':'',v===page?'aria-current="page"':'')).join('')}</nav>
    <div class="tools">
    ${btn(icon('BookOpen')+'<span>Tutor</span>','nav','tutor','square tutorLink','aria-label="AI Tutor" title="AI Tutor"')}
    ${btn(icon('Coins')+balance(s,u)+' <span>'+(balance(s,u)===1?'credit':'credits')+'</span>','nav','wallet','wallet','aria-label="Credit balance, '+credits(balance(s,u))+'" title="Credit wallet"')}
    ${btn(icon(document.body.classList.contains('light')?'Moon':'Sun'),'theme','','square','aria-label="Change colour theme" title="Change colour theme"')}
    ${authed
      ?`${btn(identityAvatarHtml(id)+'<span>'+esc(id.name)+'</span>','nav','account','member liveMember','aria-label="Account profile for '+esc(id.name)+'"')}${btn('Sign out','signout','','ghost headerSignOut')}`
      :`<label class="member">${avatar(u)}<span>${people[u]}</span>${icon('ChevronDown',15)}<select id="member" aria-label="Switch demo member">${opts(people,people[u])}</select></label>${btn(icon('Users')+'<span>Sign in</span>','nav','account','square accountLink','aria-label="Sign in or create account" title="Sign in or create account"')}`
    }</div></div>`
  $('footer').innerHTML=`<span>SkillSwap · Roll no. 2601010037 · ${esc(tz)}</span><div>${btn('How it works','help')}${btn('Activity','nav','activity')}${authed?btn('Sign out','signout'):btn('Reset demo','reset')}</div>`
  ;({home,dashboard,lab,stream,market,sessions:()=>sessions(false),mentor:()=>sessions(true),wallet,account,tutor,activity:activityPage})[page]()
  decorate();if(reset)window.scrollTo({top:0,behavior:'instant'})
}
let marketDay
function market(){
  marketDay=dateKey(clock())
  main.innerHTML=`<section class="hero" id="marketScene">
    <div class="intro"><div class="eyebrow"><b>✦</b> PEER LEARNING  /  ROLL NO. 2601010037</div>
    <h1>Learn a skill. <em>Share yours.</em></h1>
    <p>Book a session with time credits. Earn them back by teaching.</p>
    <div class="row">${btn(icon('Plus')+'Offer a skill','create','','primary')}${btn(icon('Trophy')+'Top mentors','leaders','','ghost')}</div></div>
    </section>
    <div class="sectionhead"><h2>Skill marketplace <small id="total"></small></h2>
    <div class="tabs">${['All','For you','Saved'].map(v=>btn((v==='Saved'?icon('Bookmark',15):v==='For you'?icon('Sparkles',15):'')+v,'mode',v,mode===v?'on':'')).join('')}</div></div>
    <div class="filters"><label class="search">${icon('Search')}<input id="q" type="search" aria-label="Search by skill or mentor" placeholder="Search skills or mentors" value="${esc(filter.q||'')}"></label>
    ${[['category','All categories',cats,'LayoutGrid'],['level','All levels',levels,'SlidersHorizontal'],['sort','Sort by',['Lowest cost','Highest cost','Top rated','Soonest'],'ArrowUpDown']].map(([k,label,items,i])=>`<label>${icon(i,16)}<select id="${k}" aria-label="${label}">${opts([label,...items],filter[k])}</select></label>`).join('')}</div>
    <div class="shortcuts"><label><input id="fits" type="checkbox" ${filter.fits?'checked':''}> Fits my schedule &amp; credits</label>
    <select id="when" aria-label="Filter by day">${['Any day',...Array.from({length:8},(_,i)=>{const d=new Date(clock());d.setDate(d.getDate()+i);return d})].map((d,i)=>i?'<option value="'+dateKey(d)+'" '+(dateKey(d)===filter.when?'selected':'')+'>'+d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+'</option>':'<option value="">Any day</option>').join('')}</select>
    ${btn('Clear filters','clear','','link','id="clear"')}${upcoming()}<small id="sync" class="${connected?'online':''}">${statusLabel()}</small></div>
    <div id="results"></div>`
  sky($('.hero'));results()
}
function results(){
  const now=clock(), counts={}
  for(const b of own()){
    if(b.status==='Cancelled')continue
    const c=offer(s,b.offer).category
    counts[c]=(counts[c]||0)+1
  }
  const score=o=>counts[o.category]||0
  let list=s.offers.filter(o=>!o.archived&&(o.title+' '+people[o.mentor]).toLowerCase().includes((filter.q||'').trim().toLowerCase())&&
    (!filter.category||filter.category===o.category)&&(!filter.level||filter.level===o.level)&&
    ((!filter.fits&&!filter.when)||available(s,o,now).some(t=>(!filter.when||dateKey(t)===filter.when)&&(!filter.fits||!reason(s,u,o,t,now))))&&
    (mode!=='Saved'||saved(o.id))&&(mode!=='For you'||(u!==o.mentor&&available(s,o,now).length&&(!Object.keys(counts).length||score(o)))))
  const next=o=>matchingTimes(o,now)[0]||Infinity
  $('#clear').hidden=!Object.values(filter).some(Boolean)
  const voteCount=o=>(s.reviews||s.sessions).filter(b=>b.offer===o.id&&b.stars).length
  const slotCount=o=>available(s,o,now).length
  const sorters={
    'Lowest cost':(a,b)=>a.cost-b.cost||rating(s,b)-rating(s,a)||voteCount(b)-voteCount(a)||next(a)-next(b),
    'Highest cost':(a,b)=>b.cost-a.cost||rating(s,b)-rating(s,a)||voteCount(b)-voteCount(a)||next(a)-next(b),
    'Top rated':(a,b)=>rating(s,b)-rating(s,a)||voteCount(b)-voteCount(a)||slotCount(b)-slotCount(a)||a.title.localeCompare(b.title),
    'Soonest':(a,b)=>next(a)-next(b)||rating(s,b)-rating(s,a)||a.cost-b.cost
  }
  if(sorters[filter.sort])list.sort(sorters[filter.sort]);else if(mode==='For you')list.sort((a,b)=>score(b)-score(a)||rating(s,b)-rating(s,a)||voteCount(b)-voteCount(a))
  $('#total').textContent=list.length
  $('#results').innerHTML=(mode==='For you'?'<p>'+(Object.keys(counts).length?'Based on categories you’ve booked.':'Top-rated open skills until you book a session.')+'</p>':'')+
    (s.live&&!s.offers.some(o=>!o.archived)?empty('No member offers yet. Publish the first skill to start the exchange.'+btn('Offer a skill','create','','primary')):list.length?'<div class="grid">'+list.map(o=>card(o,now)).join('')+'</div>':empty((mode==='Saved'?'Bookmark a skill or change your filters.':'No matching skills. Try a different search.')+btn('Show all skills','nav','market','ghost')))
  revealBelowFold()
}
function matchingTimes(o,now){
  return available(s,o,now).filter(t=>(!filter.when||dateKey(t)===filter.when)&&(!filter.fits||!reason(s,u,o,t,now)))
}
function card(o,now){
  const next=matchingTimes(o,now)[0]
  const count=available(s,o,now).length, r=rating(s,o), ci=cats.indexOf(o.category), mine=o.mentor===u
  const canDelete=s.live||o.id>=16
  return `<article class="card c${ci}"><div class="row"><i class="tile">${icon(categoryIcon[ci],26)}</i>
  <div class="category">${o.category}</div>${btn(icon('Bookmark',19),'save',o.id,'save','aria-label="Save '+esc(o.title)+'" aria-pressed="'+saved(o.id)+'"')}</div>
  <h3>${esc(o.title)}</h3><div class="row mentor">${btn(avatar(o.mentor)+people[o.mentor],'profile',o.mentor,'person','title="View mentor profile"')} ${btn(icon('Star',14)+' '+(r?r.toFixed(1):'New')+' ('+(s.reviews||s.sessions).filter(b=>b.offer===o.id&&b.stars).length+')','reviews',o.id,'rating','title="Reviews for '+esc(o.title)+'"')}</div>
  <div class="meta">${o.level} <b>·</b> ${icon('Clock',14)} ${o.duration} min <b>·</b> <span>${count?count+' open slot'+(count===1?'':'s'):'Fully Booked'}</span></div>
  <div class="nextTime">${icon('CalendarDays',15)} ${next?dt(next):'No open times'}</div>
  <div class="bottom">${icon('Coins')} ${o.cost} credit${o.cost===1?'':'s'}
  ${btn(!count?'Fully Booked':mine?'Your offer':'Book '+icon('ArrowRight',16),'book',o.id,'book',!count?'disabled':mine?'aria-disabled="true" title="You cannot book your own offer"':'')}</div>${mine&&page==='mentor'?`<div class="offerActions">${btn('Manage times','manage',o.id,'ghost')}${canDelete?btn('Delete offer','archive',o.id,'ghost dangerBtn'):''}</div>`:''}</article>`
}
function book(o){
  if(o.mentor===u)return message('You cannot book your own offer.',true)
  const now=clock()
  if(!available(s,o,now).length){dlg.close();if(page==='market')results();return message('Slot unavailable. No future slots remain.',true)}
  modal(`<div class="eyebrow">BOOK A SESSION</div><h2>${esc(o.title)}</h2><p>${people[o.mentor]} · ${o.duration} min · ${o.cost} credit${o.cost===1?'':'s'}</p>
  ${goalFor(o)?'<p class="outcome">'+esc(goalFor(o))+'</p>':''}
  <form id="booking"  data-offer="${o.id}"><fieldset><legend>Choose a slot · ${esc(tz)}</legend>
  ${o.slots.filter(t=>t>now).map(t=>{const err=reason(s,u,o,t,now);return `<label class="slot"><input required type="radio" name="start" value="${t}" ${err?'disabled':''}><span>${dt(t)}${filter.when&&dateKey(t)===filter.when?' · Selected day':''}${err?'<small>'+err+'</small>':''}</span></label>`}).join('')}
  </fieldset><output hidden aria-live="polite" id="quote"></output><p>${credits(balance(s,u))} available · ${active(s,u).length}/3 active bookings</p><p>Cancel at least 2 hours before start for a full refund. Later refunds are half, rounded down.</p>
  <div class="modalActions"><button class="primary" ${o.slots.some(t=>!reason(s,u,o,t,now))?'':'disabled'}>Confirm booking · ${o.cost} credit${o.cost===1?'':'s'}</button>${btn('Cancel','close','','ghost')}</div></form>`)
}
function newSlot(){
  const now=clock()
  return `<div class="row"><input type="datetime-local" name="slot" aria-label="Slot start" required min="${inputDate(now+60000)}" max="${inputDate(now+week)}">${btn(icon('X')+' Remove','remove','','','aria-label="Remove time slot"')}</div>`
}
function create(){
  modal(`<div class="eyebrow">MENTOR DESK</div><h2>Offer a skill</h2><p>Teaching as ${people[u]}</p><form id="new">
  <label>Skill title<input required name="title" maxlength="72" placeholder="e.g. Basics of animation"></label>
  <label>Learning outcome (optional)<input name="goal" maxlength="160" placeholder="What will the learner be able to do?"></label>
  <div class="pair">${[['Category',cats],['Level',levels],['Duration (min)',[30,60]],['Credits',[1,2,3,4,5]]].map(([l,vs])=>`<label>${l}<select name="${l.split(' ')[0]}">${opts(vs)}</select></label>`).join('')}</div>
  <fieldset><legend>Next 7 days · ${esc(tz)}</legend><div id="slots">${newSlot()}</div>${btn('+ Add time slot','add','','link')}</fieldset>
  <div class="modalActions"><button class="primary">Publish offer</button>${btn('Cancel','close','','ghost')}</div></form>`)
}
function sessions(teach){
  const all=(teach?teaching():own()).sort((a,b)=>a.start-b.start)
  const list=all.filter(b=>calendar?(b.status==='Booked'&&b.start>clock()&&dateKey(b.start)===day):view==='All'||b.status===view)
  const today=new Date(clock())
  const days=Array.from({length:8},(_,i)=>{const d=new Date(today);d.setDate(d.getDate()+i);return d})
  main.innerHTML=`<div class="sectionhead"><h1>${teach?'Mentor desk':'My sessions'}</h1>
    <div class="row">${teach?btn(icon('Plus')+'Offer a skill','create','','primary'):''}${btn(icon(calendar?'List':'CalendarDays')+(calendar?'List':'Calendar'),'calendar','','ghost')}</div></div>
    ${activityBanner(teach,all)}
    <div class="timeline"><span>${tz} · Local time</span><small id="sync" class="${connected?'online':''}">${statusLabel()}</small></div>
    ${calendar?'<div class="days">'+days.map(d=>btn(d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric'})+'<small>'+all.filter(b=>b.status==='Booked'&&b.start>clock()&&dateKey(b.start)===dateKey(d)).length+' booked</small>','day',dateKey(d),dateKey(d)===day?'primary':'ghost')).join('')+'</div>':
    '<div class="tabs">'+['All','Booked','Completed','Cancelled'].map(v=>btn(v,'view',v,v===view?'on':'')).join('')+'</div>'}
    <section class="listing"><h2 class="srOnly">Session list</h2>${list.map(b=>sessionRow(b,teach)).join('')||empty('No sessions here yet.'+btn('Explore marketplace','nav','market','ghost'))}</section>
    ${teach?'<h2>My offers</h2><div class="grid">'+(s.offers.filter(o=>!o.archived&&o.mentor===u).map(o=>card(o,clock())).join('')||empty('Create your first offer above.'))+'</div>':''}`
  revealBelowFold()
}
function sessionRow(b,teach){
  const o=offer(s,b.offer), late=clock()>b.start
  let action=''
  if(b.status==='Booked')action=teach?btn(late?'Mark completed':'Complete after start','complete',b.id,'ghost',late?'':'aria-disabled="true"'):btn('Cancel session','cancel',b.id,'ghost')
  if(!teach&&b.status==='Booked'&&b.start-clock()>=2*hour)action=btn('Reschedule','move',b.id,'ghost')+action
  if(b.status==='Completed')action=b.stars?btn('★ '+b.stars+'/5 · Reviews','reviews',b.offer,'ghost'):teach?'Awaiting review':btn('Rate session','rate',b.id,'primary')
  return `<article class="item session ${b.status}"><div><small>${b.id} · ${b.status}</small><h3>${esc(o.title)}</h3><span>${teach?'Learner':'Mentor'} · ${people[teach?b.user:b.mentor]}</span></div><div>${dt(b.start)}<p>${o.duration} min · ${b.cost} credit${b.cost===1?'':'s'} ${b.status==='Cancelled'?' · '+b.refund+' refunded':''}</p></div><div>${action}${b.status==='Booked'&&b.start>clock()?btn(icon('CalendarPlus'),'ics',b.id,'','title="Download calendar event" aria-label="Download calendar event"'):''}</div></article>`
}
function wallet(){
  let running=10
  const entries=ledger(s,u).map(e=>({...e,after:running+=e.amount})).reverse()
  const filtered=entries.filter(e=>ledgerMode==='All'||e.type===ledgerMode)
  const pending=s.sessions.filter(b=>b.status==='Booked').reduce((a,b)=>a+b.cost,0)
  main.innerHTML=`<div class="sectionhead"><h1>Credit wallet</h1>${btn(icon('Download')+'Export CSV','csv','','ghost')}</div>
    <section class="panel journey account">${pixelBadge("wallet")}<div class="eyebrow">${people[u]} · AVAILABLE</div><h1>${credits(balance(s,u))}</h1>
    <p>10 starting credits + ${entries.reduce((n,e)=>n+Math.max(e.amount,0),0)} received − ${entries.reduce((n,e)=>n-Math.min(0,e.amount),0)} spent</p>
    <details><summary>Where are the community credits?</summary><p>${s.total??people.reduce((n,_,i)=>n+balance(s,i),0)} in wallets + ${s.held??pending} held for bookings + ${s.retained} in the late cancellation reserve = ${10*people.length} issued. Mentors earn only on completion.</p></details></section>
    <div class="sectionhead"><h2>Transaction history</h2><label class="ledgerFilter">Show <select id="ledgerType" aria-label="Transaction type">${opts(['All','Booking','Refund','Earning'],ledgerMode)}</select></label></div>
    <div class="listing">${filtered.map(e=>`<div class="item"><div><strong>${e.type} · ${esc(offer(s,e.offer).title)}</strong><p>${dt(e.at)} · ${e.id}</p></div><div class="amount"><b class="${e.amount<0?'debit':''}">${e.amount>0?'+':''}${credits(e.amount)}</b><span>Balance ${e.after}</span></div></div>`).join('')||empty(entries.length?'No matching transactions. Choose All to see your history.':'No transactions yet. Book a skill to start your history.'+btn('Find a skill','nav','market','ghost'))}</div>`
  revealBelowFold()
}
let selectedDemoIdx=0
function account(){
  const identity=activeIdentity()
  if(identity){
    const completed=own().filter(b=>b.status==='Completed').length
    const badgeLabel=identity.kind==='google'?'GOOGLE MEMBER ACCOUNT · VERIFIED SESSION':identity.kind==='member'?'MEMBER ACCOUNT · LIVE EXCHANGE':'SIGNED IN · THIS BROWSER'
    main.innerHTML=`<div class="sectionhead"><h1>Your account</h1>${btn('Sign out','signout','','ghost')}</div>
      <section class="journey accountDash"><div class="eyebrow">${badgeLabel}</div><h2>${identityAvatarHtml(identity)} ${esc(identity.name)}</h2>
      ${identity.email?`<p class="googleMeta">Verified account: <strong>${esc(identity.email)}</strong></p>`:''}
      ${s.live?`<p>${esc(s.users[u]?.bio||'Tell learners what you teach and what you want to learn.')}</p>${btn('Edit profile','editBio','','ghost')}`:''}
      <div class="stats"><div><strong>${esc(people[u])}</strong><span>Member</span></div><div><strong>${balance(s,u)}</strong><span>Available credits</span></div><div><strong>${active(s,u).length} / 3</strong><span>Active bookings</span></div><div><strong>${completed}</strong><span>Completed sessions</span></div></div></section>
      <div class="sectionhead"><h2>Workspace shortcuts</h2></div>
      <div class="row">${btn(icon('Compass')+'Marketplace','nav','market','primary')}${btn(icon('CalendarDays')+'My sessions','nav','sessions','ghost')}${btn(icon('Coins')+'Wallet','nav','wallet','ghost')}${btn(icon('GraduationCap')+'Mentor desk','nav','mentor','ghost')}${btn(icon('Sparkles')+'SkillLab','nav','lab','ghost')}${btn(icon('Clock')+'Activity','nav','activity','ghost')}</div>
      <p class="privacyNote">Your wallet, study notes, video progress, and activity feed are private to your account. Signing out restores the public demo without exposing member data.</p>`
    return
  }
  selectedDemoIdx=Number.isInteger(u)&&people[u]?u:0
  const isCreate=authTab!=='login'
  main.innerHTML=`<div class="sectionhead"><div><div class="eyebrow">ACCOUNT · ROLL NO. 2601010037</div><h1>Your SkillSwap account</h1></div><small>Public demo works without signing in</small></div>
    <div class="authShell">
      <section class="panel authCard authMain">
        <div class="authTabs" role="tablist" aria-label="Account mode">
          <button type="button" role="tab" class="${isCreate?'primary':'ghost'}" aria-selected="${isCreate}" data-auth-tab="create">Create account</button>
          <button type="button" role="tab" class="${!isCreate?'primary':'ghost'}" aria-selected="${!isCreate}" data-auth-tab="login">Sign in</button>
        </div>
        ${isCreate?`
          <form id="registerForm">
            ${portraitPicker('register')}
            <label>Username<input name="username" autocomplete="username" minlength="3" maxlength="20" pattern="[A-Za-z][A-Za-z0-9_\\-]{2,19}" placeholder="e.g. Alex_24" title="3–20 letters, numbers, _ or -, starting with a letter" required></label>
            <small class="passwordRule">3–20 chars, starts with a letter (letters, digits, _ or -).</small>
            <label>Password<div class="passWrap"><input type="password" name="password" autocomplete="new-password" minlength="8" maxlength="64" pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s])\\S{8,64}" placeholder="Min 8 chars, e.g. Swap@2026" title="8+ characters with uppercase, lowercase, number and symbol; no spaces" required><button type="button" class="ghost togglePass" data-toggle-pass aria-label="Show password">Show</button></div></label>
            <small class="passwordRule">8+ characters: uppercase, lowercase, digit, and symbol. No spaces.</small>
            <label>Confirm password<input type="password" name="confirm" autocomplete="new-password" placeholder="Re-enter password" required></label>
            <button class="primary">Create account</button>
          </form>
        `:`
          <form id="loginForm">
            <label>Username<input name="username" autocomplete="username" minlength="3" maxlength="20" pattern="[A-Za-z][A-Za-z0-9_\\-]{2,19}" placeholder="Your username" required></label>
            <label>Password<div class="passWrap"><input type="password" name="password" autocomplete="current-password" placeholder="Your password" required><button type="button" class="ghost togglePass" data-toggle-pass aria-label="Show password">Show</button></div></label>
            <button class="primary">Sign in</button>
          </form>
        `}
        <div class="authDivider"><span>or</span></div>
        <button type="button" class="googleBtn" id="googleSignInBtn" data-do="extra" data-id="googleSignIn">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          <span>Continue with Google</span>
        </button>
        <small id="googleSyncHint" class="passwordRule">Server-verified Google sign-in creates your own private 10-credit member account.</small>
      </section>
      <section class="panel demoStrip">
        <div class="eyebrow">TRY DEMO · NO LOGIN REQUIRED</div>
        <h2>Evaluate with sample peers</h2>
        <p>Test bookings, the 2-hour refund rule, and Mentor Desk completion immediately with any pre-made demo member.</p>
        <form id="demoLoginForm">
          <div class="demoGrid" role="radiogroup" aria-label="Choose a demo member">
            ${people.map((name,i)=>`<button type="button" class="demoOption" data-demo-member="${i}" aria-pressed="${i===selectedDemoIdx}">${avatar(i)}<div><strong>${esc(name)}</strong><small>${credits(balance(s,i))} · ${active(s,i).length}/3 booked</small></div></button>`).join('')}
          </div>
          ${portraitPicker('demo')}
          <div class="modalActions"><button class="primary" id="demoEnterBtn">Explore Demo as ${esc(people[selectedDemoIdx])} →</button></div>
        </form>
      </section>
    </div>`
}
function formatTutorText(raw){
  const safe=esc(String(raw||''))
  return safe
    .replace(/```([\s\S]*?)```/g,(_,code)=>'<pre class="tutorCode"><code>'+code.replace(/^\w+\n/,'').trim()+'</code></pre>')
    .replace(/`([^`\n]+)`/g,'<code class="tutorInline">$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>')
    .replace(/\n/g,'<br>')
}
function tutor(){
  const micBusyLabel=micActive?'Stop & Transcribe':'Voice Mic'
  main.innerHTML=`<div class="sectionhead"><div><div class="eyebrow">NEXUS AI · UNIVERSAL LEARNING TUTOR</div><h1>NEXUS AI Tutor</h1></div><small>Ask SkillSwap rules or any topic in English or Hindi</small></div>
    <section class="tutorPanel">
    <div class="tutorLangBar"><span>Response language:</span>${[['auto','Auto-detect'],['en','English'],['hi','Hindi / Hinglish']].map(([code,label])=>`<button type="button" class="${tutorLang===code?'primary':'ghost'}" data-do="extra" data-id="lang-${code}">${label}</button>`).join('')}</div>
    <div id="tutorLog" class="tutorLog" role="log" aria-live="polite" aria-relevant="additions text">
      <div class="tutorBubble tutorReply"><strong>NEXUS AI Tutor</strong><div class="tutorMsg">Namaste! Ask me anything — SkillSwap credits, 2-hour refunds, booking rules, OR any coding, math, science, design, language, or general question. Type or tap the Voice Mic in English or Hindi.</div></div>
      ${tutorHistory.map(item=>`<div class="tutorBubble ${item.role==='user'?'tutorQuestion':'tutorReply'}"><strong>${item.role==='user'?'You':'NEXUS AI Tutor'}</strong><div class="tutorMsg">${item.role==='user'?esc(item.text).replace(/\n/g,'<br>'):formatTutorText(item.text)}</div></div>`).join('')}
      <div id="tutorTyping" class="tutorBubble tutorReply" ${tutorBusy?'':'hidden'}><strong>NEXUS AI Tutor</strong><div class="tutorMsg">Thinking…</div></div>
    </div>
    <div class="quickPrompts"><span>Try:</span>${['My balance','My next session','How does the 2-hour refund rule work?','What are the 5 booking blocks?','Explain recursion with a Python example','Explain in Hindi: SkillSwap credits kaise kaam karte hain?'].map(question=>btn(esc(question),'prompt','','ghost','data-question="'+esc(question)+'"')).join('')}</div>
    <form id="tutorForm" class="tutorComposer"><label class="srOnly" for="tutorQuestion">Your question</label><textarea id="tutorQuestion" name="question" maxlength="1400" required placeholder="Ask anything in English or Hindi, or tap Voice Mic…"></textarea>
    <div class="composerActions">
      <button type="button" id="tutorMic" class="${micActive?'primary':'ghost'} micBtn" data-do="extra" data-id="mic" aria-pressed="${micActive}" aria-label="Voice dictation">${icon('Mic',17)}<span>${micBusyLabel}</span></button>
      <button type="button" id="tutorMicCancel" class="ghost" data-do="extra" data-id="micCancel" hidden>Cancel</button>
      <button type="button" id="tutorMicRetry" class="ghost" data-do="extra" data-id="micRetry" hidden>Retry mic</button>
      <button class="primary" ${tutorBusy?'disabled':''}>${icon('ArrowRight')}Send</button>
    </div>
    <small id="micHint" role="status" aria-live="polite">Tap Voice Mic to speak in English or Hindi — review your transcript before sending. Don’t share passwords.</small></form></section>`
  const log=$('#tutorLog');log.scrollTop=log.scrollHeight
}
function localTutorAnswer(question){
  const q=question.toLowerCase()
  const note=' (Quick guide mode)'
  if(/^help me understand this lesson:/i.test(q))return 'Quick guide · Use active recall. Hide your notes and explain this idea in your own words: '+question.split(':').slice(1).join(':').slice(0,220)+' Then check your explanation against the video. Use Make flashcard in SkillStream to practise it tomorrow.'
  if(/python/.test(q))return 'Python is a readable general-purpose language. Example: def square(n): return n * n — then print([square(x) for x in [1,2,3]]) outputs [1, 4, 9]. Find Python Essentials in Marketplace or run code in SkillLab → Playground.'
  if(/javascript/.test(q))return 'Open SkillLab → Playground. Try console.log([1, 2, 3].map(x => x * 2)). Each number doubles, giving 2, 4, 6.'
  if(/flashcard|skilllab/.test(q))return 'SkillLab has 5 tools: Decks (SM-2 flashcards), Quiz (4-option MCQs), Notebook (autosave + explicit Save), Playground (sandboxed JavaScript), and Whiteboard (drawing tools + Undo/Redo + PNG export).'
  if(tutorLang==='hi'||/ऋण|[ऀ-ॿ]|kaise|kitne|kya|btao|samjhao/.test(q))return /cancel|refund|रद्द/.test(q)?'शुरू होने से कम से कम 2 घंटे पहले रद्द करने पर 100% पूरे क्रेडिट वापस मिलते हैं। 2 घंटे से कम समय बचा होने पर 50% क्रेडिट (नीचे के पूर्णांक तक, जैसे 3 का 1) वापस मिलते हैं और स्लॉट फिर से खुल जाता है।':'हर नए सदस्य को 10 क्रेडिट मिलते हैं। Marketplace में स्किल और स्लॉट चुनें—बुकिंग पर क्रेडिट तुरंत कटते हैं। एक समय पर अधिकतम 3 सक्रिय बुकिंग हो सकती हैं। पढ़ाने के बाद Mentor Desk में सत्र पूरा (Complete) करने पर मेंटर को क्रेडिट मिलते हैं।'
  if(/refund|cancel|cancell/.test(q))return 'Cancel from My Sessions while Booked. At least 2 hours before start: 100% full refund. Less than 2 hours before start: 50% refund rounded down (Math.floor(cost / 2)). The slot immediately reopens if still in the future.'+note
  if(/credit|wallet|balance|\bearn|teach|mentor/.test(q))return 'Everyone starts with 10 credits. Session cost is 1–5 credits. Booking deducts credits immediately; mentors earn credits only after marking the session Completed after its start time. Wallet always reconciles to 10 + sum(ledger).'+note
  if(/block|5 booking|book|slot|session|reserve/.test(q))return 'SkillSwap enforces 5 strict booking blocks: (1) Not enough credits, (2) Slot taken or in the past, (3) Already holding 3 active bookings, (4) Time overlap with another learning/teaching session, (5) Booking your own offer.'+note
  if(/rate|rating|review|star/.test(q))return 'After a session is marked Completed, the learner can leave one rating from 1 to 5 stars (plus an optional review). It immediately updates that offer’s average rating.'+note
  if(/limit|three|3 active/.test(q))return 'A learner can hold at most 3 active bookings at once. Cancel or complete one to free a spot.'+note
  if(/password|login|sign in|account|register|google/.test(q))return 'Sign in on the Account page using Create account, Sign in, or server-verified Continue with Google — or test immediately in Demo mode without signing in.'+note
  if(/^(hi|hello|hey|namaste)\b/.test(q))return 'Hello! I am NEXUS AI. Ask me about SkillSwap credits, 2-hour refunds, booking rules, or any study/general topic in English or Hindi.'
  return 'I can explain any study concept or SkillSwap rule step by step. Try asking about the 2-hour refund rule, the 5 booking blocks, Python, math, or any general topic!'
}
async function askTutor(question){
  if(tutorBusy)return
  const clean=String(question||'').trim().slice(0,1400)
  if(!clean)return
  // Privacy-safe activity logging: never store full chat text
  if(typeof logActivity==='function')logActivity('tutor','Asked NEXUS AI',tutorLang==='hi'?'Hindi / Hinglish session':'Study Q&A session','NEXUS AI','tutor')
  tutorHistory.push({role:'user',text:clean});tutorHistory=tutorHistory.slice(-12)
  const requester=u; tutorBusy=true;tutor();decorate()
  const input=$('#tutorQuestion'),typing=$('#tutorTyping')
  if(input)input.disabled=true
  if(typing)typing.hidden=false
  const logEl=$('#tutorLog');if(logEl)logEl.scrollTop=logEl.scrollHeight
  let answer=memberAnswer(clean)
  if(!answer)try{
    const response=await fetch('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:clean,language:tutorLang,history:tutorHistory.slice(0,-1).slice(-4).map(m=>({...m,text:m.text.slice(0,480)}))}),signal:AbortSignal.timeout(30000)})
    let data={};try{data=await response.json()}catch{}
    if(response.ok&&typeof data.answer==='string'&&data.answer.trim())answer=data.answer.trim()
    else if(response.status===404||data.configured===false)answer=localTutorAnswer(clean)
    else answer=data.error||'NEXUS AI could not reach the server right now. Please try again.'
  }catch{answer=localTutorAnswer(clean)}
  tutorBusy=false;if(requester!==u){if(page==='tutor'){tutor();decorate()}return}
  tutorHistory.push({role:'assistant',text:answer});tutorHistory=tutorHistory.slice(-12)
  if(page!=='tutor')return;tutor();decorate();$('#tutorQuestion')?.focus({preventScroll:true})
}
function csv(){
  const rows=[['Date (UTC)','Session','Type','Skill','Change','Balance']]
  let n=10
  for(const e of ledger(s,u)){
    const title=offer(s,e.offer).title.replace(/^[=+@-]/,"'$&")
    rows.push([new Date(e.at).toISOString(),e.id,e.type,title,e.amount,n+=e.amount])
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}))
  a.download='SkillSwap-'+initial(u)+'-ledger.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
let leaderSort='overall'
function leaders(sortBy=leaderSort){
  leaderSort=sortBy||'overall'
  const modes=[
    ['overall','All criteria','Ranked by sessions taught → avg rating → reviews → credits earned → open slots'],
    ['rating','Top rated','Ranked by avg star rating → review count → sessions taught → credits earned'],
    ['credits','Credits earned','Ranked by teaching credits earned → sessions taught → avg rating'],
    ['slots','Open slots','Ranked by bookable open slots → active offers → avg rating → sessions taught']
  ]
  const activeMode=modes.find(([k])=>k===leaderSort)||modes[0]
  const ranked=WorkspaceLogic.rankMentors(s,people,{now:clock(),sortBy:activeMode[0]})
  modal(`<div class="eyebrow">LIVE LEADERBOARD · REAL-TIME EXCHANGE</div>
    <h2>Top mentors</h2>
    <p class="leaderRule">${esc(activeMode[2])}</p>
    <div class="leaderTabs" role="tablist" aria-label="Leaderboard ranking criteria">${modes.map(([k,label])=>`<button type="button" role="tab" aria-selected="${k===activeMode[0]}" class="${k===activeMode[0]?'primary':'ghost'}" data-leader-sort="${k}">${label}</button>`).join('')}</div>
    <div class="leaderList">${ranked.map(r=>{
      const medal=r.rank<=3?'top'+r.rank:''
      const rankLabel=r.tied?'T-'+r.rank:'#'+r.rank
      const ratingText=r.reviewCount?`★ ${r.avgRating.toFixed(1)} (${r.reviewCount})`:'New'
      const offersText=`${r.activeOffers} offer${r.activeOffers===1?'':'s'} · ${r.openSlots} open slot${r.openSlots===1?'':'s'}`
      return `<button type="button" class="leaderRow ${medal}" data-do="profile" data-id="${r.i}" aria-label="Rank ${r.rank}, ${esc(r.name)}, ${r.taught} taught, ${ratingText}, ${r.creditsEarned} credits earned">
        <span class="leaderRank ${medal}">${rankLabel}</span>
        ${avatar(r.i)}
        <span class="leaderInfo"><strong>${esc(r.name)}</strong><small>${offersText}</small></span>
        <span class="leaderMetrics"><b>${r.taught} taught</b><em class="leaderStar">${ratingText}</em><small>${r.creditsEarned} cr earned</small></span>
      </button>`
    }).join('')}</div>`)
  dlg.dataset.leaders='1'
}
function refresh(msg,undoFn=null){go(page,false);if(msg)message(msg,false,undoFn)}
function command(action,p,after){
  update(action,p,after)
}
document.addEventListener('click',event=>{
  const undoBtn=event.target.closest('[data-toast-undo]')
  if(undoBtn&&toastUndoFn){
    const fn=toastUndoFn;toastUndoFn=null
    clearTimeout(timer);$('aside').hidden=true
    fn()
    return
  }
  const leaderTab=event.target.closest('[data-leader-sort]')
  if(leaderTab){
    leaders(leaderTab.dataset.leaderSort)
    return
  }
  const tabBtn=event.target.closest('[data-auth-tab]')
  if(tabBtn){
    authTab=tabBtn.dataset.authTab==='login'?'login':'create'
    account();decorate()
    return
  }
  const togglePass=event.target.closest('[data-toggle-pass]')
  if(togglePass){
    const inp=togglePass.previousElementSibling
    if(inp){
      const show=inp.type==='password'
      inp.type=show?'text':'password'
      togglePass.textContent=show?'Hide':'Show'
      togglePass.setAttribute('aria-label',show?'Hide password':'Show password')
    }
    return
  }
  const demoBtn=event.target.closest('[data-demo-member]')
  if(demoBtn){
    selectedDemoIdx=Number(demoBtn.dataset.demoMember)
    const demoForm=$('#demoLoginForm')
    demoForm?.querySelectorAll('[data-demo-member]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.demoMember)===selectedDemoIdx)))
    const initBtn=demoForm?.querySelector('[data-face="initials"] .avatar')
    if(initBtn){initBtn.className='avatar c'+(selectedDemoIdx%6);initBtn.textContent=initial(selectedDemoIdx)}
    const enterBtn=$('#demoEnterBtn')
    if(enterBtn)enterBtn.textContent='Explore Demo as '+people[selectedDemoIdx]+' →'
    return
  }
  const el=event.target.closest('[data-do]')
  if(!el||saving)return
  const {do:action,id}=el.dataset
  switch(action){
    case 'close':dlg.close();break
    case 'nav':{
      const jump=el.classList.contains('soon')
      dlg.close();go(id)
      if(jump){view='Booked';sessions(id==='mentor');decorate()}
      break
    }
    case 'theme':themes();break
    case 'signout':leaveMember();break
    case 'prompt':go('tutor');$('#tutorQuestion').value=el.dataset.question||'';askTutor($('#tutorQuestion').value);break
    case 'ics':exportSession(s.sessions.find(b=>b.id===id));break
    case 'leaders':leaders();break
    case 'csv':csv();break
    case 'mode':mode=id;market();decorate();break
    case 'view':view=id;refresh();break
    case 'calendar':calendar=!calendar;day=dateKey((page==='mentor'?teaching():own()).filter(b=>b.status==='Booked'&&b.start>clock()).sort((a,b)=>a.start-b.start)[0]?.start||clock());refresh();break
    case 'day':day=id;refresh();break
    case 'clear':filter={};market();decorate();$('#q').focus({preventScroll:true});break
    case 'manage':manageTimes(offer(s,+id));break
    case 'withdraw':{
      const start=+el.dataset.start
      modal('<h2>Remove this time?</h2><p>'+esc(offer(s,+id).title)+' · '+dt(start)+'</p><div class="modalActions">'+btn('Keep time','manage',id,'ghost')+btn('Remove time','confirmWithdraw',id,'primary','data-start="'+start+'"')+'</div>')
      break
    }
    case 'confirmWithdraw':command('withdraw',{offer:+id,start:+el.dataset.start},()=>refresh('Time removed.'));break
    case 'profile':profile(+id);break
    case 'extend':extend(offer(s,+id));break
    case 'move':move(s.sessions.find(b=>b.id===id));break
    case 'save':command('save',{offer:+id,value:!saved(+id)},()=>refresh(saved(id)?'Skill saved.':'Removed from saved.'));break
    case 'book':book(offer(s,+id));break
    case 'archive':modal('<h2>Delete '+esc(offer(s,+id).title)+'?</h2><p>This offer will be removed from the marketplace. Past sessions and reviews stay in history. Offers with active bookings cannot be deleted.</p><div class="modalActions">'+btn('Keep offer','close','','ghost')+btn('Delete offer','confirmArchive',id,'primary')+'</div>');break
    case 'confirmArchive':command('archive',{offer:+id},o=>{if(typeof logActivity==='function')logActivity('offer','Deleted skill offer',o.title,o.title,'mentor');refresh('Offer deleted.')});break
    case 'create':create();break
    case 'remove':el.parentElement.remove();break
    case 'add':$('#error').hidden=true;$('#slots').insertAdjacentHTML('beforeend',newSlot());break
    case 'cancel':{
      const b=s.sessions.find(b=>b.id===id), amount=refund(b,clock())
      modal(`<h2>Cancel session?</h2><p>${esc(offer(s,b.offer).title)} · ${id}</p><p>Refund now: <strong>${amount} of ${b.cost} credit${b.cost===1?'':'s'}</strong>. At least 2 hours before start, all credits return. Later, half returns, rounded down.</p><div class="modalActions">${btn('Confirm cancellation','confirmCancel',id,'primary','data-amount="'+amount+'"')}${btn('Keep booking','close','','ghost')}</div>`);break
    }
    case 'confirmCancel':command('cancel',{id,expected:+el.dataset.amount},b=>{refresh('Cancelled · '+b.refund+(b.refund===1?' credit':' credits')+' refunded.')});break
    case 'complete':
      if(clock()<=s.sessions.find(b=>b.id===id).start)return message('Only the mentor can complete this booking after its start time.',true)
      command('complete',{id},b=>{refresh('Completed · '+b.cost+(b.cost===1?' credit':' credits')+' earned.')});break
    case 'reviews':showReviews(+id);break
    case 'rate':reviewForm(id);break
    case 'editBio':modal('<h2>About you</h2><form id="bioForm"><label>Skills and learning goals<textarea maxlength="250" name="bio" rows="5">'+esc(s.users[u].bio)+'</textarea></label><div class="modalActions"><button class="primary">Save profile</button>'+btn('Cancel','close','','ghost')+'</div></form>');break
    case 'help':if(s.live){modal('<h2>Member exchange</h2><p>Share an offer in Mentor Desk. Each member starts with 10 credits. Book up to three sessions, then leave one review per completed booking. Only the mentor can pay out a session after it starts.</p>');break}modal('<h2>How SkillSwap works</h2><p>Browse freely in Demo mode or sign in for a private member account. Everyone starts with 10 credits and every transaction reconciles in the Credit Wallet.</p><p>Book an open slot in Marketplace (max 3 active bookings, no self-booking, no overlaps). Cancel 2+ hours early for 100% refund or under 2 hours for 50% rounded down.</p><p>Switch to the mentor to mark a started session Completed in Mentor Desk so credits transfer, then leave one 1–5 star review.</p>');break
    case 'reset':modal('<h2>Reset all demo data?</h2><p>This replaces bookings, ratings, saved skills and offers for all demo members '+(shared?'on this server, including other connected browsers':'in this browser')+'.</p><div class="modalActions">'+btn('Reset everything','confirmReset','','primary')+btn('Cancel','close','','ghost')+'</div>');break
    case 'confirmReset':command('reset',{},()=>{u=0;sessionStorage.setItem(key+'user','0');localStorage.setItem(key+'user','0');go('market');message('Demo restored.')});break
  }
})
document.addEventListener('input',e=>{if(e.target.id==='q'){filter.q=e.target.value;results()}})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.id==='when'){filter.when=el.value;results()}
  if(el.id==='ledgerType'){ledgerMode=el.value;wallet();$('#ledgerType').focus({preventScroll:true})}
  if(el.closest('#booking'))quoteBooking()
  if(el.id==='fits'){filter.fits=el.checked;results()}
  if(el.id==='member'){window.speechSynthesis?.cancel();tutorHistory=[];u=el.selectedIndex;sessionStorage.setItem(key+'user',u);localStorage.setItem(key+'user',u);go(page);message('Viewing as '+people[u])}
  if(['category','level','sort'].includes(el.id)){filter[el.id]=el.selectedIndex?el.value:'';results()}
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const f=e.target, data=new FormData(f)
  if(f.id==='demoLoginForm'){
    u=selectedDemoIdx
    if(f.dataset.portrait==='initials')localStorage.removeItem('ss.demo.dp.'+u)
    else if(f.dataset.portrait)localStorage.setItem('ss.demo.dp.'+u,f.dataset.portrait)
    sessionStorage.setItem(key+'user',String(u))
    localStorage.setItem(key+'user',String(u))
    const dest=pendingRoute||'market'
    pendingRoute=''
    go(dest)
    message('Viewing Demo Workspace as '+people[u]+'.')
    return
  }
  if(f.id==='bioForm')return command('profile',{bio:data.get('bio')},()=>refresh('Profile saved.'))
  if(f.id==='reviewForm')return command('rate',{id:f.dataset.id,stars:Number(data.get('stars')),review:data.get('review')},()=>refresh('Review saved.'))
  if(f.id==='loginForm'||f.id==='registerForm'){
    const submit=f.querySelector('button[type="submit"],button:not([type])')
    if(submit)submit.disabled=true
    ;(async()=>{
      try{
        const username=data.get('username'),password=data.get('password')
        if(f.id==='registerForm'){
          if(password!==data.get('confirm'))throw Error('The passwords do not match.')
          await createAccount(username,password,f.dataset.portrait||'0')
          authTab='login'
          go('account')
          const uInput=$('#loginForm [name=username]')
          if(uInput)uInput.value=username
          $('#loginForm [name=password]')?.focus({preventScroll:true})
          message('Account created. Sign in with your password to open your private workspace.')
        }else{
          const authRes=await signIn(username,password)
          if(shared){
            const dest=pendingRoute||'dashboard';pendingRoute=''
            await enterMemberWorkspace(authRes,dest)
            return
          }
          const dest=pendingRoute||'dashboard';pendingRoute=''
          go(dest);message('Welcome back, '+currentAccount().username+'.')
        }
      }catch(error){message(error.message,true);if(submit)submit.disabled=false}
    })()
    return
  }
  if(f.id==='tutorForm'){
    const question=data.get('question')
    f.reset();askTutor(question)
    return
  }
  if(f.id==='booking')command('book',{offer:+f.dataset.offer,start:+data.get('start')},b=>{
    refresh();modal(`<div class="eyebrow">BOOKING CONFIRMED</div><h2>${b.id}</h2><p>${esc(offer(s,b.offer).title)} · ${dt(b.start)}</p><p>${b.cost} credit${b.cost===1?'':'s'} deducted · ${balance(s,u)} left</p><div class="modalActions">${btn('My sessions','nav','sessions','primary')}${btn('Close','close','','ghost')}</div>`)
  })
  if(f.id==='extend')command('extend',{offer:+f.dataset.offer,slots:data.getAll('slot').map(v=>new Date(v).getTime())},()=>refresh('New times published.'))
  if(f.id==='move')command('move',{id:f.dataset.booking,previous:+f.dataset.previous,start:+data.get('start')},b=>{day=dateKey(b.start);if(typeof logActivity==='function')logActivity('session','Rescheduled '+b.id,dt(b.start),offer(s,b.offer).title,'sessions');refresh('Moved '+b.id+' to '+dt(b.start)+'. Credits unchanged.')})
  if(f.id==='new')command('create',{title:data.get('title'),goal:data.get('goal'),category:data.get('Category'),level:data.get('Level'),duration:+data.get('Duration'),cost:+data.get('Credits'),slots:data.getAll('slot').map(v=>new Date(v).getTime())},o=>{if(typeof logActivity==='function')logActivity('offer','Published skill offer',o.title+' · '+credits(o.cost),o.title,'mentor');go('mentor');message('Skill published to the marketplace.')})
})
window.addEventListener('storage',e=>{
  if(e.key==='universeTheme'){
    applyTheme(e.newValue||'aurora')
    const themeBtn=$('[data-do="theme"]')
    if(themeBtn)themeBtn.innerHTML=icon(document.body.classList.contains('light')?'Moon':'Sun')
  }
  if(shared||e.key!==key)return
  receive(read())
})
let lastTick=clock()
function tick(){
  const now=clock()
  updateTime()
  if(dlg.open){
    const confirm=dlg.querySelector('[data-do="confirmCancel"]')
    if(confirm&&!confirm.disabled){
      const b=s.sessions.find(item=>item.id===confirm.dataset.id)
      if(b&&refund(b,now)!==Number(confirm.dataset.amount)){
        confirm.disabled=true
        dlg.querySelector('strong').textContent=refund(b,now)+' of '+credits(b.cost)
        message('The refund window changed. Close and reopen to confirm the new amount.',true)
      }
    }
    const moving=$('#move')
    if(moving&&Number(moving.dataset.previous)-now<2*hour&&!moving.querySelector('button').disabled){
      moving.querySelector('button').disabled=true
      message('The two-hour rescheduling window has closed.',true)
    }
    const form=$('#booking')
    if(form){
      const o=offer(s,+form.dataset.offer)
      for(const input of form.querySelectorAll('input:not(:disabled)')){
        if(+input.value<=now){
          input.disabled=true;input.checked=false
          input.nextElementSibling.textContent=dt(+input.value)+' · This slot has started.'
        }
      }
      quoteBooking()
      form.querySelector('button').disabled=!o.slots.some(t=>!reason(s,u,o,t,now))
    }
    return
  }
  const crossed=t=>t>=lastTick&&t<=now
  const changed=s.sessions.some(b=>b.status==='Booked'&&(crossed(b.start-2*hour)||crossed(b.start)||crossed(b.start+b.duration*60000)))||now<lastTick||dateKey(now)!==dateKey(lastTick)||s.offers.some(o=>o.slots.some(t=>t>=lastTick&&t<=now))
  lastTick=now
  if(!changed)return
  if(['dashboard'].includes(page)&&$('.numbers')){
    dashboard();decorate()
  }
  if(page==='market'){
    if(dateKey(now)!==marketDay){filter.when='';market();decorate()}
    else{results();const soon=$('.soon');if(soon)soon.outerHTML=upcoming()}
  }
  if(page==='mentor'||page==='sessions'){
    if(calendar&&day<dateKey(now))day=dateKey(now)
    sessions(page==='mentor');decorate()
  }
}
dlg.addEventListener('close',()=>{if(s)tick()})

function showBootShell(){
  document.body.classList.add('booting')
  main.innerHTML='<div class="bootShell" role="status" aria-live="polite"><img src="assets/mark.svg" width="44" alt=""><strong>Loading SkillSwap…</strong><span>Checking your session and workspace</span></div>'
}
async function boot(){
  applyTheme(localStorage.universeTheme||'aurora')
  showBootShell()
  try{
    s=shared?await startExchange():read();setNames(s)
    if(shared)subscribe()
    setInterval(tick,1000)
    const selected=Number(sessionStorage.getItem(key+'user')??localStorage.getItem(key+'user'))
    u=s.live?s.owner:people[selected]?selected:0
    if(!s.live)sessionStorage.setItem(key+'user',u)
    const validRoutes=['home','market','mentor','sessions','wallet','account','tutor','dashboard','lab','stream','activity']
    const route=location.hash.slice(1)
    const validRoute=validRoutes.includes(route)?route:'home'
    document.body.classList.remove('booting')
    go(validRoute)
    window.addEventListener('hashchange',()=>{
      const next=location.hash.slice(1)
      if(validRoutes.includes(next)&&next!==page)go(next)
    })
  }catch(err){
    document.body.classList.remove('booting')
    main.textContent='SkillSwap could not start. '+err.message+' Check the server and browser storage, then refresh.'
  }
}
boot()
