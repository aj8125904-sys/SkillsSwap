'use strict'
const Accounts = (() => {
  const recordsKey = 'skillswap.accounts.v1'
  const sessionKey = 'skillswap.account.session.v1'
  const rounds = 210000
  const encoder = new TextEncoder()
  const validName = value => /^[A-Za-z][A-Za-z0-9_-]{2,19}$/.test(value)
  const validPassword = value => value.length >= 8 && value.length <= 64 &&
    /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) &&
    /[^A-Za-z0-9\s]/.test(value) && !/\s/.test(value)
  const read = () => {
    try {
      const records = JSON.parse(localStorage.getItem(recordsKey) || '[]')
      return Array.isArray(records) ? records.filter(record => record && typeof record.username === 'string' &&
        /^[0-9a-f]{32}$/.test(record.salt) && /^[0-9a-f]{64}$/.test(record.hash) && record.rounds === rounds) : []
    } catch { return [] }
  }
  const hex = bytes => [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('')
  async function digest(password, salt) {
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
    return crypto.subtle.deriveBits({name: 'PBKDF2', salt, iterations: rounds, hash: 'SHA-256'}, key, 256)
  }
  function safe() {
    if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) throw Error('Secure password storage needs HTTPS or localhost.')
  }
  function picture(value){
    if(typeof value!=='string'||value.length>95000||!(/^[0-7]$/.test(value)||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value)))throw Error('Choose a valid avatar or a smaller picture.')
    return value
  }
  async function create(username, password, portrait='0') {
    safe()
    const name = String(username || '').trim()
    if (!validName(name)) throw Error('Username: 3–20 letters, numbers, _ or -, starting with a letter.')
    if (!validPassword(String(password ?? ''))) throw Error('Password needs 8+ characters, uppercase, lowercase, a number and a symbol, with no spaces.')
    const records = read(), normalized = name.toLowerCase()
    if (records.some(record => record.username.toLowerCase() === normalized)) throw Error('That username already exists in this browser.')
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const hash = await digest(password, salt)
    const record = {username: name, portrait:picture(portrait), salt: hex(salt), hash: hex(hash), rounds, createdAt: Date.now()}
    records.push(record)
    localStorage.setItem(recordsKey, JSON.stringify(records))
    return {username: name, createdAt: record.createdAt}
  }
  async function signIn(username, password, portrait) {
    safe()
    const normalized = String(username || '').trim().toLowerCase()
    const record = read().find(item => item.username.toLowerCase() === normalized)
    if (!record || !validPassword(String(password ?? ''))) throw Error('Username or password is incorrect.')
    const salt = Uint8Array.from(record.salt.match(/.{2}/g).map(byte => parseInt(byte, 16)))
    const candidate = new Uint8Array(await digest(password, salt))
    const expected = Uint8Array.from(record.hash.match(/.{2}/g).map(byte => parseInt(byte, 16)))
    let difference = candidate.length ^ expected.length
    for (let i = 0; i < Math.min(candidate.length, expected.length); i++) difference |= candidate[i] ^ expected[i]
    if (difference) throw Error('Username or password is incorrect.')
    if(portrait!==undefined){
      const records=read()
      const match=records.find(r=>r.username.toLowerCase()===normalized)
      if(!match||match.hash!==record.hash)throw Error('Account changed. Try again.')
      match.portrait=picture(portrait)
      localStorage.setItem(recordsKey,JSON.stringify(records))
    }
    sessionStorage.setItem(sessionKey, normalized)
    return {username: record.username, createdAt: record.createdAt}
  }
  function current() {
    const name = sessionStorage.getItem(sessionKey)
    if (!name) return null
    const record = read().find(item => item.username.toLowerCase() === name)
    return record ? {username: record.username, portrait:record.portrait||"0", createdAt: record.createdAt} : null
  }
  function signOut() { sessionStorage.removeItem(sessionKey) }
  return {create, signIn, signOut, current, validName, validPassword}
})()
