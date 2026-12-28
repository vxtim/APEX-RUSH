// Each act is a continuous excerpt. Only the opening grid and race clock
// are staged. Both drivers then use the game's throttle, steering and collisions.
if(recording)return makeRecording()

function makeRecording(){
 // Course materials are cached across races. Their creation order changes
 // on reload, so break depth ties by mesh order instead of material ID.
 renderer.setOpaqueSort((a,b)=>a.id-b.id)
 const canvas=document.createElement('canvas')
 canvas.width=1280
 canvas.height=720
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 let act=-1,index
 function grid(c,s,x,v){
  Object.assign(c,{s,x,v,gear:3,rpm:gears[3]*v,throttle:1,out:false,input:{}})
 }
 function start(n){
  act=n
  index=-1
  seed=150+n
  selectedBots=1
  lapCount=1
  const id=n<2?12:1
  if(trackId!==id)loadTrack(id)
  else reset()
  Garage.select(n<2?0:16)
  state='race'
  camera.fov=61
  const rival=cars[1]
  rival.out=true
  if(n===0){
   grid(player,2122,1.4,38)
   // The head clears the roof at the trailing edge of the collision zone.
   elapsed=53.56
  }else if(n===1){
   grid(player,2335,2.3,30)
   grid(rival,2381,8.7,33)
   elapsed=63.64
  }else if(n===2){
   grid(player,992,-5,34)
   elapsed=26
  }else{
   grid(player,end-270.45,0,34)
   grid(rival,end-265,6.9,34)
   elapsed=65
  }
 }
 function steer(c,x){
  const d=x-c.x-c.vx*.16
  return {KeyW:true,KeyD:d>.18,KeyA:d<-.18}
 }
 function step(){
  const beat=++index/12
  const rival=cars[1]
  if(act===0){
   keys=steer(player,beat<1?1.4:beat<10?4.5:7.5)
   keys.Space=beat>=1&&beat<2
  }else if(act===1){
   keys=steer(player,beat<4?2.3:beat<7?-5:beat<10.5?0:beat<14?-7:5)
   rival.input=steer(rival,beat<7?8.7:beat<12?4:7)
  }else if(act===2){
   keys=steer(player,beat<8?-5:beat<13?0:6)
  }else{
   keys=steer(player,beat<3?0:-4)
   keys.ShiftLeft=beat>=10
   rival.input=steer(rival,beat<7?6.9:-1)
  }
  for(let i=0;i<4;i++)update(1/120)
 }
 function shotCamera(){
  const F=frame(player.s)
  function follow(side,height,back,look,aim,fov){
   camera.position.copy(F.at(player.x+side,height)).addScaledVector(F.f,-back)
   camera.lookAt(F.at(player.x+aim,1).addScaledVector(F.f,look))
   camera.fov=fov
   camera.updateProjectionMatrix()
  }
  if(act===0&&index>=60&&index<96)follow(4,1.55,6,2,-.45,62)
  if(act===1&&index>=120)follow(-3,4,8,5,2,64)
  if(act===2&&index<120)follow(2.2,3,6.5,4,0,60)
  if(act===3&&index>=120){
   if(index<156)follow(0,2.5,6.8,4,1,66)
   else follow(-6,4.3,4,0,1,59)
  }
 }
 return (n,target)=>{
  if(n!==act||target<=index)start(n)
  while(index<target){step();draw(index===target,shotCamera)}
  ctx.drawImage(renderer.domElement,0,0)
  ctx.drawImage(effects.overlay,0,0)
  return canvas
 }
}
