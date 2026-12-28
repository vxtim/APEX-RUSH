// node qa/demo.cjs [empty-output-directory]
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve('arena/index.html')).href
const output=process.argv[2]
const beats=[5,10,10,10,10,10,10,5]
const acts=[0,0,1,1,2,2,3,3]

async function test(browser){
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.url()!==url)errors.push(r.url())})
 await page.addInitScript(()=>{
  globalThis.IUArenaRecording=true
  globalThis.calls=[]
  globalThis.requestAnimationFrame=()=>calls.push('animation')
  Object.defineProperty(globalThis,'IUArena',{get(){calls.push('sdk')}})
  for(const op of ['getItem','setItem','removeItem','clear']){
   Storage.prototype[op]=()=>calls.push(op)
  }
 })
 await page.goto(url,{timeout:5000})
 const meta=await page.evaluate(()=>{
  const {bpm,music,scenes}=IUArenaDemo
  return {bpm,music,scenes,ms:performance.now()}
 })
 assert.ok(meta.ms<5000)
 assert.equal(meta.bpm,150)
 assert.ok(typeof meta.music==='string'&&meta.music.length)
 assert.equal(meta.scenes.length,8)
 console.log('Registered in',Math.round(meta.ms),'ms')
 if(output){
  fs.mkdirSync(output,{recursive:true})
  assert.equal(fs.readdirSync(output).length,0,'Use an empty frame directory')
  await page.exposeFunction('saveFrame',(i,data)=>{
   const name=String(i).padStart(4,'0')+'.png'
   fs.writeFileSync(path.join(output,name),Buffer.from(data.split(',')[1],'base64'),{flag:'wx'})
  })
 }
 const reference=[]
 for(let pass=0;pass<2;pass++){
  let total=0,start=0
  for(const [i,scene] of meta.scenes.entries()){
   assert.match(scene.tag,/^[a-z0-9-]{1,28}$/)
   assert.equal(scene.act,acts[i])
   assert.equal(scene.beats,beats[i])
   assert.ok(scene.action.trim())
   assert.deepEqual(scene.cues,i===0?[[1,'hit']]:[])
   total+=scene.beats
   const end=Math.round(total*1800/meta.bpm)
   const hashes=await page.evaluate(async({i,start,end,save})=>{
    const hashes=[]
    for(let f=0;f<end-start;f++){
     const c=await IUArenaDemo.draw(i,f,end-start)
     if(!(c instanceof HTMLCanvasElement)||c.width!==1280||c.height!==720)throw Error('Canvas')
     const g=c.getContext('2d')
     if(g.getContextAttributes().alpha)throw Error('Transparent context')
     const pixels=g.getImageData(0,0,1280,720).data
     const digest=await crypto.subtle.digest('SHA-256',pixels)
     hashes.push(Array.from(new Uint8Array(digest)).join('.'))
     if(save)await saveFrame(start+f,c.toDataURL())
    }
    const gl=document.getElementById('view').getContext('webgl2')
    if(!gl||gl.isContextLost()||gl.getError())throw Error('WebGL2')
    return hashes
   },{i,start,end,save:!!output&&!pass})
   if(pass===0)reference.push(...hashes)
   else for(const [f,hash] of hashes.entries())assert.equal(hash,reference[start+f],'Frame '+(start+f))
   assert.deepEqual(await page.evaluate(()=>calls),[])
   assert.deepEqual(errors,[])
   console.log(pass+1,scene.tag,start,end-1)
   start=end
  }
  assert.equal(start,840)
 }
 assert.equal(new Set(reference).size,840)
 console.log('OK · 2 × 840 distinct frames, identical RGBA hashes, no SDK, storage, network or RAF')
}

;(async()=>{
 const args=process.platform==='win32'?['--use-angle=d3d11','--enable-gpu']:['--enable-unsafe-swiftshader']
 const browser=await chromium.launch({args})
 try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
