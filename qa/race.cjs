const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const raw=fs.readFileSync('arena/index.html','utf8')
const errors=[]
function sdk(seed){
 const events={}
 window.bus={seed,events,packets:[],joins:0}
 window.IUArena={
  storage:{getItem:()=>bus.seed,setItem(k,v){bus.seed=v;events.saved({rev:1})}},
  join(){bus.joins++},on(k,f){events[k]=f},send(p){bus.packets.push(structuredClone(p))}
 }
}
// Only accelerate elapsed physics steps. Steering and throttle feed the production drive function.
function instrumentation(){
 window.qa={
  positions:()=>Array.from({length:8},(_,i)=>{const c={};place(c,i,8);return [c.x,c.s].join(',')}),
  catalog:()=>tracks.length===150&&tracks.every(t=>t.name&&t.hazards.length&&t.points.length>3&&t.points.flat().every(Number.isFinite)),
  snapshot:()=>({state,trackId,lapCount,botLevel,selectedBots,muted,active:Garage.active,
   audio:audio?.ctx.state,lang:document.documentElement.lang,elapsed,clock,
   live:cars.filter(c=>!c.out).map(({s,x,v,nitro,steer})=>({s,x,v,nitro,steer}))}),
  lap(){
   for(let i=0;i<40000&&['count','race'].includes(state);i++){
    const target=botLane(player,1)
    const delta=target-player.x-player.vx*.19
    keys={ArrowUp:player.v<34,ArrowDown:player.v>37,ArrowLeft:delta<-.28,ArrowRight:delta>.28}
    update(.01)
   }
   keys={}
   draw()
   return {state,s:player.s,end,elapsed}
  },
  replay:()=>Garage.reward(1,1),
  step(n){for(let i=0;i<n;i++)update(.01);draw()}
 }
}
async function open(browser,phone=false,seed=null,local=false){
 const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:720},hasTouch:phone,isMobile:phone})
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await page.route('**/*',r=>{errors.push(r.request().url());return r.abort()})
 const html=raw.replace('<head>','<head>'+(local?'':'<script>('+sdk+')('+JSON.stringify(seed)+')</script>'))
 .replace('globalThis.IUArenaTest=',()=> ';('+instrumentation+')();\nglobalThis.IUArenaTest=')
 await page.setContent('<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh"></iframe>')
 await page.locator('iframe').evaluate((f,s)=>f.srcdoc=s,html)
 const f=page.frames()[1]
 await f.waitForFunction(()=>window.qa)
 const press=id=>phone?f.tap(id):f.click(id)
 return {page,f,press,snap:()=>f.evaluate(()=>qa.snapshot()),save:()=>f.evaluate(()=>bus.seed)}
}
async function solo(browser,phone){
 const a=await open(browser,phone)
 assert.ok(await a.f.evaluate(()=>qa.catalog()))
 await a.f.selectOption('#laps','1')
 await a.f.selectOption('#botCount','1')
 await a.f.selectOption('#botLevel','10')
 await a.press('#start')
 assert.equal((await a.snap()).state,'count')
 await a.f.waitForFunction(()=>qa.snapshot().state==='race')
 if(phone){
  const rect=await a.f.locator('[data-key=ArrowUp]').boundingBox()
  const session=await a.page.context().newCDPSession(a.page)
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+10,y:rect.y+10}]})
  await a.page.waitForTimeout(350)
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }else{await a.page.keyboard.down('w');await a.page.waitForTimeout(350);await a.page.keyboard.up('w')}
 const race=await a.snap()
 assert.equal(race.audio,'running')
 assert.equal(race.live.length,2)
 assert.ok(race.live[0].v>0)
 const finish=await a.f.evaluate(()=>qa.lap())
 console.log(phone?'touch':'desktop',finish)
 assert.equal(finish.state,'finish')
 const saved=await a.save()
 assert.equal(await a.f.evaluate(()=>qa.replay()),0)
 assert.equal(await a.save(),saved)
 await a.press('#menuHome')
 await a.press('#start')
 assert.equal((await a.snap()).state,'count')
 await a.press('#pause')
 assert.equal((await a.snap()).state,'paused')
 await a.press('#restart')
 assert.equal((await a.snap()).state,'count')
 await a.press('#raceHome')
 await a.press('#next')
 await a.press('#sound')
 await a.press('#garageOpen')
 const affordable=await a.f.evaluate(()=>[...document.querySelectorAll('[data-car]')].find(b=>b.textContent.includes('600 CR'))?.dataset.car)
 assert.ok(affordable)
 await a.press('[data-car="'+affordable+'"]')
 await a.press('#gPick')
 await a.press('#gPick')
 await a.press('#menuLanguage')
 await a.press('[data-lang=en]')
 const settings=await a.snap()
 assert.equal(settings.lang,'en')
 assert.ok(await a.f.evaluate(()=>qa.catalog()))
 assert.equal(settings.active,+affordable)
 assert.ok(settings.muted&&settings.trackId!==0)
 const again=await open(browser,phone,await a.save())
 const restored=await again.snap()
 for(const k of ['trackId','lapCount','selectedBots','botLevel','muted','active','lang'])assert.equal(restored[k],settings[k],k)
 await again.press('#garageOpen')
 await again.press('#gClose')
 await again.page.close();await a.page.close()
}
async function network(browser){
 const a=await open(browser),b=await open(browser,true),c=await open(browser)
 await c.press('#next')
 const clients=[a,b,c],ids=['a','b','c']
 const room=(x,list=ids)=>x.f.evaluate(([self,list])=>bus.events.room({self,players:list.map(id=>({id}))}),[ids[clients.indexOf(x)],list])
 const packets=x=>x.f.evaluate(()=>bus.packets.splice(0))
 const deliver=(x,from,batch)=>x.f.evaluate(([from,batch])=>{
  for(const data of batch)bus.events.message({from,data})
 },[from,batch])
 async function relay(){
  for(const x of clients){
   const batch=await packets(x)
   for(const p of batch)assert.ok(Buffer.byteLength(JSON.stringify(p))<=4096)
   for(const y of clients)if(y!==x)await deliver(y,ids[clients.indexOf(x)],batch)
  }
 }
 for(const x of clients){
  await x.f.selectOption('#laps','1')
  await x.press('#ffa')
  assert.equal(await x.f.evaluate(()=>{IUArenaTest.join();return bus.joins}),1)
  await room(x)
 }
 await a.page.waitForTimeout(350)
 await relay()
 await a.page.waitForTimeout(1000)
 await relay()
 for(const x of [a,b])assert.equal((await x.snap()).state,'count')
 assert.equal((await c.snap()).state,'search')
 await a.f.evaluate(()=>qa.step(310))
 await relay()
 await b.f.evaluate(()=>{
  for(const code of ['ArrowRight','ShiftLeft'])window.dispatchEvent(new KeyboardEvent('keydown',{code}))
  IUArenaTest.send()
 })
 await relay()
 await a.f.evaluate(()=>{qa.step(55);IUArenaTest.send()})
 await relay()
 for(const x of [a,b]){
  const racer=(await x.snap()).live[1]
  assert.ok(racer.nitro&&racer.steer>.2&&racer.v>0,JSON.stringify(racer))
 }
 await b.f.evaluate(()=>bus.events.offline())
 await room(a,['a','c'])
 await a.f.evaluate(()=>qa.step(150))
 await relay()
 assert.ok((await a.snap()).elapsed>(await b.snap()).elapsed+1)
 await room(a);await room(b)
 await a.f.evaluate(()=>IUArenaTest.send())
 await relay()
 const back=await b.snap()
 assert.equal(back.live.length,2)
 assert.ok(Math.abs(back.elapsed-(await a.snap()).elapsed)<1)
 await b.f.evaluate(()=>{for(const code of ['ArrowRight','ShiftLeft'])window.dispatchEvent(new KeyboardEvent('keyup',{code}))})
 await a.page.waitForTimeout(150)
 await relay()
 await a.f.evaluate(()=>{qa.step(60);qa.lap();IUArenaTest.send()})
 const finish=await packets(a)
 const last=finish.at(-1)
 assert.equal(last.winner,0)
 await deliver(b,'c',[last])
 assert.equal((await b.snap()).state,'race')
 await deliver(b,'a',finish)
 for(const x of [a,b])assert.equal((await x.snap()).state,'result')
 assert.equal(await a.f.innerText('#message'),await b.f.innerText('#message'))
 const before=await b.f.evaluate(()=>IUArenaTest.received())
 const balance=await b.save()
 await deliver(b,'a',[last,{...last,n:last.n+1}])
 assert.equal(await b.f.evaluate(()=>IUArenaTest.received()),before)
 assert.equal(await b.save(),balance)
 assert.equal((await c.snap()).state,'search')
 await b.press('#start')
 assert.equal((await b.snap()).state,'ready')
 for(const x of clients)await x.page.close()
 console.log('OK rooms, controls, reconnect, isolation, finish and replay')
}
async function test(browser){
 await network(browser)
 await solo(browser,false)
 await solo(browser,true)
 const invalid=await open(browser,false,JSON.stringify({version:1,practice:{track:'150',apexLaps:'11',apexBotLevel:'0',apexLanguage:'xx',muted:1}}))
 const restored=await invalid.snap()
 assert.deepEqual([restored.trackId,restored.lapCount,restored.botLevel,restored.lang,restored.muted],[0,5,1,'ru',false])
 await invalid.page.close()
 const local=await open(browser,false,null,true)
 assert.equal(new Set(await local.f.evaluate(()=>qa.positions())).size,8)
 assert.ok(await local.f.isHidden('#ffa'))
 await local.press('#start')
 assert.equal((await local.snap()).state,'count')
 await local.page.close()
 assert.deepEqual(errors,[])
}
;(async()=>{
 const browser=await chromium.launch({args:['--disable-webgl']})
 try{await test(browser);console.log('OK race')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
