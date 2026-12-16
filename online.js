'use strict';

// One public queue per circuit and lap count. The first browser to claim its ID runs the race.
const controls=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space'];
const fields=['s','x','v','vx','shove','boost','nitro','rpm','shift','throttle','curb','skid','steer','roll','pitch','brake','out','respawnAt'];
const nickname=$('nickname');
function cleanName(value){
 if(typeof value!=='string')return '';
 return value.slice(0,16).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f<>]/g,'').trim().replace(/\s+/g,' ');
}
if(window.playerProfile)nickname.value=playerProfile.name;
const pauseIcon=$('pause').innerHTML;
$('ffa').onclick=()=>{
 if(online)return;
 if(!muted)initAudio();
 online=new PublicRace();
 online.search();
};

class PublicRace{
 constructor(){
  this.name=window.playerProfile?.name??cleanName(nickname.value);
  this.names=[];
  this.tags=[];
  this.position=V(0,0,0);
  this.queue='apexrush-ffa-v5-track-'+theme+'-laps-'+lapCount;
  this.host=false;
  this.links=new Map();
  this.lastSend=0;
  this.lastSeen=performance.now();
  this.deadline=0;
  this.total=1;
  this.slot=0;
 }
 search(){
  keys={};
  state='search';
  cars[0].style({color:0xffbb00});
  $('track').textContent=track.name+tr(' · Онлайн');
  $('pause').textContent='×';
  $('pause').className='exit';
  $('pause').setAttribute('aria-label',tr('Выйти из сети'));
  $('start').onclick=()=>this.leave();
  modal(tr('Каждый за себя'),tr('Ищем соперников…'),tr('ОТМЕНА'));
  this.connect(true);
 }
 connect(claim){
  if(online!==this)return;
  this.lastSeen=performance.now();
  const id=claim?this.queue:'apex-'+Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');
  let peer;
  try{peer=this.peer=new Peer(id)}
  catch{this.fail();return}
  const current=()=>online===this&&this.peer===peer&&!this.ended;
  peer.on('error',e=>{
   if(!current())return;
   if(claim&&e.type==='unavailable-id'){
    this.peer=null;
    peer.destroy();
    this.connect(false);
   }else if(!claim&&e.type==='peer-unavailable'){
    this.retry();
   }else if(!this.host||e.type!=='webrtc')this.fail();
  });
  peer.on('connection',link=>{
   if(!current()||!this.host||state!=='search'||link.serialization!=='json'){link.close();return}
   link.on('open',()=>{
    if(!current()||state!=='search'||this.links.size>=5){link.close();return}
    this.links.set(link,{name:cleanName(link.metadata?.name),input:{},seen:performance.now()});
    this.lobby();
   });
   link.on('data',data=>{
    const entry=this.links.get(link);
    if(!entry||!Number.isInteger(data))return;
    entry.seen=performance.now();
    controls.forEach((key,i)=>entry.input[key]=!!(data&(1<<i)));
   });
   const drop=()=>{
    const entry=this.links.get(link);
    if(!current()||!entry)return;
    this.links.delete(link);
    if(entry.car)entry.car.out=true;
    else this.lobby();
   };
   link.on('close',drop);
   link.on('error',drop);
  });
  peer.on('open',()=>{
   if(!current())return;
   if(claim){
    this.host=true;
    this.lobby();
    return;
   }
   const link=this.link=peer.connect(this.queue,{metadata:{name:this.name},reliable:true,serialization:'json'});
   link.on('data',data=>{
    if(!current())return;
    this.lastSeen=performance.now();
    this.receive(data);
   });
   link.on('close',()=>{
    if(!current())return;
    if(state==='search')this.retry();
    else this.fail();
   });
   link.on('error',()=>{if(current())this.fail()});
  });
  peer.on('disconnected',()=>{
   if(current()&&this.host&&state==='search'&&!peer.destroyed)this.fail();
  });
 }
 retry(){
  const peer=this.peer;
  this.peer=this.link=null;
  peer.destroy();
  setTimeout(()=>this.connect(true),500);
 }
 lobby(){
  this.total=this.links.size+1;
  const names=[this.name,...Array.from(this.links.values(),entry=>entry.name)].map((name,i)=>name||tr('Игрок ')+(i+1));
  this.names=names.map((name,i)=>names.indexOf(name)===names.lastIndexOf(name)?name:name+' #'+(i+1));
  if(this.total===1)this.deadline=0;
  else if(!this.deadline)this.deadline=performance.now()+12000;
  const seconds=Math.max(0,Math.ceil((this.deadline-performance.now())/1000));
  if(this.total===6||this.deadline&&seconds===0){
   this.begin(0,this.total);
   let slot=0;
   for(const [link,entry] of this.links){
    entry.car=cars[++slot];
    entry.car.input=entry.input;
    link.send({start:slot,total:this.total,names:this.names});
   }
   // Release the queue ID while established WebRTC channels keep running.
   this.peer.disconnect();
   return;
  }
  this.waiting(this.total,seconds);
  for(const link of this.links.keys())link.send({waiting:this.total,seconds,names:this.names});
 }
 waiting(n,seconds){
  $('message').innerHTML=tr('<h1>Каждый за себя</h1><p>')+track.name+' · '+lapLabel(lapCount)+' · '+n+' / 6<br>'+
   (seconds?tr('До старта ')+seconds+tr(' с'):tr('Ждём соперников на этой трассе…'))+'</p>';
  const roster=document.createElement('p');
  roster.textContent=this.names.join(' · ');
  $('message').append(roster);
 }
 begin(slot,total){
  this.slot=slot;
  $('pause').title=this.host?tr('Выйти и завершить заезд для всех'):tr('Выйти из заезда');
  this.total=total;
  player=cars[slot];
  play(true);
  cars.forEach((c,i)=>{
   c.out=i>=total;
   c.x=this.duel?(i?2:-2):(i%3-1)*4;
   c.s=i<3?0:-6;
  });
  this.tags=this.names.map(name=>{
   const tag=document.createElement('span');
   tag.className='racerName';
   tag.textContent=name;
   tag.hidden=true;
   document.body.insertBefore(tag,document.querySelector('main'));
   return tag;
  });
  $('track').textContent=this.names[slot]+' · '+track.name;
  $('total').textContent=total;
 }
 receive(data){
  if(!data||typeof data!=='object')return;
  if(state==='search'){
   const count=data.waiting??data.total;
   if(!Number.isInteger(count)||count<1||count>6)return;
   this.names=Array.from({length:count},(_,i)=>cleanName(data.names?.[i])||tr('Игрок ')+(i+1));
   if(Number.isInteger(data.waiting)&&Number.isInteger(data.seconds))this.waiting(data.waiting,data.seconds);
   if(Number.isInteger(data.start)&&Number.isInteger(data.total)&&data.start>0&&data.start<data.total&&data.total<=6)this.begin(data.start,data.total);
   return;
  }
  if(!Array.isArray(data.rows)||data.rows.length!==this.total||
     !Number.isFinite(data.time)||!Number.isFinite(data.clock))return;
  const wasRespawning=player.respawnAt;
  for(let i=0;i<this.total;i++){
   const row=data.rows[i];
   if(!Array.isArray(row)||row.length!==fields.length||!row.every(x=>typeof x==='boolean'||Number.isFinite(x)))return;
   fields.forEach((key,j)=>cars[i][key]=row[j]);
  }
  elapsed=data.time;
  clock=data.clock;
  state=clock>0?'count':'race';
  if(!wasRespawning&&player.respawnAt)audio?.impact(1);
  if(Number.isInteger(data.winner))this.result(data.winner);
 }
 drawNames(focus){
  this.tags.forEach((tag,i)=>{
   const c=cars[i];
   tag.hidden=c.out||c.respawnAt||c===focus||this.ended||c.o.position.distanceTo(camera.position)>105;
   if(tag.hidden)return;
   const v=this.position.copy(c.o.position);
   v.y+=2.25;
   v.project(camera);
   tag.hidden=v.z<0||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1;
   if(!tag.hidden)tag.style.transform='translate('+((1+v.x)*innerWidth/2)+'px,'+((1-v.y)*innerHeight/2)+'px) translate(-50%,-100%)';
  });
 }
 rank(){
  return player.out?'–':1+cars.filter(c=>!c.out&&c.s>player.s).length;
 }
 checkResult(){
  const live=cars.filter(c=>!c.out).sort((a,b)=>b.s-a.s);
  if(live.length>1&&live[0].s<end)return;
  const winner=cars.indexOf(live[0]);
  this.broadcast(winner);
  this.result(winner);
 }
 broadcast(winner){
  const rows=cars.slice(0,this.total).map(c=>fields.map(key=>c[key]));
  for(const link of this.links.keys())if(link.open)link.send({time:elapsed,clock,rows,winner});
 }
 result(winner){
  this.ended=true;
  state='result';
  const title=winner===this.slot?tr('Победа!'):tr('Заезд окончен');
  const text=this.names[winner]?tr('Победитель — ')+this.names[winner]:tr('Ничья');
  modal(title,'',tr('В МЕНЮ'));
  $('message').querySelector('p').textContent=text+' · '+format(elapsed);
 }
 tick(now){
  if(this.ended)return;
  if(!this.host&&now-this.lastSeen>18000){this.fail();return}
  if(now-this.lastSend<(state==='search'?500:33))return;
  this.lastSend=now;
  if(this.host){
   for(const [link,entry] of this.links)if(now-entry.seen>15000)link.close();
   if(state==='search')this.lobby();
   else this.broadcast();
  }else if(this.link?.open){
   this.link.send(controls.reduce((bits,k,i)=>keys[k]?bits|(1<<i):bits,0));
  }
 }
 fail(){
  this.ended=true;
  state='offline';
  this.peer?.destroy();
  modal(tr('Нет соединения'),tr('Проверьте интернет и попробуйте снова.'),tr('В МЕНЮ'));
 }
 leave(){
  const completed=state==='result';
  this.ended=true;
  if(this.duel)cars[1].style({color:0x1364ff});
  this.tags.forEach(tag=>tag.remove());
  online=null;
  window.Garage?.apply();
  this.peer?.destroy();
  player=cars[0];
  keys={};
  state='ready';
  if(completed){
   rememberTrack(trackId);
   // All participants return to the same next circuit.
   selectTrack(1);
  }else showMainMenu();
  $('pause').title='';
  $('pause').innerHTML=pauseIcon;
  $('pause').className='';
  $('pause').setAttribute('aria-label',tr('Пауза'));
 }
}
