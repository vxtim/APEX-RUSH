// qa/iu-smoke.cjs   Run with: node qa/iu-smoke.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium } = require('playwright')
const html = fs.readFileSync('arena/index.html', 'utf8')
const csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:; font-src data:; connect-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none'"
const errors = []
const sleep = n => new Promise(resolve => setTimeout(resolve, n))

// Test harness only. A real game must use the API injected by IU.
function harness(initial) {
  const values = new Map(Object.entries(initial)), handlers = new Map()
  const emit = (name, packet) => { for (const fn of handlers.get(name) || []) fn(packet) }
  const state = window.__qa = { emit, values, messages: [], writes: 0, joined: false }
  addEventListener('securitypolicyviolation', e => { state.blocked = e.violatedDirective })
  window.IUArena = {
    storage: {
      getItem: key => values.get(String(key)) ?? null,
      setItem(key, value) {
        key = String(key); value = String(value)
        if (values.get(key) === value) return
        values.set(key, value)
        const rev = ++state.writes
        queueMicrotask(() => emit('saved', { rev }))
      },
      removeItem: key => values.delete(String(key))
    },
    on(name, fn) {
      if (!handlers.has(name)) handlers.set(name, new Set())
      handlers.get(name).add(fn)
      return () => handlers.get(name).delete(fn)
    },
    join() { state.joined = true },
    send(packet) { state.messages.push(structuredClone(packet)) }
  }
}

async function openGame(browser, phone, saved = {}) {
  const viewport = phone ? {width:390,height:844} : {width:1280,height:720}
  const page = await browser.newPage({viewport, hasTouch:phone, isMobile:phone, serviceWorkers:'block'})
  page.setDefaultTimeout(10000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('dialog', d => { errors.push('dialog'); d.dismiss().catch(()=>{}) })
  await page.context().route('**/*', route => { errors.push('network'); return route.abort() })
  const data = JSON.stringify(saved).replaceAll('<', '\\u003c')
  const setup = '<meta http-equiv="Content-Security-Policy" content="'+csp+'"><script>('+harness+')('+data+')</script>'
  assert.match(html, /<head\b[^>]*>/i)
  const code = html.replace(/<head\b[^>]*>/i, head => head + setup)
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100dvh"></iframe>')
  const [frame] = await Promise.all([
    page.waitForEvent('framenavigated', { predicate: f => f.url()==='about:srcdoc' }),
    page.locator('iframe').evaluate((el, code) => { el.srcdoc = code }, code)
  ])
  await frame.waitForFunction(() => !!globalThis.IUArenaTest)
  assert.equal(await frame.evaluate(() => 'IUArenaDemo' in globalThis), false)
  const call = k => frame.evaluate(async key => await window.IUArenaTest[key](), k)
  const check = async () => {
    assert.equal(await frame.evaluate(() => window.__qa.blocked ?? ''), '')
    assert.ok(await frame.evaluate(() => document.documentElement.scrollWidth <= innerWidth+5))
    assert.deepEqual(errors, [])
  }
  async function start() {
    const button = frame.locator('[data-iu-start]').first()
    await button.waitFor()
    const before = await call('state')
    if (phone) await button.tap()
    else { await button.click(); await page.keyboard.press('ArrowRight') }
    await sleep(700)
    assert.notEqual(await call('state'), before)
    await check()
  }
  return {page, frame, call, check, start}
}

async function test(browser) {
  const a = await openGame(browser, false)
  await a.start()
  await a.call('save')
  await sleep(100)
  const expected = await a.call('progress')
  assert.ok(['string','number','boolean'].includes(typeof expected))
  const saved = await a.frame.evaluate(() => Object.fromEntries(window.__qa.values))
  assert.ok(Object.keys(saved).length > 0 && Object.keys(saved).length <= 128)
  assert.equal(typeof saved['progress.v1'], 'string')
  JSON.parse(saved['progress.v1'])
  assert.ok(Buffer.byteLength(JSON.stringify({rev:0,values:saved})) <= 524288)
  const again = await openGame(browser, true, saved)
  assert.equal(await again.call('progress'), expected)
  await again.check()
  await again.page.close()
  const b = await openGame(browser, true)
  await b.start()
  {
    for (const [client, self] of [[a,'a1234567'], [b,'b1234567']]) {
      await client.call('join')
      await client.frame.waitForFunction(() => window.__qa.joined)
      await client.frame.evaluate(self => window.__qa.emit('room', {self,players:[{id:'a1234567'},{id:'b1234567'}]}), self)
    }
    await sleep(100)
    const before = await b.call('received')
    const offset = await a.frame.evaluate(() => window.__qa.messages.length)
    await a.call('send')
    await sleep(100)
    const packets = await a.frame.evaluate(i => window.__qa.messages.slice(i), offset)
    assert.ok(packets.length > 0)
    for (const packet of packets) assert.ok(Buffer.byteLength(JSON.stringify(packet)) <= 4096)
    for (const data of packets)
      await b.frame.evaluate(data => window.__qa.emit('message', {from:'a1234567',data}), data)
    await sleep(100)
    assert.ok(await b.call('received') > before)
  }
  await a.check()
  await b.check()
}

;(async () => {
  assert.ok(Buffer.byteLength(html) <= 16*1024*1024)
  assert.match(html,/^\s*(?:<!doctype\s+html\s*>\s*)?<html[\s>]/i)
  assert.match(html,/<\/html>\s*$/i)
  assert.doesNotMatch(html,/<(?:form|iframe|object|embed|base)\b|<input\b[^>]*(?:password|name\s*=)/i)
  assert.doesNotMatch(html,/<script\b[^>]*\ssrc\s*=|<link\b[^>]*\shref\s*=/i)
  assert.doesNotMatch(html,/\b(?:WebSocket|XMLHttpRequest|RTCPeerConnection|indexedDB|sessionStorage|localStorage|serviceWorker|fetch|location|postMessage|eval)\b|\bnew\s+Function\b|\bimport\s*\(/)
  assert.match(html,/\bIUArenaTest\b/)
  const browser = await chromium.launch()
  const timeout = setTimeout(() => { console.error('TIMEOUT'); process.exit(1) }, 60000)
  try { await test(browser); console.log('OK · local simulation only') }
  finally { clearTimeout(timeout); await browser.close() }
})().catch(err => { console.error(err); process.exitCode = 1 })
