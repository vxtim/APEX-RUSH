const fs = require('node:fs')
const read = name => fs.readFileSync(name,'utf8').replace(/\r\n/g,'\n').trim()
const source = name => read('iu-src/'+name+'.js')
function edit(text,...pairs) {
  for(const [pattern,replacement] of pairs){
    const next=text.replace(pattern,()=>replacement)
    if(next===text)throw Error('Missing source boundary '+pattern)
    text=next
  }
  return text
}
// Pinned r160 UMD build. Remove file, image and bitmap I/O, retain local canvas textures.
// Attribute slots are GL indices. The single fragment output uses its default slot 0.
const three=edit(read('three.min.js'),
 [/^console\.warn.*\n/,'!'],
 [/class zh extends Oh[\s\S]*?(?=class Hh extends jn)/,
  'class zh extends Oh{load(){throw Error("Offline renderer")}}class Gh extends zh{}'],
 [/t.ImageBitmapLoader=class[\s\S]*?(?=t.ImageLoader=)/,''],
 ['layout(location = 0) out highp','out highp'],
 [/\blocation:t.getAttribLocation/,'attributeIndex:t.getAttribLocation'],
 [/\.location\b/g,'.attributeIndex'])
const css=read('garage.css').replace(/#auth,#auth \*[\s\S]*?(?=\.language\{)/,'')
 .replace(/^.*#(?:auth|accounts).*$/gm,'')
const page=edit(read('index.html'),
 ['<meta charset','<head><meta charset'],
 [/<\/style><link[\s\S]*?(?=<canvas id="view")/,css+'\n</style></head><body>'],
 ['<main hidden>','<main>'],['id="start"','id="start" data-iu-start'],
 [/<button id="friends"[\s\S]*?(?=<button id="menuLanguage")/,''],
 [/<script src=[\s\S]*/,''])
const tracks=edit(read('tracks.js'),
 [/function playerSaves\(\)[\s\S]*?const visited=new Set/,"function playerSaves(){return playerProfile.storage}\nconst visitedKey='visited',requested=playerSaves().getItem('track')??'0';\nconst visited=new Set"],
 [/sessionStorage/g,'playerSaves()'])
const game=edit(read('game.js'),
 ['new T.WebGLRenderer','makeRenderer'],
 ['onresize=resize;resize();',`if(recording){
 renderer.setSize(1280,720,false);camera.aspect=16/9;camera.updateProjectionMatrix();
}else{onresize=resize;resize()}`],
 ['loadTrack(initialTrack);','if(!recording)loadTrack(initialTrack);'],
 ['onblur=()=>','if(!recording){\nonblur=()=>'],
 ['function update(dt){','}\nfunction update(dt){'],
 ['if(online){\n  for(const c of cars)if(!c.out)drive','if(online||recording){\n  for(const c of cars)if(!c.out)drive'],
 ['if(!online)for(let i=1;i<=botCount;i++){','if(!online&&!recording)for(let i=1;i<=botCount;i++){'],
 ['if(online){online.checkResult();return}', 'if(recording)return;\n if(online){online.checkResult();return}'],
 ['function draw(){','function draw(renderFrame=true,shotCamera){'],
 ['sky.position.copy(camera.position);','if(recording)shotCamera();\n sky.position.copy(camera.position);'],
 ['hud(p);renderer.render','if(!recording)hud(p);if(renderFrame)renderer.render'],
 ['let last=performance.now();','let last=recording?0:performance.now();'],
 ['\ndraw();requestAnimationFrame(tick);','\nif(!recording){draw();requestAnimationFrame(tick);}'],
 ["'accounts','garageOpen','friends'","'ffa','garageOpen'"],
 ['return {o,lamps,flames,style,kitFocus}', 'return {o,lamps,flames,style,kitFocus,paint}'],
 ['trackId=theme=id;', "trackId=theme=id;playerSaves().setItem('track',String(id));"],
 ['muted=!muted;', "muted=!muted;playerSaves().setItem('muted',String(muted));"],
 [/requestAnimationFrame\(tick\)/g,'animation=requestAnimationFrame(tick)'],
 ['if(online&&!online.host)return;', 'if(online&&(!online.host||!connected))return;'],
 ["state='count';clock=3;", "state='count';clock=3;paid=false;"])
const garage=edit(read('garage.js'),
 ['new T.WebGLRenderer','makeRenderer'],
 [/ function canTrade\([\s\S]*?(?= function value\()/,''],
 ['inventory,valid,canTrade,trade,','inventory,valid,'],
 [' apply();\n return {apply,reward',` if(recording)return {select(id){active=id;apply()}};
 apply();
 return {apply,reward`],
 ['const [min,max]=prizeLimits(level,laps);', "if(online||state!=='finish'||paid)return 0;\n  paid=true;\n  const [min,max]=prizeLimits(level,laps);"])
const lang=edit(read('language.js'),
 [/ try\{if\(localStorage.*$/m," root.lang=playerProfile.storage.getItem(key)||'ru';"],
 [/   try\{localStorage[\s\S]*?document.dispatchEvent.*;/,"   playerProfile.storage.setItem(key,next);\n   restartMenu();"])
 .split('\n').filter(line=>!line.startsWith('  "')||[page,game,garage,tracks,source('room'),read('garage.css')].some(s=>s.includes(line.split('"')[1]))).join('\n')
const online=read('online.js')
const controls=online.match(/const controls=.*\nconst fields=.*/)[0]
// Reuse the Pages race compatibility check, starting grid and control codec.
// PeerJS connections, invitations and trade handlers stay on Pages.
const compatible=read('friends.js').match(/function sameRace\(\)\{[^}]+\}/)[0].replace('sameRace()','sameRace(other)')
const startingGrid=online.match(/c.x=this.duel[^;]+;\s*c.s=[^;]+;/)[0].replace('this.duel','total===2')
 .replace('i<3?0:-6','-6*Math.floor(i/3)')
const applyInput=online.match(/controls.forEach\(\(key,i\)=>entry.input.*;/)[0]
const rules=[compatible,'function place(c,i,total){'+startingGrid+'}','function decode(entry,data){'+applyInput+'}'].join('\n')
const effects=edit(read('effects.js'),
 ['const reduced=matchMedia','const reduced=!recording&&matchMedia'],
 ['const w=innerWidth,h=innerHeight','const w=recording?1280:innerWidth,h=recording?720:innerHeight'],
 ['return {draw,clear}', 'return {draw,clear,overlay}'])
const script=["(function(){'use strict'",source('profile'),source('demo'),'function boot(){\nlet animation,paid=false;',lang,tracks,
 read('sound.js').replace('muted=false',"muted=playerSaves().getItem('muted')==='true'"),
 effects.replaceAll('Math.random()', 'raceRandom()'),source('renderer'),game.replaceAll('Math.random()', 'raceRandom()'),
 garage,source('shots'),controls,rules,source('room'),
 '}\nif(recording)registerDemo();else boot()\n})()'].join('\n;\n')
fs.mkdirSync('arena',{recursive:true})
fs.writeFileSync('arena/index.html',page+'<script>/*\n'+read('three.LICENSE.txt')+'\n*/\n'+three+'</script>\n<script>\n'+script+'\n</script></body></html>\n')
