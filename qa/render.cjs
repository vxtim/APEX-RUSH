const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:640,height:400}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // Exercise the accelerated code path even on a machine with only software GL.
  const html=fs.readFileSync('arena/index.html','utf8')
  const forced=html.replace('const accelerated=recording||','const accelerated=true||')
  assert.notEqual(forced,html,'WebGL switch missing')
  await page.setContent(forced)
  await page.waitForFunction(()=>window.IUArenaTest)
  await page.click('#start')
  await page.waitForFunction(()=>IUArenaTest.state()==='race')
  assert.ok(await page.evaluate(()=>document.querySelector('#view').getContext('webgl2')?.getError()===0))
  assert.deepEqual(errors,[])
  console.log('OK WebGL2')
  await page.close()
  if(process.argv.includes('--pages')){
   const site=await browser.newPage()
   const response=await site.goto('https://vxtim.github.io/APEX-RUSH/')
   assert.ok(response.ok())
   await site.waitForSelector('#authForm')
   assert.ok(await site.isHidden('main'))
   assert.equal((await response.text()).replaceAll('\r',''),fs.readFileSync('index.html','utf8').replaceAll('\r',''))
   console.log('OK original Pages')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1})
