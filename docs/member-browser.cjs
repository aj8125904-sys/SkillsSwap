const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const server=require('../server.js').createServer(null)
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/'
 const b=await chromium.launch({channel:'chrome',args:['--disable-webgl']})
 try{
 const errors=[]
 async function user(name,w){
 const p=await b.newPage({viewport:{width:w,height:890},reducedMotion:'reduce'})
 p.setDefaultTimeout(5500);p.on('pageerror',e=>errors.push(e.message))
 const click=sel=>p.locator(sel+':visible').first().click(),act=k=>click('[data-do="'+k+'"]'),nav=k=>click('[data-do=nav][data-id="'+k+'"]')
 await p.goto(url+'#market')
 if(w===1280){await act('reviews');await p.waitForSelector('.review');await p.screenshot({path:'Reviews-qa.jpg'});await p.keyboard.press('Escape')}
 await nav('account')
 await p.fill('#registerForm [name=username]',name)
 for(const k of ['password','confirm'])await p.fill('#registerForm [name='+k+']','PasswordTest1!')
 await click('#registerForm button.primary');await p.waitForSelector('text=Account created.',{strict:false})
 await p.fill('#loginForm [name=password]','PasswordTest1!');await click('#loginForm button.primary');await p.waitForSelector('.accountDash')
 assert.equal(await p.locator('#member').count(),0)
 console.log(name,await p.innerText('.wallet'))
 return {p,click,act,nav}
 }
 const a=await user('MathTutor',1280),l=await user('CuriousCat',390)
 await a.act('editBio');await a.p.fill('#bioForm textarea','I teach matrices.');await a.click('#bioForm button')
 await a.nav('mentor');await a.act('create')
 await a.p.fill('#new [name=title]','Matrix practice')
 const t=new Date(Date.now()+24*3600000)
 await a.p.fill('[name=slot]',new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,16))
 await a.click('#new .primary');await a.p.waitForSelector('.card')
 await l.nav('market');await l.p.waitForSelector('.card',{timeout:9500});await l.act('profile');await l.p.waitForSelector('text=I teach matrices.');await l.p.keyboard.press('Escape')
 await l.act('book');await l.p.check('#booking input');await l.click('#booking button');await l.click('dialog [data-id=sessions]');await l.p.waitForSelector('[data-do=cancel]')
 await a.p.waitForSelector('.session.Booked',{timeout:9500});console.log('booking received')
 await l.nav('lab');await l.click('[data-id=tab-Notebook]');await l.p.fill('#notes','Study notes');await l.p.waitForTimeout(900)
 await l.p.reload();await l.click('[data-id=tab-Notebook]');assert.equal(await l.p.inputValue('#notes'),'Study notes')
 await l.nav('sessions');await l.act('cancel');await l.act('confirmCancel');await l.p.waitForSelector('.session.Cancelled')
 await l.nav('account');await l.act('signout');await l.p.waitForSelector('#registerForm');assert.ok(await l.p.locator('#member').count())
 console.log('study, cancellation and signout passed',errors)
 assert.deepEqual(errors,[])
 }finally{await b.close();server.closeAllConnections();server.close()}
})()
