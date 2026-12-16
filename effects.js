'use strict';

function createRaceEffects(){
 const overlay=document.createElement('canvas');
 overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
 $('view').after(overlay);
 const g=overlay.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const streaks=Array.from({length:64},()=>({
  angle:Math.random()*Math.PI*2,offset:Math.random(),rate:1.4+Math.random()*1.7
 }));
 const glow=texture(64,64,ctx=>{
  const grad=ctx.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'white');
  grad.addColorStop(.32,'rgba(255,255,255,.5)');
  grad.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 });
 function sprite(color,bright=false){
  const s=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,depthWrite:false,
   blending:bright?T.AdditiveBlending:T.NormalBlending}));
  s.visible=false;
  scene.add(s);
  return s;
 }
 const smoke=Array.from({length:42},()=>sprite(0xe1e6f5));
 const sparks=Array.from({length:150},()=>({p:V(),v:V(),life:0}));
 const geo=new T.BufferGeometry();
 const positions=new T.BufferAttribute(new Float32Array(sparks.length*6),3);
 const colors=new T.BufferAttribute(new Float32Array(sparks.length*6),3);
 geo.setAttribute('position',positions);
 geo.setAttribute('color',colors);
 const lines=new T.LineSegments(geo,new T.LineBasicMaterial({
  vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false
 }));
 lines.frustumCulled=false;
 scene.add(lines);
 const marks=new T.InstancedMesh(unit,new T.MeshBasicMaterial({
  color:0x11121c,transparent:true,opacity:.5,depthWrite:false
 }),340);
 marks.frustumCulled=false;
 scene.add(marks);
 const transform=new T.Object3D();
 const history=cars.map(c=>{
  const jets=c.flames.map(f=>{
   const light=sprite(0x27cbff,true);
   c.o.add(light);
   light.position.copy(f.position);
   return light;
  });
  const ring=new T.Mesh(new T.RingGeometry(.91,1,56),new T.MeshBasicMaterial({
   color:0x36faff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide
  }));
  ring.rotation.x=-Math.PI/2;
  scene.add(ring);
  return {jets,ring};
 });
 let time=0,smokeIndex=0,sparkIndex=0,markIndex=0,flash=0,tint='',speed=0;
 function clear(){
  time=smokeIndex=sparkIndex=markIndex=flash=speed=marks.count=0;
  for(const s of sparks)s.life=0;
  for(const puff of smoke)puff.visible=false;
  for(const h of history){
   h.ring.visible=h.crashed=h.skipped=false;
   h.previous=null;
   h.nextSmoke=h.nextHit=0;
   h.jets.forEach(j=>j.visible=false);
  }
  for(const c of cars)c.contact=null;
  geo.setDrawRange(0,0);
  g.clearRect(0,0,overlay.width,overlay.height);
 }
 function burst(origin,count,blue){
  for(let i=0;i<count;i++){
   const s=sparks[sparkIndex++%sparks.length];
   s.p.copy(origin);
   const angle=Math.random()*Math.PI*2,r=2+Math.random()*9;
   s.v.set(Math.cos(angle)*r,1+Math.random()*7,Math.sin(angle)*r);
   s.life=.25+Math.random()*.46;
   s.blue=blue;
  }
 }
 function particles(dt){
  let n=0;
  for(const s of sparks){
   if(s.life<=0)continue;
   s.life-=dt;
   s.v.y-=16*dt;
   s.p.addScaledVector(s.v,dt);
   if(s.p.y<.06){s.p.y=.06;s.v.y=Math.abs(s.v.y)*.42}
   const a=clamp(s.life*4,0,1);
   positions.setXYZ(n,s.p.x,s.p.y,s.p.z);
   positions.setXYZ(n+1,s.p.x-s.v.x*.045,s.p.y-s.v.y*.045,s.p.z-s.v.z*.045);
   colors.setXYZ(n,s.blue?.3*a:a,.88*a,s.blue?a:.36*a);
   colors.setXYZ(n+1,s.blue?0:a*.8,s.blue?.55*a:.12*a,s.blue?a:0);
   n+=2;
  }
  geo.setDrawRange(0,n);
  if(n)positions.needsUpdate=colors.needsUpdate=true;
  for(const puff of smoke)if(puff.visible){
   puff.life-=dt;
   puff.visible=puff.life>0;
   puff.position.y+=dt*1.2;
   puff.material.opacity=Math.max(0,puff.life*.62);
   puff.scale.setScalar(2.8-puff.life*2.7);
  }
 }
 function rubber(from,to){
  const length=from.distanceTo(to);
  if(length<.03||length>10)return;
  transform.position.lerpVectors(from,to,.5).y=.044;
  transform.rotation.y=Math.atan2(to.x-from.x,to.z-from.z);
  transform.scale.set(.32,.004,length+.04);
  transform.updateMatrix();
  marks.setMatrixAt(markIndex++%marks.instanceMatrix.count,transform.matrix);
  marks.count=Math.min(markIndex,marks.instanceMatrix.count);
  marks.instanceMatrix.needsUpdate=true;
 }
 function carEffects(c,i){
  const h=history[i],prev=h.previous;
  const near=c.o.position.distanceToSquared(player.o.position)<10000;
  const crashed=!!c.respawnAt;
  const jet=c.nitro&&!crashed&&!c.out&&near;
  h.jets.forEach((light,k)=>{
   light.visible=jet;
   if(!jet)return;
   const size=1.45+.35*Math.sin(time*47+k);
   light.scale.setScalar(size);
   c.flames[k].scale.y=size;
   c.flames[k].position.z=2.27+size*.5;
  });
  if(!near||c.out){h.previous=null;h.ring.visible=false;c.contact=null;return}
  const pos=c.o.position;
  if(crashed!==h.crashed){
   h.crashed=crashed;
   burst(pos.clone().setY(.65),crashed?72:44,!crashed);
   if(c===player){flash=1;tint=crashed?'255,85,22':'50,235,255'}
   if(!crashed){
    h.ring.visible=true;h.ring.position.copy(pos).setY(.08);h.born=time;
   }
  }
  if(h.ring.visible){
   const age=(time-h.born)/.55;
   h.ring.visible=age<1;
   h.ring.scale.setScalar(1+age*5);
   h.ring.material.opacity=Math.max(0,1-age);
  }
  const hit=c.contact;
  c.contact=null;
  if(!crashed&&!h.skipped&&prev&&time>=h.nextHit){
   const shove=c.shove-prev.shove;
   const inferred=online&&!online.host&&(Math.abs(shove)>1.5||c.v<prev.v-5);
   if(hit||inferred){
    const origin=hit?frame(hit.s).at(hit.x,.58):frame(c.s).at(c.x-Math.sign(shove),.58);
    burst(origin,26,false);
    h.nextHit=time+.15;
    if(c===player){flash=.58;tint='255,150,36'}
   }
  }
  const skidding=!crashed&&c.v>8&&(c.skid>.32||c.brake>.68||Math.abs(c.shove)>3);
  const next={v:c.v,shove:c.shove};
  if(skidding){
   for(const side of [-1,1]){
    const wheel=V(side*.96,0,1.4).applyQuaternion(c.o.quaternion).add(pos);
    next[side]=wheel;
    if(prev?.[side])rubber(prev[side],wheel);
    if(time>=h.nextSmoke){
     const puff=smoke[smokeIndex++%smoke.length];
     puff.position.copy(wheel).setY(.23);
     puff.life=.64;puff.visible=true;
    }
   }
   if(time>=h.nextSmoke)h.nextSmoke=time+.045;
  }
  h.skipped=crashed;
  h.previous=next;
 }
 function screen(dt){
  const w=innerWidth,h=innerHeight;
  if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h}
  g.clearRect(0,0,w,h);
  speed+=((player.nitro?1:clamp((player.v-52)/34,0,.55))-speed)*(1-Math.exp(-dt*10));
  flash=Math.max(0,flash-dt*2.6);
  if(speed<.01&&flash<=0)return;
  g.save();
  g.translate(w*.5,h*.46);
  g.scale(w*.5,h*.55);
  const edge=g.createRadialGradient(0,0,.52,0,0,1.28);
  edge.addColorStop(0,'transparent');
  edge.addColorStop(1,'rgba('+(flash>0?tint:'0,193,255')+','+(flash>0?flash*.58:speed*.36)+')');
  g.fillStyle=edge;g.fillRect(-1,-1,2,2);
  if(!reduced&&speed>.01){
   for(const line of streaks){
    const u=(time*line.rate+line.offset)%1,r=.54+u*.94;
    const x=Math.cos(line.angle),y=Math.sin(line.angle);
    g.strokeStyle='rgba(194,248,255,'+(speed*u*.85)+')';
    g.lineWidth=.0025;
    g.beginPath();g.moveTo(x*r,y*r);
    g.lineTo(x*(r+.3*speed),y*(r+.3*speed));g.stroke();
   }
  }
  g.restore();
 }
 function draw(){
  if(state==='paused')return;
  if(state!=='race'){if(time)clear();return}
  const dt=clamp(elapsed-time,0,.1);
  time=elapsed;
  if(!dt)return;
  cars.forEach(carEffects);
  particles(dt);
  screen(dt);
 }
 clear();
 return {draw,clear};
}
