'use strict'
const recording=globalThis.IUArenaRecording===true
const iu=recording?null:globalThis.IUArena
const template=document.createDocumentFragment()
for(const child of document.body.children)if(child.tagName!=='SCRIPT')template.append(child.cloneNode(true))
const values=new Map()
const ranges={track:[0,149],apexBotCount:[0,12],apexBotLevel:[1,10],apexLaps:[1,10],apexFinishes:[0,1e8]}
function acceptable(key,value){
 if(typeof value!=='string')return false
 if(Object.hasOwn(ranges,key)){
  const [min,max]=ranges[key]
  return /^\d{1,9}$/.test(value)&&+value>=min&&+value<=max
 }
 if(key==='muted')return ['true','false'].includes(value)
 if(key==='apexLanguage')return ['ru','en'].includes(value)
 if(/^apexBest-2\.25-\d{1,3}-(10|[1-9])$/.test(key))return value.length<24&&+value>0&&+value<86400
 if(key==='visited'||key==='apexGarage1'){
  if(value.length>100000)return false
  const data=JSON.parse(value)
  if(key==='visited')return Array.isArray(data)&&data.length<=150&&data.every(id=>Number.isInteger(id)&&id>=0&&id<150)
  // Garage checks each upgrade and paint value against its own catalog.
  return Number.isSafeInteger(data?.cash)&&data.cash>=0&&data.cash<=1e9&&
   Array.isArray(data.owned)&&data.owned.length<=300&&data.owned.includes(data.active)&&
   data.owned.every(id=>Number.isInteger(id)&&id>=0&&id<300)&&Array.isArray(data.levels)
 }
 return false
}
try{
 const saved=JSON.parse(iu?.storage.getItem('progress.v1')??'null')
 if(saved?.version===1)for(const [key,value] of Object.entries(saved.practice)){
  try{if(acceptable(key,value))values.set(key,value)}catch{}
 }
}catch{}
let pending=false
function savePractice(){
 pending=false
 iu?.storage.setItem('progress.v1',JSON.stringify({version:1,practice:Object.fromEntries(values)}))
}
const playerProfile=window.playerProfile={id:'local',name:'Pilot',storage:{
 getItem:key=>values.get(key)??null,
 setItem(key,value){
  if(recording||values.get(key)===value)return
  values.set(key,value)
  if(!pending){pending=true;queueMicrotask(savePractice)}
 }
}}
let joined=false,connected=false,selfId,members=new Set(),receive,refreshRoom,seq=0
iu?.on('saved',({rev})=>{if(Number.isSafeInteger(rev))document.body.dataset.saved=String(rev)})
iu?.on('room',({self,players})=>{
 selfId=typeof self==='string'?self:self?.id
 members=new Set(players.map(p=>p.id).filter(id=>typeof id==='string'))
 connected=members.has(selfId)
 refreshRoom?.()
})
iu?.on('offline',()=>{connected=false;refreshRoom?.()})
iu?.on('message',packet=>{if(connected)receive?.(packet)})
