'use strict'
const {DatabaseSync}=require('node:sqlite')
const {randomBytes,createHash,createVerify,timingSafeEqual,scrypt}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const {transact,available,balance}=require('./engine.js')
const digest=t=>createHash('sha256').update(t).digest('hex')
const ttl=7*86400000

// Cache Google's X.509 public certificates for Firebase ID token RS256 verification
const CERT_URL='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
let certCache={certs:null,expires:0}

function b64urlDecode(str){
 const pad=(4-(str.length%4))%4
 return Buffer.from(str.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat(pad),'base64')
}

async function fetchGoogleCerts(fetchImpl=globalThis.fetch){
 const now=Date.now()
 if(certCache.certs&&now<certCache.expires)return certCache.certs
 const res=await fetchImpl(CERT_URL)
 if(!res.ok)throw Error('Could not verify Google sign-in right now.')
 const certs=await res.json()
 const cc=res.headers?.get?.('cache-control')||''
 const m=cc.match(/max-age=(\d+)/i)
 const maxAge=m?Math.max(60,Math.min(86400,Number(m[1])))*1000:3600000
 certCache={certs,expires:now+maxAge}
 return certs
}

async function verifyFirebaseIdToken(idToken,projectId,{fetchImpl=globalThis.fetch,certs:overrideCerts,now=Date.now()}={}){
 if(typeof idToken!=='string'||!projectId)throw Error('Invalid sign-in token.')
 const parts=idToken.split('.')
 if(parts.length!==3)throw Error('Invalid sign-in token format.')
 let header,payload
 try{
  header=JSON.parse(b64urlDecode(parts[0]).toString('utf8'))
  payload=JSON.parse(b64urlDecode(parts[1]).toString('utf8'))
 }catch{throw Error('Malformed sign-in token.')}
 if(header.alg!=='RS256'||typeof header.kid!=='string')throw Error('Unsupported sign-in token algorithm.')
 const certs=overrideCerts||await fetchGoogleCerts(fetchImpl)
 const cert=certs[header.kid]
 if(!cert)throw Error('Unrecognized Google signing key.')
 const verifier=createVerify('RSA-SHA256')
 verifier.update(parts[0]+'.'+parts[1])
 verifier.end()
 const sig=b64urlDecode(parts[2])
 if(!verifier.verify(cert,sig))throw Error('Invalid sign-in token signature.')
 const nowSec=Math.floor(now/1000)
 const expectedIss='https://securetoken.google.com/'+projectId
 if(payload.aud!==projectId)throw Error('Sign-in token audience mismatch.')
 if(payload.iss!==expectedIss)throw Error('Sign-in token issuer mismatch.')
 if(typeof payload.sub!=='string'||!payload.sub||payload.sub.length>128)throw Error('Sign-in token missing subject.')
 if(!Number.isFinite(payload.exp)||payload.exp<=nowSec)throw Error('Sign-in token expired.')
 if(!Number.isFinite(payload.iat)||payload.iat>nowSec+300)throw Error('Sign-in token issued in the future.')
 return {
  uid:payload.sub,
  email:typeof payload.email==='string'?payload.email:'',
  emailVerified:Boolean(payload.email_verified),
  name:typeof payload.name==='string'?payload.name:'',
  picture:typeof payload.picture==='string'?payload.picture:''
 }
}

function sanitizeGoogleUsername(rawName,email,uid){
 const base=(rawName||(email?email.split('@')[0]:'')||'Learner').replace(/[^A-Za-z0-9_-]/g,'')
 let clean=/^[A-Za-z]/.test(base)?base:'G_'+base
 if(clean.length<3)clean=(clean+'Learner').slice(0,16)
 return clean.slice(0,16)
}

function validStudy(v){
 const str=x=>typeof x==='string', num=x=>Number.isFinite(x)&&x>=0
 const video=x=>str(x)&&/^[\w-]{11}$/.test(x)
 return v&&str(v.notes)&&(v.notesSavedAt===undefined||num(v.notesSavedAt))&&
  (v.code===undefined||str(v.code))&&
  (v.drawing===undefined||(str(v.drawing)&&/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(v.drawing)))&&
  (v.quiz===undefined||(num(v.quiz?.right)&&num(v.quiz.total)&&v.quiz.right<=v.quiz.total&&(v.quiz.index===undefined||num(v.quiz.index))))&&
  Array.isArray(v.decks)&&v.decks.every(d=>str(d?.title)&&Array.isArray(d.cards)&&
   d.cards.every(c=>str(c?.q)&&str(c.a)&&['reviews','due','interval'].every(k=>!(k in c)||num(c[k]))))&&
  (v.video===undefined||video(v.video))&&v.videos&&typeof v.videos==='object'&&!Array.isArray(v.videos)&&
  Object.entries(v.videos).every(([id,x])=>video(id)&&str(x?.notes)&&num(x.progress)&&x.progress<=100&&
   (x.position===undefined||num(x.position))&&
   (x.watchedSec===undefined||num(x.watchedSec))&&
   (x.completed===undefined||typeof x.completed==='boolean')&&
   (x.startedAt===undefined||num(x.startedAt)))&&
  (v.videoTitles===undefined||(typeof v.videoTitles==='object'&&!Array.isArray(v.videoTitles)&&
   Object.entries(v.videoTitles).every(([id,t])=>video(id)&&str(t)&&t.length<=160)))&&
  (v.history===undefined||(Array.isArray(v.history)&&v.history.length<=150&&
   v.history.every(h=>h&&str(h.id)&&h.id.length<=64&&str(h.type)&&h.type.length<=32&&str(h.title)&&h.title.length<=160&&
    (h.detail===undefined||(str(h.detail)&&h.detail.length<=240))&&
    (h.category===undefined||(str(h.category)&&h.category.length<=32))&&
    (h.skill===undefined||(str(h.skill)&&h.skill.length<=100))&&
    (h.route===undefined||(str(h.route)&&h.route.length<=48))&&
    num(h.at))))&&
  (v.dismissedIds===undefined||(Array.isArray(v.dismissedIds)&&v.dismissedIds.length<=500&&
   v.dismissedIds.every(x=>str(x)&&x.length<=96)))
}

function migrateUsersSchema(db){
 const cols=db.prepare('PRAGMA table_info(users)').all().map(c=>c.name)
 if(!cols.includes('google_uid'))db.exec('ALTER TABLE users ADD COLUMN google_uid TEXT')
 if(!cols.includes('email'))db.exec("ALTER TABLE users ADD COLUMN email TEXT DEFAULT ''")
 db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_uid ON users(google_uid) WHERE google_uid IS NOT NULL')
}

function members(file,options={}){
 const db=new DatabaseSync(file||':memory:')
 db.exec(`PRAGMA busy_timeout=4000;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT COLLATE NOCASE UNIQUE,salt TEXT,pass TEXT,picture TEXT,bio TEXT DEFAULT '',created INTEGER,google_uid TEXT,email TEXT DEFAULT '');
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner INTEGER,expires INTEGER);
 CREATE TABLE IF NOT EXISTS exchange(id INTEGER PRIMARY KEY,body TEXT);
 CREATE TABLE IF NOT EXISTS study(owner INTEGER PRIMARY KEY,version INTEGER,body TEXT);`)
 migrateUsersSchema(db)
 const sql=q=>db.prepare(q)
 const initial={live:true,offers:[],sessions:[],entries:[],saved:[],retained:0,next:1001,revision:0}
 sql('INSERT OR IGNORE INTO exchange VALUES(1,?)').run(JSON.stringify(initial))
 function transaction(fn){
  db.exec('BEGIN IMMEDIATE')
  try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}
 }
 function load(){
  const state=JSON.parse(sql('SELECT body FROM exchange').get().body)
  state.names=sql('SELECT name FROM users ORDER BY id').all().map(r=>r.name)
  return state
 }
 function store(s){const {names,...rest}=s;rest.revision=++s.revision;sql('UPDATE exchange SET body=? WHERE id=1').run(JSON.stringify(rest))}
 function snapshot(state,owner){
  const users=sql('SELECT name,bio,created FROM users ORDER BY id').all()
  const row=sql('SELECT name AS username,picture AS portrait,email,google_uid,created AS createdAt FROM users WHERE id=?').get(owner+1)
  const me=row?{username:row.username,portrait:row.portrait,email:row.email||'',provider:row.google_uid?'google':'password',createdAt:row.createdAt}:null
  const mine=b=>b.user===owner||b.mentor===owner
  const held=state.sessions.filter(b=>b.status==='Booked').reduce((n,b)=>n+b.cost,0)
  return {me,owner,users,live:true,names:state.names,revision:state.revision,retained:state.retained,held,
   total:state.names.reduce((n,_,i)=>n+balance(state,i),0),
   saved:state.saved.filter(k=>k.startsWith(owner+'-')),
   entries:state.entries.filter(e=>e.u===owner),
   offers:state.offers.map(o=>o.mentor===owner?o:{...o,slots:available(state,o,Date.now())}),
   sessions:state.sessions.filter(mine),
   reviews:state.sessions.filter(b=>b.stars).map(({user,mentor,offer,stars,review,ratedAt})=>({user,mentor,offer,stars,review,ratedAt})),
   counts:users.map((_,i)=>state.sessions.filter(b=>b.status==='Completed'&&b.mentor===i).length),
   earned:users.map((_,i)=>state.sessions.filter(b=>b.status==='Completed'&&b.mentor===i).reduce((sum,b)=>sum+b.cost,0))}
 }
 const limits=new Map()
 function checkRateLimit(ip,now){
  for(const [k,v] of limits)if(v.end<now)limits.delete(k)
  if(!limits.has(ip))limits.set(ip,{end:now+60000,n:0})
  return ++limits.get(ip).n<=20
 }
 async function handle(req,res,send,path){
  const cookie='ss_member_'+req.socket.localPort
  const cookieRaw=(req.headers.cookie||'').split('; ').find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||''
  const authHeader=String(req.headers.authorization||'')
  const bearerRaw=authHeader.startsWith('Bearer ')?authHeader.slice(7).trim():''
  const rawToken=bearerRaw||cookieRaw
  const key=digest(rawToken)
  const session=()=>rawToken?sql('SELECT owner FROM sessions WHERE token=? AND expires>?').get(key,Date.now())?.owner:undefined
  const forwardedProto=String(req.headers['x-forwarded-proto']||'').toLowerCase()
  const originHeader=String(req.headers.origin||'')
  const secure=Boolean(req.socket.encrypted||forwardedProto.includes('https')||originHeader.startsWith('https://'))
  const setCookie=t=>res.setHeader('Set-Cookie',cookie+'='+t+'; Path=/members; HttpOnly; SameSite='+(secure?'None; Secure; Partitioned':'Lax')+'; Max-Age='+(t?ttl/1000:0))
  const allowedHosts=[req.headers.host,String(req.headers['x-forwarded-host']||'').split(',')[0].trim()].filter(Boolean)
  const originAllowed=!originHeader||allowedHosts.some(h=>originHeader==='http://'+h||originHeader==='https://'+h)
  const isJson=String(req.headers['content-type']||'').toLowerCase().startsWith('application/json')
  try{
   let input={}
   if(req.method==='POST'){
    if(!isJson||!originAllowed)return send(403,{error:'Open SkillSwap directly.'})
    let raw='';req.setEncoding('utf8')
    for await(const chunk of req){raw+=chunk;if(raw.length>(path==='study'?810000:108000))return send(413,{error:'Data too large.'})}
    input=JSON.parse(raw)
   }else if(req.method!=='GET'||!['bootstrap','state','study'].includes(path))return send(405,{error:'Unsupported request.'})

   if(path==='google'){
    const ip=req.socket.remoteAddress,now=Date.now()
    if(!checkRateLimit(ip,now))return send(429,{error:'Too many attempts. Try again in a minute.'})
    const {idToken}=input
    if(typeof idToken!=='string'||idToken.length<20)return send(400,{error:'Invalid sign-in token.'})
    const verifier=options.verifyGoogleToken||(t=>verifyFirebaseIdToken(t,options.projectId))
    let claims
    try{claims=await verifier(idToken)}catch(e){return send(401,{error:e.message||'Google sign-in token could not be verified.'})}
    if(!claims?.uid)return send(401,{error:'Google sign-in token could not be verified.'})
    const safePic=typeof claims.picture==='string'&&/^https:\/\//.test(claims.picture)&&claims.picture.length<=600?claims.picture:'0'
    const token=randomBytes(32).toString('hex')
    const out=transaction(()=>{
     let user=sql('SELECT * FROM users WHERE google_uid=?').get(claims.uid)
     if(!user){
      const base=sanitizeGoogleUsername(claims.name,claims.email,claims.uid)
      let candidate=base, suffix=1
      while(sql('SELECT id FROM users WHERE name=?').get(candidate)){
       candidate=base.slice(0,15)+'_'+suffix++
      }
      sql('INSERT INTO users(name,salt,pass,picture,created,google_uid,email) VALUES(?,?,?,?,?,?,?)').run(candidate,'','',safePic,now,claims.uid,claims.email||'')
      user=sql('SELECT * FROM users WHERE google_uid=?').get(claims.uid)
      store(load())
     }else{
      sql('UPDATE users SET email=?, picture=? WHERE id=?').run(claims.email||user.email||'',safePic!=='0'?safePic:user.picture,user.id)
     }
     sql('DELETE FROM sessions WHERE token=? OR expires<=?').run(key,now)
     sql('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),user.id-1,now+ttl)
     const state=load()
     return {signedIn:true,provider:'google',owner:user.id-1,username:user.name,sessionToken:token,state:snapshot(state,user.id-1),now}
    })
    setCookie(token)
    return send(200,out)
   }

   if(path==='register'||path==='login'){
    const ip=req.socket.remoteAddress,now=Date.now()
    if(!checkRateLimit(ip,now))return send(429,{error:'Too many attempts. Try again in a minute.'})
    const {username,password,portrait}=input
    if(typeof username!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{2,19}$/.test(username)||typeof password!=='string'||!/^\S{8,64}$/.test(password)||!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/[0-9]/.test(password)||!/[\W_]/.test(password))return send(400,{error:'Use a valid username and an 8–64 character password with upper and lower case, a digit and a symbol.'})
    if(portrait!==undefined&&(typeof portrait!=='string'||portrait.length>95000||!/^([0-7]|data:image\/jpeg;base64,[A-Za-z0-9+/]+=*)$/.test(portrait)))return send(400,{error:'Invalid profile picture.'})
    const user=sql('SELECT * FROM users WHERE name=?').get(username)
    const salt=user?.salt||randomBytes(16).toString('hex')
    const hash=await derive(password,salt,64)
    if(path==='register'){
     if(user||sql('SELECT id FROM users WHERE name=?').get(username))return send(409,{error:'That username is taken.'})
     transaction(()=>{
      sql('INSERT INTO users(name,salt,pass,picture,created) VALUES(?,?,?,?,?)').run(username,salt,hash.toString('hex'),portrait||'0',now)
      store(load())
     })
     return send(201,{created:true})
    }
    if(!user||!user.pass||user.pass.length!==128||!timingSafeEqual(hash,Buffer.from(user.pass,'hex')))return send(401,{error:'Incorrect username or password.'})
    const token=randomBytes(32).toString('hex')
    const out=transaction(()=>{
     if(portrait!==undefined)sql('UPDATE users SET picture=? WHERE id=?').run(portrait,user.id)
     sql('DELETE FROM sessions WHERE token=? OR expires<=?').run(key,now)
     sql('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),user.id-1,now+ttl)
     const state=load()
     return {signedIn:true,provider:'password',owner:user.id-1,username:user.name,sessionToken:token,state:snapshot(state,user.id-1),now}
    })
    setCookie(token);return send(200,out)
   }
   if(path==='logout'){sql('DELETE FROM sessions WHERE token=?').run(key);setCookie('');return send(200,{ok:true})}
   const owner=session()
   if(path==='bootstrap'&&owner===undefined)return send(200,{state:null})
   if(owner===undefined)return send(401,{error:'Sign in to continue.'})
   if(path==='state'||path==='bootstrap'){
    const state=load()
    if(req.headers['if-none-match']==='"'+owner+'-'+state.revision+'"'){res.writeHead(304);return res.end()}
    return send(200,{state:snapshot(state,owner),now:Date.now()})
   }
   if(input.owner!==owner&&req.method==='POST')return send(409,{error:'Account changed. Reload before continuing.'})
   if(path==='change'){
    const output=transaction(()=>{
     const state=load()
     if(!['create','save','archive','extend','withdraw','move','book','cancel','complete','rate','profile'].includes(input.action))throw Error('Action not available.')
     let result
     if(input.action==='profile'){
      const bio=input.data?.bio
      if(typeof bio!=='string'||bio.length>250)throw Error('Use up to 250 characters.')
      sql('UPDATE users SET bio=? WHERE id=?').run(bio.trim(),owner+1)
     }else result=transact(state,owner,input.action,input.data)
     store(state)
     return {state:snapshot(state,owner),result,now:Date.now()}
    })
    return send(200,output)
   }
   if(path==='study'){
    const row=sql('SELECT * FROM study WHERE owner=?').get(owner)
    if(req.method==='GET')return send(200,{owner,version:row?.version||0,value:row?JSON.parse(row.body):null})
    if(input.version!==(row?.version||0))return send(409,{error:'Study work changed elsewhere. Reload to use the latest copy.'})
    if(!validStudy(input.value))throw Error('Invalid study data.')
    sql('INSERT OR REPLACE INTO study VALUES(?,?,?)').run(owner,input.version+1,JSON.stringify(input.value))
    return send(200,{version:input.version+1})
   }
   send(404,{error:'Unavailable.'})
  }catch(e){send(400,{error:e.code||e instanceof TypeError||e instanceof SyntaxError?'Could not save. Check your input.':e.message})}
 }
 return {handle,close:()=>db.close()}
}
module.exports={members,verifyFirebaseIdToken,migrateUsersSchema,validStudy}
