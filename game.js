'use strict';
const $=id=>document.getElementById(id), T=THREE, V=(...a)=>new T.Vector3(...a);
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true}), scene=new T.Scene(), camera=new T.PerspectiveCamera(61,1,.12,850);
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
onresize=resize;resize();
const course=new T.Group();
scene.add(course);
const clamp=T.MathUtils.clamp,wrap=x=>(x%1+1)%1,startLine=36;
let sky,lengthM,path,N,hazards,line;
function buildCourse(){
 const mist=new T.Color(track.fog).lerp(new T.Color(track.body),.18);
 scene.fog=new T.FogExp2(mist,.0046);
course.add(new T.HemisphereLight(0xfffaff,0xffc0a3,1.75));
const sun=new T.DirectionalLight(0xffecd1,2.15);sun.position.set(-60,85,-45);course.add(sun);
sky=new T.Mesh(new T.SphereGeometry(640,40,25),new T.ShaderMaterial({
 uniforms:{accent:{value:new T.Color(track.accent)}},
 side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 accent;varying vec3 v;void main(){vec3 d=normalize(v);float r=distance(d,normalize(vec3(-.42,.32,-1.)));vec3 c=mix(vec3(1.,.87,.68),vec3(.09,.57,.95),smoothstep(-.05,.53,d.y));gl_FragColor=vec4(mix(c,accent,.13*(1.-smoothstep(0.,.35,d.y)))+vec3(1.,.78,.44)*(.11/(.08+r)*.46+1.-smoothstep(.056,.06,r)),1.);}'
}));course.add(sky);
if(biome){
 const shades=[null,['.84,.96,1.','.18,.42,.85'],['.46,.24,.65','.025,.02,.15'],['1.,.45,.14','.29,.05,.23']][biome];
 sky.material.fragmentShader=sky.material.fragmentShader.replace('1.,.87,.68',shades[0]).replace('.09,.57,.95',shades[1]);
 sun.color.set([0xffecd1,0xc2ecff,0xa7afff,0xff9266][biome]);
}
let seed=377+trackId*77;
function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const route=new T.CatmullRomCurve3(track.points.map(([x,z])=>V(x*trackScale,0,z*trackScale)),true);
route.arcLengthDivisions=4000;
lengthM=route.getLength();N=Math.ceil(lengthM*2);
path=Array.from({length:N},(_,i)=>route.getPointAt(i/N));
line=new Path2D();
path.forEach((p,i)=>{if(i%10===0)line.lineTo(...xy(p))});line.closePath();
buildScenery(rand);
hazards=buildHazards(course);
}
function point(s){
 const u=wrap(s/lengthM)*N,i=Math.floor(u)%N;
 return path[i].clone().lerp(path[(i+1)%N],u-Math.floor(u));
}
function frame(s){
 const p=point(s),f=point(s+1).sub(point(s-1)).normalize(),right=V(-f.z,0,f.x);
 return {p,f,right,yaw:Math.atan2(-f.x,-f.z),at:(x,y=0)=>p.clone().addScaledVector(right,x).setY(y)};
}
const unit=new T.BoxGeometry(),mats=new Map(),black=0x171927;
function material(c){
 if(typeof c==='object')return c;
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.74,flatShading:true}));
 return mats.get(c);
}
function mesh(parent,geo,c,pos,yaw=0){
 const m=new T.Mesh(geo,material(c));m.position.copy(pos);m.rotation.y=yaw;parent.add(m);return m;
}
function box(parent,c,pos,w,h,d,yaw=0){
 const m=mesh(parent,unit,c,pos,yaw);m.scale.set(w,h,d);return m;
}
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function buildScenery(rand){
const world=new T.Group();
const roadTex=texture(512,512,(g,w,h)=>{
 const pixels=g.createImageData(w,h);
 for(let i=0;i<w*h;i++){
 let k=59+rand()*23-7*Math.pow(Math.sin(i%w/512*Math.PI*6),6);
 pixels.data.set([k,k+2,k+9,255],i*4);
 }g.putImageData(pixels,0,0);
});
roadTex.wrapT=T.RepeatWrapping;
function strip(a,b,y,c){
 const pos=[],uv=[],idx=[],n=Math.ceil(lengthM/1.6);
 for(let i=0;i<=n;i++){
 const F=frame(i*lengthM/n);
 pos.push(...F.at(a,y).toArray(),...F.at(b,y).toArray());uv.push(0,i/10,1,i/10);
 let j=i*2;if(i<n)idx.push(j,j+1,j+2,j+2,j+1,j+3);
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();mesh(course,geom,c,V());
}
const sceneryScale=trackScale/1.5;
const tint=(color,amount)=>new T.Color(color).lerp(new T.Color(track.body),amount).getHex();
box(course,tint(track.ground,.24),V(100*sceneryScale,-.61,0),1500*sceneryScale,1,1500*sceneryScale);
strip(-roadHalf,roadHalf,0,new T.MeshStandardMaterial({map:roadTex}));
const red=track.edge,white=0xfff3db,yellow=track.accent;
function sign(txt,color='#'+track.accent.toString(16).padStart(6,'0')){
 const map=texture(1024,128,(g,w,h)=>{
 g.fillStyle='#101523';g.fillRect(0,0,w,h);g.fillStyle=color;g.font='italic 1000 96px Arial';g.textAlign='center';g.fillText(txt,w/2,98,990);
 });
 return new T.MeshBasicMaterial({map});
}
const arrow=[sign('❮ ❮ ❮ ❮'),sign('❯ ❯ ❯ ❯')];
for(const side of [-1,1]){
 strip(side*(roadHalf-.65)-.09,side*(roadHalf-.65)+.09,.016,white);
 for(let i=0;i<Math.ceil(lengthM/2);i++){
 const F=frame(i*2);
 box(world,i%2?white:red,F.at(side*(roadHalf-.22),.01),.68,.07,2.12,F.yaw);
 if(i%5===0){
 box(world,white,F.at(side*(roadHalf-.5)/3,.012),.13,.012,4.6,F.yaw);
 box(world,black,F.at(side*(roadHalf+1.3),.45),.15,.9,.16,F.yaw);
 box(world,white,F.at(side*(roadHalf+1.3),.79),.2,.23,.2,F.yaw);
 }
 const bend=frame(i*2+8).f.dot(F.right);
 if(bend*side<-.092/trackScale || i<32 || i>lengthM/2-40){
 box(world,i%6<3?red:white,F.at(side*(roadHalf+.75),.33),.52,.85,2.19,F.yaw);
 if(i%10===0&&bend*side<-.092/trackScale)box(course,arrow[side<0?1:0],F.at(side*(roadHalf+.8),1.45),5,1.05,.16,F.yaw-side*.55);
 }
 }
}
for(let i=0;i<(roadHalf-.5)*4;i++)for(let j=0;j<3;j++){
 const F=frame(startLine+j*.5);box(world,(i+j)%2?white:black,F.at(i*.5-roadHalf+.75,.025),.503,.02,.505,F.yaw);
}
const gate=frame(startLine);
for(let side of [-1,1]){
 box(world,black,gate.at(side*(roadHalf+.45),3.5),.72,7,1,gate.yaw);
 box(world,yellow,gate.at(side*(roadHalf+.45),3),.78,4,1.04,gate.yaw);
 for(let i=-3;i<6;i++){
 const F=frame(i*10+5);
 box(world,black,F.at(side*(roadHalf+2),2.99),.12,6,.12);
 box(world,i%2?yellow:black,F.at(side*(roadHalf+2),4.4).addScaledVector(F.f,-.13),1.1,3.6,.09,F.yaw-side*.55);
 }
}
box(course,sign('APEX  ///  RUSH'),gate.at(0,6.7),roadHalf*2+1.7,2.1,1,gate.yaw);
box(world,yellow,gate.at(0,5.58),roadHalf*2+1.7,.16,1,gate.yaw);
// Keep the entire road corridor clear of scenery.
function clear(x,z,r){
 for(let i=0;i<N;i+=10)if((path[i].x-x)**2+(path[i].z-z)**2<(roadHalf+3+r)**2)return false;
 return true;
}
const rockColors=[0xa03927,0xc64f2b,0xe2743b,0xeb9456,0xb74625].map(color=>tint(color,.48));
const ridgeColor=tint(0x7392b9,.5),basaltColor=tint(0x391d2a,.22);
function mesa(x,z,r,h){
 let y=-1,rot=rand()*6,rad=r;
 for(let i=0;i<6;i++){
 let dh=h*[.32,.12,.32,.04,.17,.03][i],top=rad*[.64,.92,.93,1.04,.9,.98][i];
 mesh(world,new T.CylinderGeometry(top,rad,dh+.06,8),rockColors[[1,2,1,3,4,2][i]],V(x,y+dh/2,z),rot);
 y+=dh;rad=top;
 }
}
for(let i=0;i<240*sceneryScale;i++){
 const x=(rand()*850-300)*sceneryScale,z=(rand()*870-435)*sceneryScale,r=10+rand()*56;
  if(!clear(x,z,r))continue;
 const h=12+rand()*83;
 if(biome===1){
 mesh(world,new T.ConeGeometry(r,h,7),ridgeColor,V(x,h/2-.2,z));
 mesh(world,new T.ConeGeometry(r*.38,h*.37,7),0xf5fcff,V(x,h*.815,z));
 }else if(biome===2){
 const w=r*1.25;
 box(world,0x16162e,V(x,h/2,z),w,h,w);
 const neon=i%2?track.accent:track.body;
 for(let y=4;y<h;y+=5)box(world,neon,V(x,y,z),w+.1,.65,w+.1);
 box(world,neon,V(x,h,z),w+.5,1,w+.5);
 }else if(biome===3){
 mesh(world,new T.CylinderGeometry(r*.25,r,h,9),basaltColor,V(x,h/2-.25,z));
 mesh(world,new T.CylinderGeometry(r*.25,r*.325,h*.1,9),track.accent,V(x,h*.95,z));
 }else mesa(x,z,r,h);
}
for(let i=0;i<560*sceneryScale;i++){
 let F=frame(rand()*lengthM),p=F.at((rand()>.5?1:-1)*(roadHalf+4+rand()*32)),r=.45+rand()*2;
 if(!clear(p.x,p.z,r))continue;
 if(biome===1){
 const h=r*4;
 box(world,0x4b3534,p.clone().setY(h*.2),.5,h*.45,.5);
 for(let j=0;j<3;j++){
 const y=h*(.42+j*.22),w=r*(1-j*.18);
 mesh(world,new T.ConeGeometry(w,h*.52,7),0x175365,p.clone().setY(y));
 mesh(world,new T.ConeGeometry(w*.91,h*.46,7),0xffffff,p.clone().setY(y+h*.07));
 }
 continue;
 }
 if(biome===2){
 if(i%3)continue;
 box(world,0x19183a,p.clone().setY(4),.5,8,.5);
 box(world,i%2?track.accent:track.body,p.clone().setY(6),.58,4,.58);
 continue;
 }
 if(biome===3){
 mesh(world,new T.DodecahedronGeometry(r),0x291c2b,p,rand()*6);
 mesh(world,new T.CylinderGeometry(r*1.7,r*1.8,.07,8),track.accent,p.clone().setY(-.09));
 continue;
 }
 if(i%5===0){
 const green=0x33795a,h=r*2.5;
 box(world,green,p.clone().setY(h/2-.15),.43,h,.44);
 for(let side of [-1,1]){
 box(world,green,p.clone().add(V(side*.35,h*.4,0)),.8,.3,.32);
 box(world,green,p.clone().add(V(side*.72,h*.4+.38,0)),.31,side>0?1.45:1,.31);
 }
 }else mesh(world,new T.DodecahedronGeometry(r),rockColors[i%5],p,rand()*6).scale.y=.35+rand()*.4;
 box(world,0xbd683a,p.clone().add(V(.8,-.108,.5)),r*2.3,.003,r*1.3,.6);
}
// Batch static scenery as a single vertex-coloured mesh.
const vertexCount=world.children.reduce((n,m)=>n+(m.geometry.index||m.geometry.attributes.position).count,0);
const positions=new Float32Array(vertexCount*3),colors=new Float32Array(vertexCount*3);
let offset=0;
for(const m of world.children){
 m.updateMatrix();const g=m.geometry,a=g.attributes.position,v=V();
 for(let j=0;j<(g.index?g.index.count:a.count);j++){
 v.fromBufferAttribute(a,g.index?g.index.getX(j):j).applyMatrix4(m.matrix);
 v.toArray(positions,offset);m.material.color.toArray(colors,offset);offset+=3;
 }
}
const batch=new T.BufferGeometry();
batch.setAttribute('position',new T.BufferAttribute(positions,3));batch.setAttribute('color',new T.BufferAttribute(colors,3));batch.computeVertexNormals();
mesh(course,batch,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}),V());
world.clear();
}
function clearCourse(){
 // The cars and effects share the unit box and cached paint materials.
 const shared=new Set(mats.values()),resources=new Set();
 course.traverse(obj=>{
  if(obj.geometry&&obj.geometry!==unit)resources.add(obj.geometry);
  if(obj.material&&!shared.has(obj.material)){
   resources.add(obj.material);
   if(obj.material.map)resources.add(obj.material.map);
  }
 });
 course.clear();
 for(const resource of resources)resource.dispose();
}
// Vehicle bodies use cross sections from nose to tail.
const glass=0x15263b,trim=0x10131b;
const shadow=new T.MeshBasicMaterial({map:texture(128,128,g=>{
 const grad=g.createRadialGradient(64,64,20,64,64,64);grad.addColorStop(0,'#000e');grad.addColorStop(1,'#0000');g.fillStyle=grad;g.fillRect(0,0,128,128);
}),transparent:true,depthWrite:false});
const kitColors=[0x35eaff,0xff6228,0x82ff41,0xff3983,0xb484ff];
const kitFinish=new T.MeshStandardMaterial({roughness:.34,metalness:.24});
function buildKits(parent,mods){
 // One batch for the accents on the body and all four wheels.
 const batch=new T.InstancedMesh(unit,kitFinish,512),piece=new T.Object3D();
 batch.userData.anchors=[];
 batch.count=0;
 function add(color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  piece.position.set(x,y,z);piece.scale.set(w,h,d);
  piece.rotation.set(rx,ry,rz);piece.updateMatrix();
  batch.setMatrixAt(batch.count,piece.matrix);
  batch.setColorAt(batch.count++,new T.Color(color));
 }
 for(let slot=0;slot<60;slot++){
  const variant=mods[slot+5];
  if(!variant)continue;
  const c=kitColors[variant-1],i=slot%12,k=variant-3;
  const size=1+k*.12;
  for(const side of [-1,1]){
   const x=side;
   if(slot<12){
    switch(i){
     case 0:add(c,x*.56,.22,2.37,1.08,.11,.26*size);break;
     case 1:add(c,x*.56,.17,-2.29,1.1,.13,.43*size);break;
     case 2:add(c,x*1.11,.82,1.4,.17,.135,1.01*size,.08);break;
     case 3:add(c,x*.61,.114,0,1.2,.096,2.25*size);break;
     case 4:add(c,x*1.07,.61,.62,.16,.4*size,.4,-.35);break;
     case 5:add(c,x*1.17,1.03,-.62,.34*size,.105,.31);break;
     case 6:add(c,x*1.1,.19,0,.2*size,.145,2.03);break;
     case 7:add(c,x*.88,.746,-1.68,.14*size,.105,.89,-.32);break;
     case 8:add(c,x*.42,.39,-2.29,.82,.15*size,.13);break;
     case 9:add(c,x*1.04,.43,-2.09,.3,.11,.51*size,-.36);break;
     case 10:add(c,x*.56,.96,2.13,1.1,.125,.27*size,.12);break;
     case 11:add(c,x*.99,.31,-2.31,.29,.24*size,.2);break;
    }
   }else if(slot<24){
    // Paired louvers follow the rake of the bonnet.
    const z=-1.98+Math.floor(i/3)*.217,b=x*(.15+i%3*.265);
    const y=.54+Math.min(.28,(z+2.25)*.33);
    add(trim,b,y,z,.247,.084,.185,-.28);
    add(c,b,y+.077,z,.245,.082,.15*size,-.32+k*.14);
   }else if(slot<36){
    const a=i*Math.PI/6,r=.166;
    for(const axle of [-1.41,1.4]){
     add(c,x*1.16,.39+r*Math.cos(a),axle+r*Math.sin(a),.068,.235*size,.067,a+k*.085);
    }
   }else if(slot<48){
    const z=(i-5.5)*.146;
    add(trim,x*1.068,.45,z,.1,.36,.143);
    add(c,x*1.127,.45,z,.069,.275*size,.104,-.16+k*.07);
   }else{
    const b=x*(.043+i*.085);
    add(trim,b,.821,2.197,.083,.194,.085);
    add(c,b,.821,2.254,.077,.158*size,.072);
   }
  }
  // The last accent is on the camera-facing side of each mirrored kit.
  batch.userData.anchors[slot]=piece.position.clone();
 }
 parent.add(batch);
 return batch;
}
function vehicle(color){
 const paint=material(color).clone(),rimPaint=material(0x495166).clone();
 const wing=[],stripes=[],cabin=new T.Group();
 const o=new T.Group();scene.add(o);o.add(cabin);
 function part(c,x,y,z,w,h,d,parent=o){
  return box(parent,c,V(x,y,z),w,h,d);
 }
 function hull(sections,c){
 const pts=[],indices=[];
 for(let i=0;i<sections.length;i++){
 const [z,b,t,y,h]=sections[i],n=i*4;
 pts.push(-b,y,z,b,y,z,t,h,z,-t,h,z);
 if(i)for(let j=0;j<4;j++){
 let a=n+j,b=n+(j+1)%4;indices.push(a-4,b-4,b,a-4,b,a);
 }
 }
 const n=pts.length/3-4;indices.push(0,3,2,0,2,1,n,n+1,n+2,n,n+2,n+3);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(indices);g.computeVertexNormals();mesh(c===glass?cabin:o,g,c,V());
 }
 const sh=mesh(o,new T.PlaneGeometry(4.6,7.6),shadow,V(0,.057,0));sh.rotation.x=-Math.PI/2;
 hull([[-2.25,.97,.94,.18,.52],[-1.4,1.04,1,.15,.8],[0,1,.96,.16,.82],[1.3,1.11,1.06,.16,.94],[2.16,1.04,1.02,.23,.84]],paint);
 hull([[-1.14,.95,.91,.73,.8],[-.32,.96,.74,.76,1.34],[.5,.97,.73,.8,1.32],[1.48,1,.89,.81,.94]],glass);
 part(paint,0,1.34,.08,1.53,.065,.89,cabin);
 part(trim,0,.62,2.16,2.08,.31,.05);
 part(trim,0,.245,2.15,2.16,.13,.24);
 part(trim,0,.37,2.165,1.26,.22,.08);
 const lamps=new T.MeshBasicMaterial({color:0xff1526});
 const flames=[];
 for(let s of [-1,1]){
 stripes.push(part(trim,s*.145,1.377,.08,.22,.01,.89,cabin));
 const deckStripe=part(trim,s*.145,.9,1.825,.22,.016,.69);
 deckStripe.rotation.x=.14;stripes.push(deckStripe);
 part(paint,s*.823,1.12,1,.13,.077,1.11,cabin).rotation.x=.39;
 part(paint,s*.84,1.07,-.73,.095,.09,1.03,cabin).rotation.x=-.58;
 part(paint,s*1.09,.95,-.62,.31,.11,.21);
 part(trim,s*1.017,.2,0,.1,.16,2.42);
 wing.push(part(trim,s*.7,1.02,1.87,.065,.39,.18));
 wing.push(part(trim,s*1.1,1.21,1.9,.052,.19,.51));
 part(lamps,s*.69,.66,2.197,.64,.082,.028);
 part(lamps,s*.85,.566,2.197,.32,.04,.029);
 part(0xf9ffff,s*.73,.52,-2.21,.38,.09,.11);
 for(let z of [-1.41,1.4]){
 const tire=mesh(o,new T.CylinderGeometry(.388,.388,.35,20),trim,V(s*.96,.39,z));tire.rotation.z=Math.PI/2;
 const rim=mesh(o,new T.CylinderGeometry(.245,.245,.36,12),rimPaint,V(s*.96,.39,z));rim.rotation.z=Math.PI/2;
 }
 const tail=mesh(o,new T.CylinderGeometry(.12,.12,.17,12),0x68636a,V(s*.82,.366,2.19));tail.rotation.x=Math.PI/2;
 const jet=mesh(o,new T.ConeGeometry(.12,1,9),new T.MeshBasicMaterial({color:0x66faff}),V(s*.82,.366,2.77));jet.rotation.x=Math.PI/2;flames.push(jet);
 part(trim,s*.82,.366,2.28,.155,.15,.012);
 }
 wing.push(part(trim,0,1.22,1.91,2.26,.076,.38));
 for(let j=-2;j<=2;j++)part(trim,j*.23,.23,2.265,.039,.21,.18);
 let kitMesh,signature='';
 function style({color,height=1,length=1,width=1,spoiler=true,lines=true,rims=0x495166,mods=[]}){
  const next=mods.slice(5).join('');
  if(next!==signature){
   if(kitMesh){o.remove(kitMesh);kitMesh.dispose()}
   kitMesh=/[1-5]/.test(next)?buildKits(o,mods):null;
   signature=next;
  }
  paint.color.set(color);rimPaint.color.set(rims);
  cabin.scale.y=height;cabin.position.y=.8*(1-height);
  o.scale.set(width,1,length);
  wing.forEach(m=>m.visible=spoiler);
  stripes.forEach(m=>m.visible=lines);
 }
 function kitFocus(slot){
  return kitMesh.userData.anchors[slot].clone().multiply(o.scale);
 }
 return {o,lamps,flames,style,kitFocus};
}
const cars=[0xffbb00,0x1364ff,0xf02a35,0x10ccc3,0xf7f7f7,0x9729ef,
 0xff711b,0x91ea32,0xff419c,0x56cfff,0x454d68,0xeded36,0x008d5a].map(vehicle);
const minBots=1,maxBots=cars.length-1,autoMinBots=7;
function loadBotCount(){
 try{
  const count=Number(playerSaves().getItem('apexBotCount'));
  if(Number.isInteger(count)&&count>=minBots&&count<=maxBots)return count;
 }catch{}
 return 0;
}
let selectedBots=loadBotCount(),botCount;
let player=cars[0],online=null;
let state='ready',previous,elapsed,clock,keys={},finishRank;
function loadFinishes(){
 try{
 const n=Number(playerSaves().getItem('apexFinishes'));
 return Number.isSafeInteger(n)&&n>0?n:0;
 }catch{return 0}
}
let effectUntil=0;
let finishes=loadFinishes(),skill;
function loadBotLevel(){
 try{
  const level=Number(playerSaves().getItem('apexBotLevel'));
  if(Number.isInteger(level)&&level>=1&&level<=10)return level;
 }catch{}
 // Start existing players at the closest level to their previous difficulty.
 return 1+Math.round(9*finishes/(finishes+5));
}
let botLevel=loadBotLevel(),raceBotLevel;
const settings=document.createElement('div');
settings.id='raceSettings';
($('profile')||$('start')).before(settings);
if($('profile'))settings.append($('profile'));
settings.insertAdjacentHTML('beforeend','<label id="botsSetting" class="panel"><small>Боты</small><select id="botCount" aria-label="Количество ботов"><option value="0">Авто</option></select></label>');
settings.insertAdjacentHTML('beforeend','<label id="difficulty" class="panel"><small>Уровень</small><select id="botLevel" aria-label="Уровень ботов от 1 до 10"></select></label>');
settings.insertAdjacentHTML('beforeend','<label id="lapsSetting" class="panel"><small>Круги</small><select id="laps" aria-label="Количество кругов от 1 до 10"></select></label>');
for(let n=1;n<=10;n++){
 $('botLevel').add(new Option(n,n));
 $('laps').add(new Option(n,n));
}
for(let n=minBots;n<=maxBots;n++)$('botCount').add(new Option(n,n));
$('botCount').value=selectedBots;
$('botCount').onchange=()=>{
 selectedBots=Number($('botCount').value);
 try{playerSaves().setItem('apexBotCount',String(selectedBots))}catch{}
 if(!online&&state==='ready')reset();
};
window.localize?.(settings);
let end,bestKey;
function updateDistance(){
 end=lapCount*lengthM+startLine;
 bestKey='apexBest-'+trackScale+'-'+theme+'-'+lapCount;
 $('laps').value=lapCount;
 $('lap').nextSibling.textContent=' / '+lapCount;
 const km=meters=>(meters/1000).toFixed(2).replace('.',document.documentElement.lang==='en'?'.':',')+tr(' км');
 $('routeInfo').textContent=km(lengthM)+' × '+lapCount+' · '+km(lengthM*lapCount);
 $('laps').title=tr('Дистанция заезда · ')+km(lengthM*lapCount);
}
$('laps').onchange=()=>{
 lapCount=Number($('laps').value);
 try{playerSaves().setItem('apexLaps',String(lapCount))}catch{}
 updateDistance();
};
$('botLevel').value=botLevel;
const trackLabel=()=>track.name+tr(' · Боты ур. ')+botLevel;
$('botLevel').onchange=()=>{
 botLevel=Number($('botLevel').value);
 try{playerSaves().setItem('apexBotLevel',String(botLevel))}catch{}
 $('track').textContent=trackLabel();
};
const gears=[365,249,182,142,115,94]; // engine rpm per m/s at the wheels
function resetDrive(p){
 Object.assign(p,{vx:0,shove:0,boost:100,nitro:false,out:false,respawnAt:0,ghostUntil:0,gear:0,rpm:950,shift:0,throttle:0,brake:0,steer:0,skid:0,curb:0,roll:0,pitch:0});
}
// A lateral impact carries the car sideways independently of steering.
function moveSideways(c,dt){
 c.x+=(c.vx+c.shove)*dt;
 c.shove*=Math.exp(-2.6*dt);
 if(Math.abs(c.x)<=driveLimit)return;
 const hit=Math.abs(c.vx+c.shove);
 c.x=Math.sign(c.x)*driveLimit;
 if(hit>1)c.contact={s:c.s,x:Math.sign(c.x)*(roadHalf+.2)};
 if(c===player)audio?.impact(Math.min(1,hit/12));
 c.v=Math.max(0,c.v-16*dt-hit*.24);
 c.vx*=-.24;
 c.shove*=-.24;
}
const stock={speed:310,power:100,grip:100,brakes:100,nitro:100};
function respawn(c){
 if(!c.respawnAt)return false;
 if(elapsed>=c.respawnAt){
  const {boost,ghostUntil,respawnS}=c;
  resetDrive(c);
  Object.assign(c,{boost,ghostUntil,s:respawnS,x:0,v:12,slip:0});
 }
 return true;
}
function drive(p,dt,keys){
 if(respawn(p))return;
 const spec=online?stock:p.spec||stock;
 const smooth=(value,target,tau)=>value+(target-value)*(1-Math.exp(-dt/tau));
 const steering=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA));
 const braking=!!(keys.KeyS||keys.ArrowDown||keys.Space);
 const boostKey=keys.ShiftLeft||keys.ShiftRight;
 p.nitro=!!boostKey&&p.boost>0&&!braking;
 p.boost=clamp(p.boost+dt*(p.nitro?-2800/spec.nitro:boostKey?0:5),0,100);
 p.steer=smooth(p.steer,steering,steering?.13:.04);
 p.throttle=smooth(p.throttle,!braking&&(keys.KeyW||keys.ArrowUp||p.nitro)?1:0,.08);
 p.brake=smooth(p.brake,braking?1:0,.06);
 p.shift=Math.max(0,p.shift-dt);
 const revs=p.v*gears[p.gear];
 if(!p.shift){
  const old=p.gear;
  if(revs>7250&&p.gear<gears.length-1)p.gear++;
  else if(p.gear&&revs<3500)p.gear--;
  if(old!==p.gear)p.shift=.155;
 }
 p.rpm=smooth(p.rpm,Math.min(8150,Math.max(950+2050*p.throttle,p.v*gears[p.gear])),.072);

 const F=frame(p.s),curve=frame(p.s+5).f.dot(F.right)/5;
 const ice=p.slip>elapsed;
 p.curb=clamp((Math.abs(p.x)-(driveLimit-1))*1.5,0,1);
 const grip=spec.grip/100*(22+.003*p.v*p.v)*(ice?.38:1-.18*p.curb);
 const torque=1-.26*((p.rpm-5050)/3450)**2;
 const thrust=p.shift?0:p.throttle*(11.5*spec.power/100*torque*(gears[p.gear]/gears[0])**.7+(p.nitro?8:0));
 const drag=.19+.00092*(310/spec.speed)**2*p.v*p.v+(1-p.throttle)*p.rpm*.00028+p.curb*2.2;
 const longitudinal=clamp(thrust-p.brake*.14*spec.brakes,-grip,grip);
 // The steering assist follows broad bends. Tight corners use up the remaining tyre grip.
 const bend=clamp(curve*p.v*p.v*.13,-grip*.78,grip*.78);
 const targetVx=p.steer*Math.min(spec.grip*.1,p.v*.72);
 const demand=bend+(targetVx-p.vx)*(steering?6:10);
 const lateralLimit=Math.sqrt(Math.max(0,grip*grip-longitudinal*longitudinal));
 const lateral=clamp(demand,-lateralLimit,lateralLimit);
 const slip=Math.max(0,Math.hypot(demand,thrust-p.brake*.14*spec.brakes)/grip-.94);
 p.skid=smooth(p.skid,Math.min(1,slip,p.v/10)*(ice?.24:1),.09);
 const accel=longitudinal-drag-p.skid*2;
 p.v=clamp(p.v+accel*dt,0,spec.speed/3.6);
 p.vx=clamp(p.vx+(lateral-bend)*dt,-p.v*.65,p.v*.65);
 p.roll=smooth(p.roll,lateral*.003,.13);
 p.pitch=smooth(p.pitch,p.v>0?accel*.0026:0,.11);
 moveSideways(p,dt);
 p.s+=Math.sqrt(Math.max(0,p.v*p.v-p.vx*p.vx))*dt/(1-curve*p.x);
 checkHazards(p);
}
const effects=createRaceEffects();
function reset(keepGrid=false){
 effects.clear();
 cars.forEach(resetDrive);
 raceBotLevel=botLevel;
 skill=(raceBotLevel-1)/9;
 if(!online){
  if(!keepGrid)botCount=selectedBots||autoMinBots+Math.floor(Math.random()*(maxBots-autoMinBots+1));
  $('total').textContent=botCount+1;
 }
 $('track').textContent=trackLabel();
 effectUntil=elapsed=clock=0;finishRank=1;
 cars.forEach((c,i)=>{
  const lane=i?((i-1)%3-1)*5:0;
  Object.assign(c,{s:Math.ceil(i/3)*7.5,x:lane,v:0,done:false,hits:new Map(),slip:0,
   out:!online&&i>botCount,lane});
  if(i&&!online&&!keepGrid)c.pace=1+Math.random()*4;
 });
}
const routePicker=document.createElement('select');
routePicker.id='routePicker';
routePicker.setAttribute('aria-label',tr('Выбор трассы'));
venues.forEach((t,id)=>routePicker.add(new Option((id+1)+' · '+t.name,id)));
$('routeName').after(routePicker);
const variantPicker=document.createElement('select');
variantPicker.id='variantPicker';
variantPicker.setAttribute('aria-label',tr('Маршрут'));
routeNames.forEach((name,id)=>variantPicker.add(new Option(name,id)));
routePicker.after(variantPicker);
routePicker.onchange=variantPicker.onchange=function(){
 if(!online&&state==='ready')loadTrack(routeId(Number(routePicker.value),Number(variantPicker.value)));
 this.blur();
};
let upcomingTrack;
const homeLabel=tr('В главное меню');
$('sound').insertAdjacentHTML('beforebegin','<button id="raceHome" type="button" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11 12 2l10 9-1.5 1.7L19 11.4V22h-5v-7h-4v7H5V11.4l-1.5 1.3Z"/></svg></button>');
$('raceHome').title=homeLabel;
$('raceHome').setAttribute('aria-label',homeLabel);
$('change').insertAdjacentHTML('afterend','<button id="menuHome" type="button" hidden></button>');
$('menuHome').textContent=homeLabel;
$('raceHome').onclick=$('menuHome').onclick=()=>{
 if(online){online.leave();return}
 if(['count','race','paused','finish'].includes(state))showMainMenu();
};
function showMainMenu(){
 state='ready';keys={};
 reset();
 $('menu').hidden=false;$('menu').className='';
 document.body.className='';
 document.title='Apex Rush — '+track.name;
 $('message').textContent='';
 $('start').textContent=tr('СТАРТ  ❯❯');
 $('restart').hidden=true;
 $('start').onclick=startRace;
 $('menu').scrollTop=0;
 previous=upcomingTrack=undefined;
}
function loadTrack(id){
 clearCourse();
 trackId=theme=id;
 track=tracks[id];
 biome=track.style??id;
 buildCourse();
 showMainMenu();
 $('routeName').textContent=(track.venue+1)+' / '+venues.length+' · '+venues[track.venue].name;
 routePicker.value=String(track.venue);
 variantPicker.value=String(track.variant);
 routePicker.title=tr('Выбор трассы')+' · '+track.info;
 if($('routeFeature')){
  $('routeFeature').textContent=track.info;
  $('routeFeature').style.color='#'+track.accent.toString(16).padStart(6,'0');
 }
 updateDistance();
}
loadTrack(initialTrack);
$('prev').onclick=()=>selectTrack(-1);
$('next').onclick=()=>selectTrack(1);
$('shuffle').onclick=randomTrack;
$('change').onclick=()=>state==='finish'?loadTrack(upcomingTrack):randomTrack;
function soundIcon(){$('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')}
soundIcon();
$('sound').onclick=()=>{muted=!muted;soundIcon();if(!muted)initAudio()};
function format(t){
 const two=x=>String(Math.floor(x)).padStart(2,'0');
 return two(t/60)+':'+two(t%60)+'.'+two(t*100%100);
}
function play(fresh=false){
 $('nickname')?.blur();
 $('botCount').blur();
 $('botLevel').blur();
 $('laps').blur();
 if(!online)try{playerSaves().setItem('apexBotLevel',String(botLevel))}catch{}
 if(!muted)initAudio();
 if(state==='paused'&&!fresh)state=previous;
 else{reset(state==='ready');state='count';clock=3;
  if(!online&&$('nickname')?.value)$('track').textContent=$('nickname').value+' · '+$('track').textContent;
 }
 const label=online?homeLabel+' · '+$('pause').title:homeLabel;
 $('raceHome').title=label;
 $('raceHome').setAttribute('aria-label',label);
 $('menu').hidden=true;document.body.className='playing';
}
function modal(title,body,label){
 document.body.className='';$('menu').className='modal';$('menu').hidden=false;
 $('message').innerHTML='<h1>'+title+'</h1><p>'+body+'</p>';
 $('start').textContent=label;$('restart').hidden=state!=='paused';
}
function pause(){
 if(online){online.leave();return}
 if(state==='paused'){play();return}
 if(!['count','race'].includes(state))return;
 $('change').textContent=tr('Случайная трасса ❯');
 previous=state;state='paused';keys={};audio?.updateSound();modal(tr('Пауза'),track.name+' · '+format(elapsed),tr('ПРОДОЛЖИТЬ'));
}
function startRace(){
 if(state==='finish')loadTrack(upcomingTrack);
 play();
}
$('start').onclick=startRace;$('restart').onclick=()=>play(true);$('pause').onclick=pause;
onblur=()=>{keys={};if(!online&&state!=='paused')pause()};
onkeydown=e=>{
 if(e.code==='F5'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
  if(state==='race'||state==='count'){
   e.preventDefault();
   keys.F5=true;
  }else if(e.repeat)e.preventDefault();
  return;
 }
 if(e.target?.tagName==='SELECT'&&(settings.contains(e.target)||e.target===routePicker||e.target===variantPicker)&&e.code!=='KeyW'){
  if(e.code==='Escape')e.target.blur();
  return;
 }
 if(document.querySelector('dialog[open]')||['menuLanguage','accounts','garageOpen','friends','shuffle','change','prev','next','raceHome','menuHome'].includes(e.target?.id)&&['Enter','Space'].includes(e.code))return;
 if(e.target?.id==='nickname'){
  if(!e.isComposing&&(e.code==='Enter'||e.code==='Escape'))e.target.blur();
  return;
 }
 const k=e.code;
 if(['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
 if(online){if(k==='Escape'&&!e.repeat)online.leave();else keys[k]=true;return}
 if(e.repeat)return;keys[k]=true;
 if(k==='Escape'||k==='KeyP')pause();
 if((k==='Space'||k==='Enter')&&['ready','paused','finish'].includes(state)||state==='ready'&&(k==='KeyW'||k==='ArrowUp'))startRace();
 if(k==='KeyR'&&state!=='ready'){
  if(state==='finish')startRace();else play(true);
 }
};
onkeyup=e=>keys[e.code]=false;
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true};
 b.onlostpointercapture=()=>keys[b.dataset.key]=false;
}
function update(dt){
 if(online&&!online.host)return;
 if(state==='count'){clock-=dt;if(clock<=0)state='race';return}
 if(state!=='race')return;
 elapsed+=dt;
 const p=player;
 if(online){
  for(const c of cars)if(!c.out)drive(c,dt,c===player?keys:c.input);
 }else drive(p,dt,keys);
 if(!online)for(let i=1;i<=botCount;i++){
 const c=cars[i];
 if(respawn(c))continue;
 const bend=Math.abs(frame(c.s+22).f.dot(frame(c.s+12).right));
 const target=39+c.pace*2.1+9*skill-(87-36*skill)*bend;
 c.v+=clamp(Math.max(16,target)-c.v,-17*dt,(8+c.pace*.35+2*skill)*dt/(1+c.v*.021));
 c.vx=clamp((botLane(c,i)-c.x)*(c.slip>elapsed?.6:3+skill),-12,12);
 moveSideways(c,dt);
 c.s+=c.v*dt;checkHazards(c);
 if(!c.done&&c.s>=end){finishRank++;c.done=true}
 }
 for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
 const a=cars[i],b=cars[j],dz=a.s-b.s,dx=a.x-b.x;
 if(a.out||b.out||a.ghostUntil>elapsed||b.ghostUntil>elapsed||Math.abs(dz)>=4.6||Math.abs(dx)>=2.26)continue;
 const sideHit=2.26-Math.abs(dx)<4.6-Math.abs(dz);
 if(sideHit){
  const left=dx<0?a:b,right=dx<0?b:a;
  const closing=left.vx+left.shove-right.vx-right.shove;
  // Leave room for both cars even when one is against the rail.
  const center=clamp((left.x+right.x)/2,1.13-driveLimit,driveLimit-1.13);
  left.x=center-1.13;
  right.x=center+1.13;
  if(closing>0){
   const impulse=Math.min(12,closing*.78);
   left.shove=clamp(left.shove-impulse,-14,14);
   right.shove=clamp(right.shove+impulse,-14,14);
   if(closing>1)a.contact={s:(a.s+b.s)/2,x:center};
   if(!i&&closing>1)audio?.impact(Math.min(1,closing/10));
  }
 }else{
  const front=dz>0?a:b,back=dz>0?b:a;
  const overlap=4.6-Math.abs(dz);
  front.s+=overlap*.5;
  back.s-=overlap*.5;
  const impulse=Math.max(0,back.v-front.v)*.74;
  back.v-=impulse;
  front.v+=impulse;
  if(impulse>1)a.contact={s:(a.s+b.s)/2,x:(a.x+b.x)/2};
  if(!i&&impulse>1)audio?.impact(Math.min(1,impulse/14));
 }
 }
 if(online){online.checkResult();return}
 if(p.s>=end){
 state='finish';let best=elapsed;
 rememberTrack(trackId);
 upcomingTrack=nextTrackId(trackId);
 const prize=window.Garage?.reward(finishRank,botCount,raceBotLevel,lapCount);
 finishes++;
 try{playerSaves().setItem('apexFinishes',String(finishes))}catch{}
 try{best=Math.min(Number(playerSaves().getItem(bestKey))||Infinity,elapsed);playerSaves().setItem(bestKey,String(best))}catch{}
 modal(finishRank===1?tr('Победа!'):tr('Финиш · ')+finishRank+tr(' место'),tr('Время ')+format(elapsed)+tr(' · Рекорд ')+format(best)+(prize?tr('<br>Боты ур. ')+raceBotLevel+' · <em>+'+prize+' CR</em>':''),tr('ДАЛЬШЕ ❯'));
 $('message').querySelector('p').append(document.createElement('br'),tr('Далее · ')+tracks[upcomingTrack].name);
 $('change').textContent=tr('Выбрать трассу');
 }
}
const map=$('map').getContext('2d');
function xy(p){return [140+p.x*.68/trackScale,160+p.z*.64/trackScale]}
function hud(p){
 $('speed').textContent=String(Math.round(p.v*3.6)).padStart(3,'0');
 $('fill').style.width=Math.min(100,p.v*360/(online?310:p.spec?.speed||310))+'%';$('fuel').style.width=p.boost+'%';
 $('lap').textContent=clamp(Math.floor((p.s-startLine)/lengthM)+1,1,lapCount);
 $('rank').textContent=online?online.rank():state==='finish'?finishRank:1+cars.filter(c=>!c.out&&c.s>p.s).length;
 $('time').textContent=format(elapsed);
 $('count').textContent=state==='count'?Math.ceil(clock):state==='race'&&elapsed<.65?tr('ГОУ!'):'';
 map.clearRect(0,0,440,320);map.lineWidth=19;map.strokeStyle='#0b1024ab';map.stroke(line);
 map.lineWidth=7;map.strokeStyle='#fff';map.stroke(line);
 for(let i=cars.length-1;i>=0;i--){
 if(cars[i].out)continue;
 const rival=cars[i]!==p;
 map.beginPath();map.arc(...xy(point(cars[i].s)),rival?8:14,0,2*Math.PI);map.fillStyle=rival?'#fff':'#ffdc11';map.lineWidth=4;map.strokeStyle='#131726';map.fill();map.stroke();
 }
}
function draw(){
 animateHazards();
 $('effect').hidden=state!=='race'||elapsed>=effectUntil;
 if($('garageOpen'))$('garageOpen').hidden=!['ready','finish'].includes(state);
 const actions=$('menuActions')||$('friends');
 if(actions)actions.hidden=!['ready','finish'].includes(state);
 $('selector').hidden=state!=='ready';
 settings.hidden=!!online||!['ready','finish'].includes(state);
 $('raceHome').hidden=!['count','race'].includes(state);
 $('pause').hidden=!!online&&!$('raceHome').hidden;
 $('menuHome').hidden=$('change').hidden=!['finish','paused'].includes(state);
 cars.forEach((c,i)=>{
 c.o.visible=!c.out&&!c.respawnAt;
 if(c.out)return;
 const F=frame(c.s);
 c.o.position.copy(F.at(c.x,.015));if(i&&!online)c.o.rotation.y=F.yaw;
 else c.o.rotation.set(c.pitch,F.yaw-Math.atan2(c.vx+c.shove,Math.max(12,c.v))*.68-c.steer*.045,c.roll,'YXZ');
 c.lamps.color.set(c.brake>.1?0xff9590:0xff1026);
 c.flames.forEach(f=>f.visible=c.nitro);
 });

 const p=player;
 if(player.respawnAt&&state==='race'){
  $('effect').hidden=false;
  $('effect').textContent=tr('ВОЗРОЖДЕНИЕ · ')+Math.ceil(player.respawnAt-elapsed);
  $('effect').style.color='#ffdf29';
 }
 const F=frame(p.s),dist=8.15+Math.max(0,1.28-camera.aspect)*5;
 const viewDirection=keys.F5&&(state==='race'||state==='count')?-1:1;
 camera.position.copy(F.at(p.x*.94,3.36)).addScaledVector(F.f,-dist*viewDirection);
 camera.lookAt(F.at(p.x*.87,.53).addScaledVector(F.f,5.3*viewDirection));
 camera.fov+=((p.nitro?71:58+p.v*.08)-camera.fov)*.12;camera.updateProjectionMatrix();
 sky.position.copy(camera.position);
 audio?.updateSound();
 effects.draw();
 hud(p);renderer.render(scene,camera);
 online?.drawNames(p);
}
let last=performance.now();
function tick(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if($('garage')?.open){requestAnimationFrame(tick);return}
 const steps=Math.ceil(dt*100);for(let i=0;i<steps;i++)update(dt/steps);
 online?.tick(now);
 draw();requestAnimationFrame(tick);
}
draw();requestAnimationFrame(tick);








