'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {createTutorHandler,createTranscribeHandler}=require('./tutor-handler.cjs')
const headers={'content-type':'application/json',host:'skillswap.example',origin:'https://skillswap.example'}
const payload=(question='How do credits work?',history=[])=>JSON.stringify({question,history})
test('tutor rejects malformed requests and foreign origins',async()=>{
  const run=createTutorHandler({env:{}})
  assert.equal((await run({method:'GET',headers})).status,405)
  assert.equal((await run({method:'POST',headers:{...headers,'content-type':'text/plain'},body:'{}'})).status,415)
  assert.equal((await run({method:'POST',headers,body:'not json'})).status,400)
  assert.equal((await run({method:'POST',headers,body:payload('')})).status,400)
  assert.equal((await run({method:'POST',headers:{...headers,origin:'https://other.example'},body:payload()})).status,403)
  assert.equal((await run({method:'POST',headers:{'content-type':'application/json',host:'127.0.0.1:3000','x-forwarded-host':'preview.run.app',origin:'https://preview.run.app'},body:payload()})).status,503)
})
test('tutor gives a clear setup response when no server key is configured',async()=>{
  const run=createTutorHandler({env:{}})
  const result=await run({method:'POST',headers,body:payload()})
  assert.equal(result.status,503)
  assert.equal(result.body.configured,false)
  assert.match(result.body.error,/OPENAI_API_KEY/)
})
test('tutor sends bounded conversation to Responses API and returns its text',async()=>{
  let request
  const run=createTutorHandler({env:{OPENAI_API_KEY:'test-key',OPENAI_MODEL:'gpt-4.1-mini'},fetchImpl:async(url,options)=>{
    request={url,options}
    return{ok:true,status:200,json:async()=>({output:[{type:'message',content:[{type:'output_text',text:'Booking spends credits immediately.'}]}]})}
  }})
  const result=await run({method:'POST',headers,body:payload('How does booking work?',[{role:'user',text:'Hello'},{role:'assistant',text:'Hi there'}])})
  assert.equal(result.status,200)
  assert.equal(result.body.answer,'Booking spends credits immediately.')
  assert.equal(request.url,'https://api.openai.com/v1/responses')
  assert.equal(request.options.headers.Authorization,'Bearer test-key')
  const body=JSON.parse(request.options.body)
  assert.equal(body.model,'gpt-4.1-mini')
  assert.equal(body.max_output_tokens,360)
  assert.equal(body.store,false)
  assert.match(body.instructions,/2 hours/)
  assert.match(body.input,/Learner: Hello[\s\S]*Tutor: Hi there[\s\S]*Learner: How does booking work/)
})
test('tutor caps requests per client and resets the window',async()=>{
  let time=1000
  const run=createTutorHandler({env:{},limit:2,windowMs:10000,now:()=>time})
  assert.equal((await run({method:'POST',headers,body:payload(),ip:'client-1'})).status,503)
  assert.equal((await run({method:'POST',headers,body:payload(),ip:'client-1'})).status,503)
  assert.equal((await run({method:'POST',headers,body:payload(),ip:'client-1'})).status,429)
  time+=10001
  assert.equal((await run({method:'POST',headers,body:payload(),ip:'client-1'})).status,503)
})
test('tutor routes to Gemini Interactions API when GEMINI_API_KEY is configured',async()=>{
  let captured
  const run=createTutorHandler({
    env:{GEMINI_API_KEY:'gem-test-key'},
    geminiFactory:async key=>({
      interactions:{
        create:async req=>{
          captured={key,req}
          return {output_text:'Cancel 2+ hours early for 100% refund, or under 2 hours for 50% rounded down.'}
        }
      }
    })
  })
  const result=await run({method:'POST',headers,body:JSON.stringify({question:'Explain the 2-hour refund rule',language:'hi',history:[]})})
  assert.equal(result.status,200)
  assert.equal(result.body.provider,'gemini')
  assert.equal(captured.key,'gem-test-key')
  assert.equal(captured.req.model,'gemini-3.5-flash-lite')
  assert.match(captured.req.system_instruction,/Hindi/)
  assert.match(result.body.answer,/100% refund/)
})
test('transcribe validates audio payloads and routes to gemini-3.5-transcribe',async()=>{
  let captured
  const run=createTranscribeHandler({
    env:{GEMINI_API_KEY:'gem-audio-key'},
    audioAiFactory:async key=>({
      interactions:{
        create:async req=>{
          captured={key,req}
          return {outputs:[{type:'text',text:'Explain binary search in Python'}]}
        }
      }
    })
  })
  assert.equal((await run({method:'GET',headers})).status,405)
  assert.equal((await run({method:'POST',headers,body:JSON.stringify({audio:'',mimeType:'audio/webm'})})).status,400)
  assert.equal((await run({method:'POST',headers,body:JSON.stringify({audio:'QUJD',mimeType:'text/plain'})})).status,400)
  assert.equal((await run({method:'POST',headers:{...headers,origin:'https://evil.example'},body:JSON.stringify({audio:'QUJD',mimeType:'audio/webm'})})).status,403)
  const ok=await run({method:'POST',headers:{'content-type':'application/json',host:'127.0.0.1:3000','x-forwarded-host':'preview.run.app',origin:'https://preview.run.app'},body:JSON.stringify({audio:'QUJDREVGR0hJSktMTU5PUA==',mimeType:'audio/webm;codecs=opus',language:'en'})})
  assert.equal(ok.status,200)
  assert.equal(ok.body.text,'Explain binary search in Python')
  assert.equal(captured.key,'gem-audio-key')
  assert.equal(captured.req.model,'gemini-3.5-transcribe')
  assert.equal(captured.req.input[0].mime_type,'audio/webm')
})
test('Vercel function adapter returns the same JSON response contract',async()=>{
  const savedGemini=process.env.GEMINI_API_KEY, savedOpenai=process.env.OPENAI_API_KEY
  delete process.env.GEMINI_API_KEY; delete process.env.OPENAI_API_KEY
  try{
    const module=await import('./api/tutor.mjs')
    const request=new Request('https://skillswap.example/api/tutor',{method:'POST',headers:{'content-type':'application/json'},body:payload('What is a credit?')})
    const response=await module.default.fetch(request)
    assert.equal(response.status,503)
    assert.equal(response.headers.get('cache-control'),'no-store')
    assert.equal((await response.json()).configured,false)
  }finally{
    if(savedGemini!==undefined)process.env.GEMINI_API_KEY=savedGemini
    if(savedOpenai!==undefined)process.env.OPENAI_API_KEY=savedOpenai
  }
})
