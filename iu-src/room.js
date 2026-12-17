$('nickname').value=playerProfile.name
$('ffa').hidden=!iu
function restartMenu(){
 cancelAnimationFrame(animation)
 audio?.ctx.close()
 renderer.dispose()
 document.body.replaceChildren(template.cloneNode(true))
 document.body.className=''
 boot()
}
let accepted=0
const seen=new Map()
const validToken=n=>Number.isSafeInteger(n)&&n>0
function join(){
 if(!iu||online)return
 if(!muted)initAudio()
 keys={}
 const queue=trackId+'-'+lapCount
 const token=crypto.getRandomValues(new Uint32Array(1))[0]||1
 const offers=new Map()
 let roster=[],match=queue,slot=0,lastSend=-Infinity,deadline=0,lastSync=0

 function packet(type,extra={}){
  if(!connected)return
  iu.send({type,theme,lapCount,match,n:++seq,token,...extra})
  lastSend=performance.now()
 }
 function leave(){
  if(online.host&&state==='result')snapshot()
  else packet('leave')
  online=null;player=cars[0]
  $('pause').hidden=false
  $('effect').hidden=true
  Garage.apply()
  showMainMenu()
 }
 function grid(list){
  roster=list
  match=queue+'-'+list[0][1]
  slot=list.findIndex(r=>r[0]===selfId)
  player=cars[slot]
  online.host=slot===0
  play(true)
  cars.forEach((c,i)=>{
   c.out=i>=list.length;c.input={};c.target=null
   if(!c.out){place(c,i,list.length);Garage.paint(i,list[i][2])}
  })
  $('total').textContent=list.length
  $('track').textContent=track.name+tr(' · Онлайн')+' · P'+(slot+1)
 }
 function finish(winner){
  if(state==='result')return
  state='result';keys={}
  modal(tr('Заезд окончен'),tr('Победитель — ')+'P'+(winner+1)+' · '+format(elapsed),tr('В МЕНЮ'))
  $('start').onclick=leave
 }
 function snapshot(){
  const rows=cars.slice(0,roster.length).map(c=>fields.map(k=>typeof c[k]==='number'?Math.round(c[k]*1000)/1000:c[k]))
  packet('frame',{roster,rows,time:elapsed,count:clock,winner:online.winner})
 }
 function send(){
  if(!connected)return
  if(!roster.length)packet('ready',{car:Garage.active})
  else if(online.host)snapshot()
  else packet('input',{bits:controls.reduce((v,k,i)=>keys[k]?v|(1<<i):v,0)})
 }
 function tick(now){
  if(!connected)return
  if(!roster.length){
   for(const [id,o] of offers)if(!members.has(id)||now-o.at>1800)offers.delete(id)
   const list=[[selfId,token,Garage.active],...Array.from(offers,([id,o])=>[id,o.token,o.car])]
   list.sort((a,b)=>a[0]<b[0]?-1:1)
   if(list.length<2)deadline=0
   else if(!deadline)deadline=now+800
   else if(now>=deadline&&list[0][0]===selfId)grid(list)
  }else if(!online.host&&state!=='result'){
   for(const c of cars)if(c.target&&!c.out){
    c.s+=(c.target.s-c.s)*.48;c.x+=(c.target.x-c.x)*.48
   }
   if(now-lastSync>3000)$('track').textContent=tr('Нет соединения')
  }else if(online.host){
   for(let i=1;i<roster.length;i++)if(now-cars[i].lastInput>450)cars[i].input={}
  }
  if(now-lastSend>=(roster.length&&state!=='result'?67:300))send()
 }
 function checkResult(){
  const first=cars.filter(c=>!c.out).sort((a,b)=>b.s-a.s)[0]
  if(first.s>=end){
   online.winner=cars.indexOf(first)
   finish(online.winner)
   snapshot()
  }
 }
 online={tick,checkResult,leave,send,host:false,winner:-1,drawNames(){},
  rank:()=>1+cars.filter(c=>!c.out&&c.s>player.s).length}
 state='search'
 modal(tr('Каждый за себя'),tr('Ищем соперников…'),tr('ОТМЕНА'))
 $('start').onclick=leave
 refreshRoom=()=>{
  if(!online)return
  if(roster.length&&connected&&roster[slot][0]!==selfId){leave();return}
  if(!connected){
   $('track').textContent=tr('Нет соединения')
   keys={}
  }else{
   lastSend=-Infinity
   $('track').textContent=track.name+tr(' · Онлайн')+(roster.length?' · P'+(slot+1):'')
  }
 }
 receive=({from,data:d})=>{
  if(!online||from===selfId||!members.has(from)||!d||!sameRace(d)||!validToken(d.token)||!validToken(d.n)||d.token>4294967295)return
  const key=from+'/'+d.token
  if(d.n<=(seen.get(key)||0))return
  if(d.type==='ready'){
   if(roster.length||d.match!==queue||!Number.isInteger(d.car)||d.car<0||d.car>=300)return
   offers.set(from,{token:d.token,car:d.car,at:performance.now()})
  }else if(d.type==='leave'&&!roster.length){
   if(offers.get(from)?.token!==d.token)return
   offers.delete(from)
  }else if(d.type==='frame'){
   if(online.host||state==='result'||d.match!==queue+'-'+d.token)return
   const list=d.roster
   if(!Array.isArray(list)||list.length<2||list.length>8||
    !list.every(r=>Array.isArray(r)&&r.length===3&&typeof r[0]==='string'&&validToken(r[1])&&Number.isInteger(r[2])&&r[2]>=0&&r[2]<300)||
    list[0][0]!==from||list[0][1]!==d.token||!list.some(r=>r[0]===selfId&&r[1]===token))return
   if(roster.length?JSON.stringify(list)!==JSON.stringify(roster):
    list.some(([id],i)=>!members.has(id)||i&&id<=list[i-1][0]))return
   if(!Number.isFinite(d.time)||d.time<0||d.time>86400||!Number.isFinite(d.count)||d.count<-.2||d.count>3||
    !Number.isInteger(d.winner)||d.winner< -1||d.winner>=list.length||!Array.isArray(d.rows)||d.rows.length!==list.length)return
   const limits=[[-18,end+5],[-11,11],[0,100],[-70,70],[-15,15],[0,100],null,[0,9000],[0,1],[0,1],[0,1],[0,1],[-1,1],[-2,2],[-2,2],[0,1],null,[0,86402]]
   if(!d.rows.every(row=>Array.isArray(row)&&row.length===fields.length&&limits.every((range,j)=>range?
    Number.isFinite(row[j])&&row[j]>=range[0]&&row[j]<=range[1]:typeof row[j]==='boolean')))return
   if(d.winner>=0&&(d.count>0||d.time<=0||d.rows[d.winner][0]<end-.001))return
   if(!roster.length)grid(list)
   else if(d.time<elapsed||d.count>clock)return
   if(performance.now()-lastSync>3000)refreshRoom()
   lastSync=performance.now()
   clock=d.count;elapsed=d.time;state=clock>0?'count':'race'
   d.rows.forEach((row,i)=>{
    const c=cars[i]
    c.target={s:row[0],x:row[1]}
    fields.forEach((field,j)=>{
     if(j>=2||Math.abs(c[field]-row[j])>10||d.winner>=0)c[field]=row[j]
    })
   })
   if(d.winner>=0)finish(d.winner)
  }else{
   const i=roster.findIndex(r=>r[0]===from&&r[1]===d.token)
   if(i<0||d.match!==match||state==='result')return
   if(d.type==='leave'){
    if(i===0){leave();return}
    cars[i].out=true
   }else if(d.type==='input'&&online.host&&!cars[i].out&&Number.isInteger(d.bits)&&d.bits>=0&&d.bits<2**controls.length){
    cars[i].lastInput=performance.now()
    decode(cars[i],d.bits)
   }else return
  }
  if(seen.size>=256&&!seen.has(key))seen.delete(seen.keys().next().value)
  seen.set(key,d.n);accepted++
 }
 if(!joined){joined=true;iu.join()}
 refreshRoom()
}
$('ffa').onclick=join
globalThis.IUArenaTest={
 state:()=>state,save:savePractice,progress:()=>trackId,
 join,send:()=>online?.send(),received:()=>accepted
}
