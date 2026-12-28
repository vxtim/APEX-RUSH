let seed=150
function raceRandom(){
 if(!recording)return Math.random()
 seed=seed*16807%2147483647
 return seed/2147483647
}

function registerDemo(){
 document.body.inert=true
 const scenes=[
  ['copper-turn',0,5,'Торможение и резкий правый поворот',[[1,'hit']]],
  ['pendulum',0,10,'Проскочить под возвращающимся маятником',[]],
  ['turbo-strip',1,10,'Наехать на ускоритель и обойти катушку',[]],
  ['inside-pass',1,10,'Сместиться внутрь и обогнать соперника',[]],
  ['ice-pass',2,10,'На другой машине пройти по льду в горах',[]],
  ['ice-exit',2,10,'Выйти на ускоритель между ледяными глыбами',[]],
  ['last-bend',3,10,'Догнать соперника на выходе из поворота',[]],
  ['photo-finish',3,5,'Включить нитро и пересечь черту бок о бок',[]]
 ].map(([tag,act,beats,action,cues])=>({tag,act,beats,action,cues}))
 // Register before allocating the WebGL context and building the first circuit.
 let render
 globalThis.IUArenaDemo={
  bpm:150,
  music:'Инструментальный электро-брейкбит. Удар на входе в вираж, пауза под маятником, синтезаторный бас на разгоне, ледяные клавиши и двойные барабаны до финиша.',
  scenes,
  async draw(sceneIndex,frameIndex,frameCount){
   const scene=scenes[sceneIndex]
   if(!scene||!Number.isInteger(frameIndex)||frameIndex<0||frameIndex>=frameCount||frameCount!==scene.beats*12)
    throw new RangeError('Invalid recording frame')
   render??=boot()
   const offset=sceneIndex%2?scenes[sceneIndex-1].beats*12:0
   return render(scene.act,offset+frameIndex)
  }
 }
}
