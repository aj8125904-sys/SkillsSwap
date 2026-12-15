'use strict'
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {seed,transact}=require('./engine.js')
const {createTutorHandler,createTranscribeHandler}=require('./tutor-handler.cjs')
const types={webp:'image/webp',html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2'}
function loadEnv(file){
  if(!fs.existsSync(file))return
  for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
    const match=line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/)
    if(match&&!Object.hasOwn(process.env,match[1]))process.env[match[1]]=match[2].replace(/^(['"])(.*)\1$/,'$2')
  }
}
function createServer(file,options={}){
  loadEnv(path.join(__dirname,'.env'))
  let fbConfig={}
  try{
    const cfgPath=path.join(__dirname,'firebase-applet-config.json')
    if(fs.existsSync(cfgPath))fbConfig=JSON.parse(fs.readFileSync(cfgPath,'utf8'))
  }catch{fbConfig={}}
  const projectId=options.projectId||process.env.FIREBASE_PROJECT_ID||fbConfig.projectId||''
  const members=require('./members.cjs').members(file?file+'.members.sqlite':null,{projectId,verifyGoogleToken:options.verifyGoogleToken})
  const tutorEnv=options.tutorEnv||process.env
  const tutor=createTutorHandler({env:tutorEnv,fetchImpl:options.tutorFetch,now:options.now})
  const transcribe=createTranscribeHandler({env:tutorEnv,audioAiFactory:options.audioAiFactory,now:options.now})
  let state=file&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):seed()
  require('./engine.js').labelExamples(state)
  state.revision??=0
  const listeners=new Set()
  function persist(next){
    if(!file)return
    fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600})
    fs.renameSync(file+'.tmp',file)
  }
  persist(state)
  const server=http.createServer(async(req,res)=>{
    const parsedUrl=new URL(req.url,'http://localhost')
    const uri=parsedUrl.pathname
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    const send=(code,data)=>{
      res.writeHead(code,{'Content-Type':'application/json'})
      res.end(JSON.stringify(data))
    }
    if(uri.startsWith('/members/'))return members.handle(req,res,send,uri.slice(9))
    if(req.method==='GET'&&uri==='/state')return send(200,{state,now:Date.now()})
    if(req.method==='GET'&&uri==='/events'){
      res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
      res.write('data: '+state.revision+'\n\n')
      listeners.add(res)
      res.on('close',()=>listeners.delete(res))
      return
    }
    if(uri==='/api/config')return send(200,{
      tutor:Boolean(tutorEnv.GEMINI_API_KEY||tutorEnv.OPENAI_API_KEY),
      transcribe:Boolean(tutorEnv.GEMINI_API_KEY),
      apiKey:process.env.FIREBASE_WEB_API_KEY||fbConfig.apiKey||'',
      authDomain:process.env.FIREBASE_AUTH_DOMAIN||fbConfig.authDomain||'',
      projectId:process.env.FIREBASE_PROJECT_ID||fbConfig.projectId||'',
      appId:process.env.FIREBASE_APP_ID||fbConfig.appId||'',
      firestoreDatabaseId:process.env.FIREBASE_DATABASE_ID||fbConfig.firestoreDatabaseId||'',
      storageBucket:process.env.FIREBASE_STORAGE_BUCKET||fbConfig.storageBucket||'',
      messagingSenderId:process.env.FIREBASE_MESSAGING_SENDER_ID||fbConfig.messagingSenderId||''
    })
    if(req.method==='GET'&&uri==='/api/youtube/oembed'){
      const id=String(parsedUrl.searchParams.get('videoId')||'').trim()
      if(!/^[\w-]{11}$/.test(id))return send(400,{error:'Invalid YouTube video ID.'})
      const controller=new AbortController()
      const timer=setTimeout(()=>controller.abort(),5000)
      try{
        const resp=await fetch('https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v='+encodeURIComponent(id)+'&format=json',{signal:controller.signal})
        if(!resp.ok)return send(404,{error:'Video details unavailable.'})
        const meta=await resp.json()
        return send(200,{title:String(meta.title||'').slice(0,140),author:String(meta.author_name||'').slice(0,80)})
      }catch{
        return send(502,{error:'Could not look up YouTube title right now.'})
      }finally{clearTimeout(timer)}
    }
    if(uri==='/api/tutor'){
      let body=''
      try{
        if(req.method==='POST'){
          req.setEncoding('utf8')
          for await(const part of req){body+=part;if(body.length>9000)return send(413,{error:'Please shorten that question and try again.'})}
        }
        const result=await tutor({method:req.method,headers:req.headers,body,ip:req.socket.remoteAddress||'unknown'})
        res.writeHead(result.status,result.headers)
        res.end(JSON.stringify(result.body))
      }catch{return send(400,{error:'I could not read that question. Please try again.'})}
      return
    }
    if(uri==='/api/transcribe'){
      let body=''
      try{
        if(req.method==='POST'){
          req.setEncoding('utf8')
          for await(const part of req){body+=part;if(body.length>5_200_000)return send(413,{error:'Audio clip is too long. Please record a shorter question.'})}
        }
        const result=await transcribe({method:req.method,headers:req.headers,body,ip:req.socket.remoteAddress||'unknown'})
        res.writeHead(result.status,result.headers)
        res.end(JSON.stringify(result.body))
      }catch{return send(400,{error:'Could not read audio clip.'})}
      return
    }
    if(req.method==='POST'&&uri==='/change'){
      const allowedHosts=[req.headers.host,String(req.headers['x-forwarded-host']||'').split(',')[0].trim()].filter(Boolean)
      const originOk=!req.headers.origin||allowedHosts.some(h=>req.headers.origin==='http://'+h||req.headers.origin==='https://'+h)
      const jsonOk=String(req.headers['content-type']||'').toLowerCase().startsWith('application/json')
      if(!jsonOk||!originOk)return send(403,{error:'Open the application directly.'})
      let body=''
      try{
        req.setEncoding('utf8')
        for await(const part of req){
          body+=part
          if(body.length>16384)return send(413,{error:'Please add fewer slots at a time.'})
        }
        const {u,action,data,generation,revision}=JSON.parse(body)
        if(generation!==(state.generation||0)||action==='reset'&&revision!==state.revision)return send(409,{error:'The schedule changed. Please review it first.'})
        // No await between validation and commit, so the next request sees the new seat count.
        const next=structuredClone(state)
        const result=transact(next,u,action,data)
        next.revision++
        try{persist(next)}catch{return send(503,{error:'Storage unavailable. Nothing was changed.'})}
        state=next
        send(200,{state,result,now:Date.now()})
        for(const stream of listeners)stream.write('data: '+state.revision+'\n\n')
      }catch(e){send(400,{error:e instanceof SyntaxError||e instanceof TypeError?'Invalid request.':e.message})}
      return
    }
    const name=uri==='/'?'index.html':uri.slice(1)
    if(req.method!=='GET'||! /^(index\.html|(style|universe)\.css|universe\.js|(engine|catalog|workspace-logic|app|sky|calendar|live|accounts)\.js|assets\/[\w.-]+\.(js|svg|woff2|webp))$/.test(name))return send(404,{error:'Unavailable'})
    fs.readFile(path.join(__dirname,name),(error,bytes)=>{
      if(error)return send(404,{error:'File missing'})
      res.setHeader('Content-Type',types[name.split('.').pop()])
      res.end(name==='index.html'?bytes.toString().replace('<html ','<html data-shared="true" '):bytes)
    })
  })
  const pulse=setInterval(()=>{for(const res of listeners)res.write(': ping\n\n')},15000)
  server.on('close',()=>{clearInterval(pulse);members.close()})
  return server
}
module.exports={createServer}
if(require.main===module){
  const port=Number(process.env.PORT||3000)
  const host=process.env.HOST||'0.0.0.0'
  const file=process.env.DB_FILE||path.join(__dirname,'.skillswap-exchange.json')
  createServer(file).listen(port,host,()=>console.log('Open http://'+host+':'+port+'/'))
}
