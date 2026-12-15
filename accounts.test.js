'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {webcrypto}=require('node:crypto')
const source=fs.readFileSync(require.resolve('./accounts.js'),'utf8')+'\nglobalThis.testAccounts=Accounts'
function browser(){
  const makeStore=()=>{const values=new Map();return{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)}}
  const localStorage=makeStore(),context={crypto:webcrypto,TextEncoder,localStorage,sessionStorage:makeStore(),Date}
  vm.runInNewContext(source,context)
  return {accounts:context.testAccounts,localStorage}
}
test('password policy accepts a strong password and rejects weak or spaced values',()=>{
  const {accounts:a}=browser()
  assert.equal(a.validPassword('CorrectHorse7!'),true)
  assert.equal(a.validPassword('Swap@202'),true)
  for(const value of ['Sh0rt!a','alllowercase7!','ALLUPPERCASE7!','NoNumberHere!','NoSymbol1234','Space Has7!Here'])assert.equal(a.validPassword(value),false,value)
  assert.equal(a.validName('Learner_7'),true)
  for(const value of ['ab','7starter','name with spaces'])assert.equal(a.validName(value),false,value)
})
test('account creation stores only a salted hash and requires a separate sign-in',async()=>{
  const {accounts:a,localStorage}=browser()
  const created=await a.create('Learner_7','CorrectHorse7!')
  assert.equal(created.username,'Learner_7')
  assert.equal(a.current(),null)
  const stored=JSON.parse(localStorage.getItem('skillswap.accounts.v1'))[0]
  assert.notEqual(stored.hash,'CorrectHorse7!')
  assert.notEqual(stored.salt,stored.hash)
  assert.equal(JSON.stringify(stored).includes('CorrectHorse7!'),false)
})
test('sign-in checks password, ignores case for username and rejects duplicates',async()=>{
  const {accounts:a}=browser()
  await a.create('Learner_7','CorrectHorse7!')
  a.signOut()
  await assert.rejects(a.signIn('learner_7','IncorrectHorse7!'),/incorrect/)
  assert.equal((await a.signIn('LEARNER_7','CorrectHorse7!')).username,'Learner_7')
  await assert.rejects(a.create('learner_7','AnotherGood8@'),/already exists/)
})
test('unregistered users are blocked and photos change only with a correct password',async()=>{
 const {accounts:a}=browser()
 await assert.rejects(a.signIn('NewUser','CorrectHorse7!'),/incorrect/)
 await a.create('NewUser','CorrectHorse7!','4')
 await assert.rejects(a.signIn('NewUser','WrongPassword8!','2'),/incorrect/)
 await a.signIn('NewUser','CorrectHorse7!')
 assert.equal(a.current().portrait,'4')
 a.signOut()
 await a.signIn('NewUser','CorrectHorse7!','2')
 assert.equal(a.current().portrait,'2')
})
