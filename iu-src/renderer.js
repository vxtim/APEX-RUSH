const accelerated=recording||(()=>{
 const probe=document.createElement('canvas')
 const gl=probe.getContext('webgl2',{failIfMajorPerformanceCaveat:true})||probe.getContext('webgl',{failIfMajorPerformanceCaveat:true})
 if(!gl)return false
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 const software=info&&/swiftshader|llvmpipe|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 gl.getExtension('WEBGL_lose_context')?.loseContext()
 return !software
})()
function makeRenderer(options){
 const {canvas}=options
 if(accelerated)return new T.WebGLRenderer(options)
 const g=canvas.getContext('2d')
 const color=n=>'#'+n.toString(16).padStart(6,'0')
 // Project the garage model with its actual zoom, paint and body kit.
 function preview(scene,lens){
  scene.updateMatrixWorld()
  lens.updateMatrixWorld()
  const faces=[]
  scene.traverseVisible(o=>{
   if(!o.isMesh||!o.material.color)return
   const {index,attributes:{position}}=o.geometry
   const pts=Array.from({length:position.count},(_,i)=>V().fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).project(lens))
   for(let i=0;i<(index?.count??pts.length);i+=3){
    const tri=[0,1,2].map(k=>pts[index?index.getX(i+k):i+k])
    if(tri.some(p=>Math.abs(p.z)>1))continue
    faces.push([tri.reduce((n,p)=>n+p.z,0),tri,o.material.color.getStyle()])
   }
  })
  for(const [,tri,fill] of faces.sort((a,b)=>b[0]-a[0])){
   g.beginPath()
   for(const p of tri)g.lineTo((1+p.x)*canvas.width/2,(1-p.y)*canvas.height/2)
   g.fillStyle=fill;g.fill()
  }
 }
 function road(){
  const w=canvas.width,h=canvas.height,scale=Math.min(w/26,h/37),dir=keys.F5?-1:1
  const horizon=h*.32,base=h*.74
  const sky=g.createLinearGradient(0,0,0,horizon)
  sky.addColorStop(0,'#12224c');sky.addColorStop(1,color(track.fog))
  g.fillStyle=sky;g.fillRect(0,0,w,horizon+1)
  g.fillStyle=color(track.body);g.fillRect(0,horizon,w,h)
  const origin=frame(player.s)
  function project(d,x){
   const k=13/(13+d),bend=point(player.s+d*dir).sub(origin.p).dot(origin.right)
   return [w/2+dir*(x+bend-player.x*.7)*scale*k,horizon+(base-horizon)*k,k*scale]
  }
  for(let d=155;d>=-6;d--){
   const [x,y,k]=project(d,0),[u,v,l]=project(d+1,0)
   for(const [offset,r,c] of [[0,12,Math.floor((player.s+dir*d)/4)%2?'#fff':'#ff4848'],[0,11,'#293041'],[-4,.09,'white'],[4,.09,'white']]){
    if(r<1&&Math.floor((player.s+dir*d)/6)%2)continue
    g.fillStyle=c;g.beginPath()
    g.moveTo(x+(offset-r)*k,y+1);g.lineTo(x+(offset+r)*k,y+1)
    g.lineTo(u+(offset+r)*l,v);g.lineTo(u+(offset-r)*l,v);g.fill()
   }
  }
  const items=[]
  for(const a of hazards){
   const d=wrap((a.s-player.s)*dir/lengthM)*lengthM
   if(d<150&&!isClear(a,elapsed))items.push({d,x:hazardX(a,elapsed),width:a.width,fill:a.pad?a.kind==='ice'?'#cef':'#0fd':'#ff542b',pad:a.pad})
  }
  for(const c of cars){
   const d=(c.s-player.s)*dir
   if(!c.out&&!c.respawnAt&&d>=-4&&d<150)items.push({d,x:c.x,width:2.2,fill:c.paint.color.getStyle(),c})
  }
  for(const a of items.sort((a,b)=>b.d-a.d)){
   const [x,y,k]=project(a.d,a.x)
   g.save();g.translate(x,y);g.scale(k,k);g.fillStyle=a.fill
   g.fillRect(-a.width/2,-(a.pad?.2:1.45),a.width,a.pad?.2:1.45)
   g.fillStyle=a.c?'#132139':'#fff';g.fillRect(-a.width*.4,a.pad?-.15:-1.26,a.width*.8,a.pad?.1:.45)
   if(a.c)for(const side of [-1,1]){
    g.fillStyle=a.c.nitro?'#00ffff':'#ff3040';g.fillRect(side*.76-.23,-.55,.46,a.c.nitro?1.7:.25)
   }
   g.restore()
  }
 }
 return {setPixelRatio(){},setSize(w,h){canvas.width=w;canvas.height=h},
  render(s,lens){if(options.alpha)preview(s,lens);else road()},dispose(){}}
}
