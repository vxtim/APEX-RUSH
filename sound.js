'use strict';
let audio,muted=false;
function initAudio(){
 if(audio){audio.ctx.resume();return}
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)return;
 try{audio=createRaceAudio(new Context())}
 catch(error){console.warn('Audio unavailable',error)}
}

function createRaceAudio(ctx){
 const master=ctx.createGain(),compressor=ctx.createDynamicsCompressor();
 master.gain.value=0;
 compressor.threshold.value=-13;
 compressor.ratio.value=5;
 master.connect(compressor).connect(ctx.destination);
 function channel(type,hz,q=.7){
  const filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  filter.type=type;filter.frequency.value=hz;filter.Q.value=q;
  gain.gain.value=0;
  filter.connect(gain).connect(master);
  return {filter,gain};
 }
 // Eight combustion pulses per two crank revolutions, with unequal exhaust banks.
 function motor(bank){
  const real=new Float32Array(97),imag=new Float32Array(97);
  const pulses=bank?[1,.18,.16,.93,.21,.89,1,.15]:[1,.87,.95,.91,.99,.84,.97,.92];
  for(let n=1;n<real.length;n++){
   const weight=1/(1+(n/29)**2);
   pulses.forEach((strength,i)=>{
    const phase=2*Math.PI*n*(i+.018*Math.sin(i*3.7))/8;
    real[n]+=weight*strength*Math.cos(phase);
    imag[n]+=weight*strength*Math.sin(phase);
   });
  }
  const out=channel('lowpass',500),osc=ctx.createOscillator();
  osc.setPeriodicWave(ctx.createPeriodicWave(real,imag));
  osc.connect(out.filter);osc.start();
  return {...out,osc};
 }
 const exhaust=motor(true),intake=motor(false),rival=motor(false);
 const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
 const samples=buffer.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 function noise(type,hz,q){
  const out=channel(type,hz,q),src=ctx.createBufferSource();
  src.buffer=buffer;src.loop=true;src.connect(out.filter);src.start(0,Math.random()*3);
  return out;
 }
 const road=noise('bandpass',260),wind=noise('lowpass',600),rubber=noise('bandpass',1150,11);
 const hiss=noise('bandpass',3300),gravel=noise('bandpass',680);
 let lastImpact=-1;
 function impact(level){
  const t=ctx.currentTime;
  if(muted||level<.07||t-lastImpact<.09&&level<.8)return;
  lastImpact=t;
  for(const bass of [true,false]){
   const src=bass?ctx.createOscillator():ctx.createBufferSource();
   const gain=ctx.createGain(),duration=(bass?.19:.38)*(.55+level);
   if(bass){
    src.frequency.value=135;
    src.frequency.exponentialRampToValueAtTime(36,t+duration);
   }else src.buffer=buffer;
   gain.gain.setValueAtTime(level*(bass?.58:.23),t);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   src.connect(gain).connect(master);src.start(t);src.stop(t+duration);
  }
 }
 function updateSound(){
  const t=ctx.currentTime,p=player,speed=p.v/75;
  const target=(param,value,time=.035)=>param.setTargetAtTime(value,t,time);
  const volume=(layer,v)=>target(layer.gain.gain,v);
  const active=!muted&&(state==='race'||state==='count');
  target(master.gain,active?.78:0,.018);
  if(!active)return;
  const rpm=p.rpm*(1+.004*Math.sin(t*29)+.009*Math.sin(t*17)*(1-speed));
  const load=p.shift?0:p.throttle;
  for(const layer of [exhaust,intake])target(layer.osc.frequency,rpm/120,.018);
  target(exhaust.filter.frequency,230+rpm*.11+load*670);
  target(intake.filter.frequency,380+rpm*.17+load*2200);
  volume(exhaust,.29+.16*load);
  volume(intake,.065+.24*load);
  volume(road,.31*speed);
  volume(wind,.48*speed*speed);
  volume(gravel,p.curb*speed*(.26+.14*Math.sin(t*p.v*3)));
  volume(hiss,p.nitro?.12:0);
  volume(rubber,.48*p.skid);
  target(rubber.filter.frequency,880+360*p.skid+65*Math.sin(t*34));
  let nearest=28;
  for(const c of cars){
   if(c===p||c.out)continue;
   const d=Math.hypot(c.s-p.s,c.x-p.x);
   if(d>=nearest)continue;
   nearest=d;
   const closing=(p.v-c.v)*(c.s-p.s)/Math.max(1,d);
   target(rival.osc.frequency,(1000+100*c.v)/120*(1+closing/343));
  }
  volume(rival,.16*(1-nearest/28)**2);
 }
 return {ctx,impact,updateSound};
}

