'use strict';
const tr=window.translate??(text=>text);
const tracks=[
 {name:tr('Красный каньон'),ground:0xe79952,fog:0xffd9b1,
 points:[[0,80],[0,-40],[-20,-140],[50,-215],[175,-200],[258,-130],[230,-45],[141,4],[140,70],[222,146],[148,215],[37,190]]
},
 {name:tr('Ледяной перевал'),ground:0xd4eaff,fog:0xc6eaff,
 points:[[0,80],[0,-50],[44,-173],[137,-211],[233,-149],[162,-57],[233,27],[246,134],[171,208],[97,139],[28,162]]
},
 {name:tr('Неоновый порт'),ground:0x29234e,fog:0x725699,
 points:[[0,80],[0,-60],[25,-175],[125,-187],[154,-68],[239,-25],[250,122],[196,192],[44,192]]
},
 {name:tr('Вулкан'),ground:0x412130,fog:0xf77946,
 points:[[0,80],[0,-75],[-19,-170],[65,-205],[129,-125],[221,-163],[256,-70],[201,25],[239,145],[156,205],[48,182]]
}
];
// Each circuit starts on the same straight so the grid fits before the first bend.
function roundedCircuit(bends){
 const points=[[0,80],[0,-50],...bends];
 return points.flatMap(([x,z],i)=>{
  const [nextX,nextZ]=points[(i+1)%points.length];
  return [.25,.75].map(t=>[x+(nextX-x)*t,z+(nextZ-z)*t]);
 });
}
const circuits=[
 [tr('Песчаная петля'),0,[[12,-165],[100,-206],[249,-154],[284,-46],[182,-6],[121,-70],[66,3],[160,94],[236,153],[153,211],[31,176]]],
 [tr('Северный ветер'),1,[[-65,-145],[25,-207],[163,-183],[264,-98],[193,-15],[266,81],[197,195],[74,192]]],
 [tr('Ночной экспресс'),2,[[30,-182],[142,-205],[285,-172],[323,-51],[314,118],[241,195],[99,194],[35,162]]],
 [tr('Огненная дуга'),3,[[55,-163],[183,-205],[281,-139],[172,-75],[90,-12],[188,39],[282,125],[216,201],[71,177]]],
 [tr('Долина ветров'),0,[[-85,-134],[-4,-210],[107,-140],[212,-205],[296,-94],[253,22],[312,139],[214,199],[110,115],[8,190],[-89,158]]],
 [tr('Белая гряда'),1,[[50,-111],[55,-202],[158,-198],[236,-124],[157,-33],[245,43],[153,110],[168,192],[65,194]]],
 [tr('Киберкольцо'),2,[[7,-155],[91,-192],[140,-96],[238,-123],[314,-44],[296,64],[197,77],[141,190],[29,179]]],
 [tr('Край кратера'),3,[[-82,-137],[25,-196],[215,-183],[311,-86],[303,106],[181,198],[105,128],[199,38],[139,-35],[65,39],[14,189],[-80,147]]],
 [tr('Медный хребет'),0,[[81,-186],[201,-199],[291,-125],[220,-32],[123,-53],[85,39],[201,108],[277,183],[148,200],[30,157]]],
 [tr('Полярная ночь'),1,[[-24,-160],[82,-212],[201,-174],[298,-32],[195,83],[80,202],[-32,171]]],
 [tr('Лазерный квартал'),2,[[5,-156],[87,-198],[166,-115],[283,-120],[317,-18],[211,14],[155,95],[266,142],[171,209],[47,174]]],
 [tr('Магма'),3,[[41,-183],[160,-167],[246,-206],[327,-89],[223,-5],[320,105],[244,188],[133,150],[8,194],[-77,144]]],
 [tr('Сухое русло'),0,[[54,-112],[31,-200],[130,-210],[263,-147],[209,-54],[294,51],[189,119],[87,198],[-17,166]]],
 [tr('Ледяная игла'),1,[[8,-154],[104,-214],[185,-165],[123,-65],[219,4],[308,126],[199,198],[125,94],[51,166]]],
 [tr('Ультрафиолет'),2,[[-102,-132],[-19,-194],[96,-185],[198,-94],[317,-75],[302,44],[175,26],[157,149],[66,204],[-50,161]]],
 [tr('Пепельный склон'),3,[[65,-152],[184,-208],[311,-125],[292,33],[199,158],[96,199],[37,148]]],
 [tr('Золотая миля'),0,[[37,-177],[137,-208],[235,-147],[248,23],[238,153],[145,209],[38,175]]],
 [tr('Снежный лабиринт'),1,[[-87,-121],[-9,-206],[99,-128],[203,-197],[289,-110],[183,-39],[276,52],[194,187],[117,111],[28,190],[-81,154]]],
 [tr('Высокий вольтаж'),2,[[17,-159],[134,-188],[293,-181],[324,-82],[198,-62],[105,-8],[214,55],[312,105],[248,193],[61,192]]],
 [tr('Лавовый разлом'),3,[[93,-135],[198,-211],[305,-138],[232,-45],[302,65],[228,194],[135,134],[123,24],[47,44],[5,198],[-103,162]]],
 [tr('Гранд-финал'),2,[[-91,-126],[-11,-204],[112,-166],[221,-205],[326,-116],[227,-46],[140,-79],[98,12],[206,47],[318,114],[231,202],[110,146],[2,201],[-98,152]]],
 [tr('Кактусовый путь'),0,[[-62,-130],[-28,-208],[122,-202],[223,-110],[295,-196],[355,-106],[287,5],[182,-15],[118,67],[266,123],[225,210],[51,186]]],
 [tr('Северная станция'),1,[[0,-194],[167,-190],[169,-77],[308,-80],[338,197],[211,205],[190,44],[96,45],[92,186],[0,183]]],
 [tr('Турбозавод'),2,[[-108,-120],[-85,-202],[47,-203],[118,-91],[211,-199],[328,-128],[237,-17],[345,81],[261,185],[170,44],[94,178],[-39,211]]],
 [tr('Литейная'),3,[[22,-156],[118,-222],[313,-152],[310,-30],[94,-57],[112,46],[320,56],[345,179],[74,204]]],
 [tr('Старый рудник'),0,[[-111,-113],[-97,-203],[314,-204],[338,-99],[178,-93],[115,7],[312,66],[282,176],[128,203],[57,179],[-27,157]]],
 [tr('Холодный фронт'),1,[[45,-208],[146,-133],[248,-218],[375,-106],[297,12],[347,114],[214,218],[153,75],[23,212],[-62,147]]],
 [tr('Ретрорайон'),2,[[0,-200],[105,-200],[106,-57],[203,-57],[202,-197],[324,-196],[321,179],[97,179],[99,72]]],
 [tr('Огненная шахта'),3,[[-114,-122],[-24,-220],[132,-212],[335,-98],[180,15],[340,115],[277,209],[110,107],[-4,205]]],
 [tr('Затерянный храм'),0,[[-31,-204],[94,-208],[192,-29],[273,-198],[371,-118],[316,62],[166,215],[107,101],[-5,179]]],
 [tr('Зимний кубок'),1,[[-104,-180],[47,-222],[118,-116],[332,-169],[345,-25],[164,6],[340,127],[209,209],[36,187]]],
 [tr('Звуковая волна'),2,[[81,-209],[198,-50],[301,-195],[375,-74],[270,53],[195,206],[127,40],[36,212],[-94,143]]],
 [tr('Кипящее озеро'),3,[[-73,-208],[93,-207],[312,-123],[354,45],[233,216],[160,93],[254,-15],[118,-87],[80,137],[-37,207]]],
 [tr('Круг удачи'),0,[[-94,-124],[-6,-204],[340,-190],[366,-9],[211,-90],[95,-3],[176,101],[323,25],[351,189],[-6,210]]],
 [tr('Снежный парк'),1,[[-70,-204],[125,-156],[232,-218],[369,-118],[222,-41],[99,-68],[127,87],[260,17],[350,183],[151,198],[56,166],[-46,163]]],
 [tr('Орбитальное шоссе'),2,[[29,-149],[181,-219],[352,-127],[378,48],[215,205],[76,201],[-42,161]]],
 [tr('Чёрное стекло'),3,[[-108,-162],[64,-200],[181,-93],[306,-194],[367,-65],[121,31],[130,157],[255,60],[354,173],[61,220]]],
 [tr('Шоссе 77'),0,[[0,-199],[355,-203],[351,-77],[168,99],[355,110],[347,207],[17,204]]],
 [tr('Зимняя почта'),1,[[-115,-127],[-83,-216],[116,-125],[214,-215],[365,-134],[300,-6],[341,170],[213,201],[177,37],[89,44],[55,202],[-93,177]]],
 [tr('Световой тоннель'),2,[[74,-221],[177,-180],[168,7],[266,-26],[279,-183],[368,-137],[359,165],[214,209],[127,122],[-21,196]]],
 [tr('Пылающий перевал'),3,[[-95,-178],[91,-210],[339,-153],[287,-47],[161,-109],[91,-8],[212,76],[311,15],[366,134],[173,218],[22,163]]],
 [tr('Соляная равнина'),0,[[-97,-190],[240,-206],[381,-13],[266,209],[34,192],[170,95],[232,-10],[136,-106],[75,104],[3,181]]],
 [tr('Морозный лес'),1,[[0,-209],[175,-207],[358,-67],[342,93],[224,-43],[119,-61],[164,54],[278,202],[87,215],[-46,153]]],
 [tr('Микросхема'),2,[[0,-107],[121,-106],[124,-216],[344,-215],[345,-102],[239,-102],[239,0],[346,0],[348,195],[105,201],[103,89]]],
 [tr('Солнечная кузня'),3,[[-110,-174],[119,-218],[142,-90],[273,-194],[377,-64],[249,-4],[351,130],[229,208],[109,105],[-12,196]]],
 [tr('Суперфинал'),2,[[-92,-109],[-34,-217],[113,-115],[203,-221],[359,-183],[243,-35],[365,100],[282,213],[170,60],[101,196],[-81,190]]]
];
for(const [name,style,bends] of circuits){
 tracks.push({...tracks[style],name,style,points:roundedCircuit(bends)});
}
// Each row follows the circuit order above. X is the track's own obstacle.
// W wall, D drums, S sliding barrier, P pendulum, I ice, B boost.
const courseDesigns=[
 ['boulder',tr('Горные валуны'),'roll',3.8,1.04,0xc5522e,0xffd465,'XDBWDXBDSWXB'],
 ['shards',tr('Ледяные глыбы'),'fixed',5.4,1.2,0x268ed9,0xb2faff,'XIWBXIDBSIXW'],
 ['cargo',tr('Грузовые контейнеры'),'lift',5.6,1.4,0x095f9e,0xff49ba,'XSBDSXWBSPDX'],
 ['vent',tr('Лавовые гейзеры'),'rise',3.8,1.85,0xc23014,0xffaf21,'XPSBXDWXSPBD'],
 ['pyramid',tr('Песчаные пирамиды'),'fixed',4.8,1.2,0xd5842b,0xffe46c,'XBDWXSBDXWDB'],
 ['snowball',tr('Снежные лавины'),'roll',4.4,1.21,0x2973af,0x66fbef,'XISDBXIWBIPX'],
 ['tram',tr('Ночные вагоны'),'sweep',6.2,1.22,0x404c99,0xff9149,'XBDXSWBPXSDW'],
 ['hoop',tr('Огненные диски'),'roll',4.2,1.43,0xaf2b30,0xff7a27,'XPBXSDBWPXSW'],
 ['fan',tr('Ветряные турбины'),'fixed',4.6,1.8,0x946343,0x65ffda,'XSWBXDBPSXBD'],
 ['ridge',tr('Ледяные гребни'),'sweep',5.2,0.89,0x507edf,0xdefdff,'XIWBDXISXWBI'],
 ['drone',tr('Дроны'),'lift',5,1.67,0x3d287e,0x25ffd7,'XSDBXPWSBXDP'],
 ['basalt',tr('Базальтовые колонны'),'fixed',5.8,1.1,0x582139,0xff4726,'XPDXSWDBXPSB'],
 ['spool',tr('Кабельные катушки'),'roll',3.6,1.19,0xa34b28,0xffb567,'XWDPSBXDSWXB'],
 ['moon',tr('Полярные сферы'),'lift',3.6,1.23,0x153870,0x8cffba,'XPIBXSIWIBXD'],
 ['laser',tr('Лазерные решётки'),'sweep',5.8,1.63,0x741e79,0xff335e,'XSBXWPSDBXSB'],
 ['lavaRock',tr('Магмовые шары'),'roll',4.6,0.97,0x832d15,0xffe32b,'XWDPBXSPDWBX'],
 ['driftwood',tr('Брёвна'),'fixed',5.4,1,0x855334,0xefcf91,'XDBXSWWBXDBS'],
 ['icicle',tr('Падающие сосульки'),'lift',4.6,1.57,0x3065ac,0x54ebff,'XIBXPIWDBXSI'],
 ['prism',tr('Неоновые призмы'),'sweep',4.4,1.39,0x5d31b8,0xee70ff,'XSWXBDPSDXBP'],
 ['ash',tr('Пепельные вихри'),'sweep',3.6,1.06,0x5d505b,0xff955d,'XDBXPSWDXBSP'],
 ['gold',tr('Золотые слитки'),'fixed',5.6,1,0xac7629,0xffe13f,'XBWXDBPSBXWD'],
 ['snowman',tr('Снеговики'),'sweep',3.8,1.29,0x216bb8,0xff699a,'XIWBXSIDIXBP'],
 ['coil',tr('Электрокатушки'),'fixed',4.8,1.9,0x1241b9,0xfff758,'XSPBDXSBXWPS'],
 ['fissure',tr('Мосты над лавой'),'lift',6,1.27,0xac2325,0xff602c,'XPWXSBPDXSBD'],
 ['crown',tr('Врата чемпионов'),'sweep',6.4,1.5,0x391b7c,0xffdb48,'XSIWBPXDSIPBXW'],
 ['cacti',tr('Гигантские кактусы'),'fixed',4.8,1,0x397849,0xffdb71,'XDBXPSBXWSDW'],
 ['cabin',tr('Кабины канатки'),'lift',4.6,1.34,0xbc3938,0x9ffaff,'XIBDXWPIXBSW'],
 ['gear',tr('Шестерни'),'roll',4.4,1.22,0x334871,0xffd024,'XPSDBXWDPSXB'],
 ['press',tr('Прессы'),'lift',5.4,1.71,0x923632,0xff9524,'XBPXWSDBPXDW'],
 ['cart',tr('Вагонетки'),'sweep',4.8,1.04,0x825737,0xffca45,'XWSBPXDBXSPD'],
 ['flake',tr('Снежные колёса'),'roll',4.2,1.39,0x2374c9,0xf6ffff,'XBIWSXIBDPXI'],
 ['pixel',tr('Пиксельные монстры'),'sweep',4.6,1.57,0x9416c9,0x46ff9b,'XSBDPWXBXSDB'],
 ['spikes',tr('Раскалённые шипы'),'rise',5,1.68,0x9d2a17,0xffcf20,'XPSDWBXDPXSB'],
 ['idol',tr('Каменные идолы'),'fixed',4.2,1,0x9f623d,0x7cffca,'XWDBXSPWBXDP'],
 ['puck',tr('Хоккейные шайбы'),'sweep',4,1.36,0x254083,0x4ff6fb,'XDISBXWPXIBD'],
 ['speaker',tr('Колонки'),'lift',4.4,1.27,0x41286e,0xff65bc,'XBSXPDWBDXSW'],
 ['bubble',tr('Пузыри магмы'),'rise',4.2,1.49,0xbe211e,0xffe072,'XWDPSXBDWXPB'],
 ['dice',tr('Игральные кости'),'sweep',3.6,1.53,0xae183a,0xfff9bc,'XDBPWXSBPXWD'],
 ['penguin',tr('Пингвины'),'sweep',3.2,1.12,0x112946,0xffbb30,'XBDIWSXPIBXD'],
 ['saucer',tr('Летающие тарелки'),'lift',5.6,1.42,0x1c628a,0xbaff45,'XWBSXDSBPXWD'],
 ['obsidian',tr('Обсидиановые плиты'),'rise',5.2,1.6,0x31213e,0xfb397d,'XSPDXBWXSDBP'],
 ['tyre',tr('Грузовые шины'),'roll',4.6,1.17,0x363749,0xffed55,'XDBWSXWBSPXD'],
 ['gift',tr('Коробки с бантом'),'lift',4,1.28,0xbb2051,0x6affb2,'XIWBXDISBXPW'],
 ['pulse',tr('Световые панели'),'sweep',5.8,1.62,0x122155,0x45eaff,'XSDWPXBDXPSB'],
 ['lantern',tr('Огненные фонари'),'lift',3.8,1.55,0xc2360a,0xffdc81,'XPDBXSBDWXSP'],
 ['bales',tr('Тюки сена'),'fixed',5.4,1,0xc18e35,0xfff2c3,'XBWDSXBPWDXB'],
 ['fir',tr('Снежные ели'),'fixed',5.2,1,0x146766,0x9afff6,'XIPWBSXIDPXB'],
 ['chip',tr('Процессоры'),'sweep',4.8,1.33,0x116259,0xfbff46,'XWBSXPDWXBDS'],
 ['sun',tr('Солнечные диски'),'roll',4.8,1.24,0xee4814,0xffe384,'XDBSXWPSBXWD'],
 ['cup',tr('Гоночные кубки'),'lift',4.8,1.72,0xb77319,0xffe945,'XBPDSXWIBXPSDW']
];
const standardHazards={W:'block',D:'barrels',S:'slide',P:'ball',I:'ice',B:'boost'};
for(const [id,[feature,info,motion,width,rate,body,accent,layout]] of courseDesigns.entries()){
 const hazards=Array.from(layout,code=>code==='X'?feature:standardHazards[code]);
 Object.assign(tracks[id],{feature,info,motion,width,rate,body,accent,edge:accent,hazards});
}
// Join a north, east and south section. The grid and finish straight stay fixed.
const routeSections=[
 [
  [
   [[0,-206],[280,-206]],
   [[-82,-165],[36,-212],[275,-158]],
   [[34,-138],[164,-218],[280,-205]],
   [[-36,-210],[123,-154],[272,-211]],
   [[-104,-133],[-18,-217],[273,-213]]
  ],
  [
   [[376,-115],[376,109]],
   [[380,-146],[276,10],[375,139]],
   [[370,-28],[332,44],[378,126]],
   [[383,-90],[300,-29],[339,107]],
   [[374,-182],[365,32],[314,121]]
  ],
  [
   [[257,204],[0,204]],
   [[227,175],[83,220],[-56,147]],
   [[249,219],[123,110],[-31,204]],
   [[295,212],[30,186],[-55,148]],
   [[195,202],[82,122],[4,193]]
  ]
 ],
 [
  [
   [[-105,-135],[-50,-216],[76,-108],[170,-214],[269,-163]],
   [[0,-210],[111,-212],[127,-74],[223,-206],[287,-181]],
   [[-62,-203],[59,-162],[164,-218],[175,-77],[262,-166]],
   [[61,-112],[7,-211],[154,-201],[218,-106],[271,-200]],
   [[-107,-189],[24,-216],[113,-82],[165,-204],[285,-162]]
  ],
  [
   [[376,-108],[195,-9],[375,54],[321,130]],
   [[381,-134],[310,-47],[374,39],[251,65],[302,143]],
   [[372,-97],[262,-25],[379,99],[291,168]],
   [[377,-154],[322,-36],[191,16],[323,73],[371,169]],
   [[383,-92],[280,43],[379,107],[316,181]]
  ],
  [
   [[238,210],[164,114],[83,211],[4,164]],
   [[185,209],[100,37],[49,189],[-53,157]],
   [[212,213],[164,125],[93,96],[39,212],[-34,154]],
   [[230,194],[137,48],[52,213],[-55,147]],
   [[232,202],[201,111],[79,213],[-39,178]]
  ]
 ]
];
function routeBends(id,variant){
 const sections=routeSections[variant-1];
 const index=(id*(variant===1?17:23)+variant*3)%50;
 const north=index%5,east=Math.floor(index/5)%5;
 const south=(north+east+Math.floor(index/25))%5;
 return [...sections[0][north],...sections[1][east],...sections[2][south]];
}
// Keep the original IDs for saved records and multiplayer. All peers build the same layouts.
const venues=tracks.slice();
const routeNames=[tr('Классика'),tr('Скоростной'),tr('Серпантин')];
function routeId(venue,variant){return variant*venues.length+venue}
venues.forEach((t,venue)=>Object.assign(t,{venue,variant:0,style:t.style??venue}));
for(let variant=1;variant<routeNames.length;variant++){
 for(const base of venues){
  const {venue,feature}=base;
  const points=roundedCircuit(routeBends(venue,variant));
  const hazards=base.hazards.slice(1);
  if(variant===1){
   hazards.reverse();
   // Trade one stationary obstacle for a longer acceleration opportunity.
   const i=hazards.findIndex(kind=>kind==='block'||kind==='barrels');
   if(i>=0)hazards[i]='boost';
  }else{
   hazards.push(...hazards.splice(0,3));
   hazards.push('slide');
  }
  hazards.unshift(feature);
  tracks.push({...base,variant,points,hazards,name:base.name+' · '+routeNames[variant]});
 }
}
function playerSaves(){return window.playerProfile?.storage??localStorage}
const visitedKey='apexVisitedTracks'+(window.playerProfile?'.'+window.playerProfile.id:'');
let requested=new URLSearchParams(location.search).get('track');
try{
 const savedTrack=sessionStorage.getItem('apexLanguageTrack');
 if(savedTrack!==null){
  requested=savedTrack;
  sessionStorage.removeItem('apexLanguageTrack');
 }
}catch{}
const visited=new Set();
try{
 const saved=JSON.parse(sessionStorage.getItem(visitedKey));
 if(Array.isArray(saved))for(const id of saved)if(Number.isInteger(id)&&tracks[id])visited.add(id);
}catch{}
function rememberTrack(id){
 if(visited.size===tracks.length)visited.clear();
 visited.add(id);
 try{sessionStorage.setItem(visitedKey,JSON.stringify([...visited]))}catch{}
}
function nextTrackId(current){
 const ids=tracks.map((_,i)=>i).filter(i=>i!==current);
 const unseen=ids.filter(i=>!visited.has(i));
 const available=unseen.length?unseen:ids;
 const otherVenues=available.filter(i=>tracks[i].venue!==tracks[current]?.venue);
 const choices=otherVenues.length?otherVenues:available;
 return choices[Math.floor(Math.random()*choices.length)];
}
const initialTrack=requested!==null&&/^\d+$/.test(requested)&&tracks[Number(requested)]
 ?Number(requested):nextTrackId([...visited].at(-1));
let trackId,track,biome,theme;
const trackScale=2.25,roadHalf=11,driveLimit=roadHalf-.77;
function loadLaps(){
 try{
  const n=Number(playerSaves().getItem('apexLaps'));
  if(Number.isInteger(n)&&n>=1&&n<=10)return n;
 }catch{}
 return 5;
}
let lapCount=loadLaps();
const lapLabel=n=>n+' '+(n===1?tr('круг'):n<=4?tr('круга'):tr('кругов'));
function selectTrack(step){
 loadTrack(routeId((track.venue+step+venues.length)%venues.length,track.variant));
}
function randomTrack(){
 loadTrack(nextTrackId(trackId));
}
// Models use local coordinates with +Z facing approaching traffic.
function buildFeature(h,paint,shine){
 const {object:o,width:w,kind}=h,r=w/2;
 const block=(c,x,y,z,a,b,d)=>box(o,c,V(x,y,z),a,b,d);
 const disc=(c,y,rad,depth,sides=12)=>mesh(o,new T.CylinderGeometry(rad,rad,depth,sides),c,V(0,y,0));
 const orb=(c,x,y,z,rad,n=1)=>mesh(o,new T.IcosahedronGeometry(rad,n),c,V(x,y,z));
 const hoop=(c,y,rad,tube)=>mesh(o,new T.TorusGeometry(rad,tube,6,28),c,V(0,y,0));
 const sides=[-1,1],white=0xf1f8ff;
 switch(kind){
  case 'boulder':
   orb(paint,0,r,0,r,0);
   for(const side of sides)orb(0x743327,side*r*.57,r*.72,.45,r*.43,0);
   break;
  case 'shards':
   for(let j=-2;j<=2;j++){
    const height=4-Math.abs(j)*.85;
    mesh(o,new T.ConeGeometry(.69,height,5),j%2?paint:0xa3ecff,V(j*1.02,height/2,0)).rotation.z=-j*.11;
   }
   break;
  case 'cargo':
   block(paint,0,1.23,0,w,2.46,1.95);
   for(let j=-5;j<=5;j++)block(black,j*.5,1.24,1,.09,2.15,.08);
   for(const side of sides){
    block(shine,0,1.23+side*1.12,1.02,w,.13,.1);
    block(shine,side*(r-.09),1.23,1.02,.12,2.4,.1);
   }
   break;
  case 'vent':
   for(let j=-2;j<=2;j++){
    const height=4-Math.abs(j)*1.1;
    mesh(o,new T.CylinderGeometry(.16,.58,height,7),j%2?0xff3a00:shine,V(j*.69,height/2,0));
    orb(shine,j*.69,height+.36,0,.22,0);
   }
   break;
  case 'pyramid':
   mesh(o,new T.ConeGeometry(r*1.38,3.3,4),paint,V(0,1.65,0),Math.PI/4);
   mesh(o,new T.ConeGeometry(r*.53,1.23,4),shine,V(0,2.72,0),Math.PI/4);
   block(0x7d3a1c,0,.21,0,w,.42,w*.84);
   break;
  case 'snowball':
   orb(white,0,r,0,r,2);
   for(let j=0;j<6;j++)orb(0x78b7ec,Math.cos(j)*r*.75,r+Math.sin(j)*r*.75,r*.6,.35);
   break;
  case 'tram':
   block(paint,0,1.45,0,w,2.25,1.6);
   for(let j=-2;j<=2;j++)block(0x101934,j*1.17,1.77,.82,.91,1,.06);
   block(shine,0,1,.84,w,.2,.08);
   for(const side of sides)block(black,side*2,.35,0,1.48,.7,1.38);
   break;
  case 'hoop':
   disc(paint,r,r,.86,24).rotation.x=Math.PI/2;
   for(let j=0;j<4;j++)block(shine,0,r,.5,.18,w*.93,.15).rotation.z=j*Math.PI/4;
   hoop(shine,r,r-.14,.16).position.z=.49;
   break;
  case 'fan':
   disc(black,r,r,.45,24).rotation.x=Math.PI/2;
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    block(paint,Math.sin(a)*r*.51,r+Math.cos(a)*r*.51,.32,.56,r*.8,.16).rotation.z=-a+.23;
   }
   hoop(shine,r,r-.1,.09).position.z=.29;
   orb(shine,0,r,.47,.47);
   break;
  case 'ridge':
   for(let j=-2;j<=2;j++){
    const height=1.7+Math.sin(j*2)*.7;
    block(paint,j, height/2,0,.98,height,1.15);
    block(white,j,height,0,1,.27,1.24);
   }
   break;
  case 'drone':
   block(black,0,.66,0,w*.83,.44,.78);
   orb(paint,0,.68,0,1).scale.set(1.25,.7,.78);
   block(shine,0,.69,.74,1.2,.23,.18);
   for(const side of sides)hoop(shine,.81,.58,.1).position.x=side*1.82;
   break;
  case 'basalt':
   for(let j=-2;j<=2;j++){
    const height=2.85-.72*Math.abs(j);
    disc(paint,height/2,.65,height,6).position.x=j*1.12;
    disc(shine,height,.65,.15,6).position.x=j*1.12;
   }
   break;
  case 'spool':
   disc(paint,r,r*.75,1.4).rotation.x=Math.PI/2;
   for(const side of sides)disc(0xb36738,r,r,.22,16).rotateX(Math.PI/2).position.z=side*.74;
   hoop(shine,r,r*.71,.12).position.z=.91;
   block(black,0,r,.9,.63,.63,.18);
   break;
  case 'moon':
   orb(paint,0,r,0,r*.91,2);
   for(const side of sides)hoop(shine,r,r-.08,.08).rotation.y=side*.64;
   hoop(0xbbccff,r,r-.03,.08).rotation.x=1.25;
   break;
  case 'laser':
   for(const side of sides)block(paint,side*(r-.24),1.5,0,.48,3,.74);
   for(let j=0;j<5;j++)block(shine,0,.3+j*.55,0,w-.3,.15,.17);
   break;
  case 'lavaRock':
   orb(shine,0,r,0,r*.97,1);
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    orb(0x371e2f,r*.7*Math.cos(a),r+r*.7*Math.sin(a),r*.62,r*.34,0);
   }
   orb(black,0,r,r*.9,r*.55,0);
   break;
  case 'driftwood':
   for(let j=0;j<3;j++){
    const y=j===2?1.51:.55,z=j===2?0:(j-.5)*1.14;
    const log=disc(j===2?0xb5844d:paint,y,.56,w,10);
    log.rotation.z=Math.PI/2;log.position.z=z;
   }
   for(const side of sides)block(shine,side*1.84,1,0,.2,2.2,2.25);
   break;
  case 'icicle':
   for(let j=-1;j<=1;j++){
    const height=j===0?3.3:2.77;
    mesh(o,new T.CylinderGeometry(.82,.12,height,6),j?paint:0xadf7ff,V(j*1.45,3.3-height/2,0));
   }
   block(shine,0,3.3,0,w,.24,1.2);
   break;
  case 'prism':
   mesh(o,new T.OctahedronGeometry(r),paint,V(0,r,0));
   for(const side of sides)block(shine,0,r,.1,.13,w,.14).rotation.z=side*Math.PI/4;
   disc(shine,r,r,.12,4);
   break;
  case 'ash':
   for(let j=0;j<6;j++){
    const radius=.53+.22*j;
    const ring=hoop(j%2?paint:shine,.32+j*.53,radius,.19);
    ring.rotation.x=1.48;ring.position.x=Math.sin(j*2)*.22;
    orb(0x514854,radius*.8,.38+j*.53,0,.26,0);
   }
   break;
  case 'gold':
   for(let j=0;j<3;j++)for(let k=0;k<3-j;k++){
    const x=(k-1+j*.5)*1.88;
    block(paint,x,.39+j*.78,0,1.8,.72,1.32);
    block(shine,x,.63+j*.78,.68,1.62,.09,.04);
   }
   break;
  case 'snowman':
   orb(white,0,1.05,0,1.23,2);
   orb(white,0,2.62,0,.91,2);
   disc(shine,2,1,.26);
   disc(paint,3.45,1,.18);disc(paint,3.86,.64,.79);
   for(const side of sides){
    orb(black,side*.33,2.85,.82,.12);
    block(0x723920,side*1.36,1.54,0,1.08,.16,.16).rotation.z=side*.5;
   }
   mesh(o,new T.ConeGeometry(.18,.76,7),0xff722f,V(0,2.54,1.15)).rotation.x=Math.PI/2;
   break;
  case 'coil':
   for(const side of sides){
    block(paint,side*1.8,1.4,0,.75,2.8,.75);
    for(let j=0;j<4;j++)disc(shine,.46+j*.66,.6,.11).position.x=side*1.8;
   }
   for(let j=-2;j<=2;j++)block(shine,j*.7,1.25,0,.15,1.42,.18).rotation.z=(j%2?1:-1)*.56;
   break;
  case 'fissure':
   block(black,0,.64,0,w,1.28,1.5);
   for(let j=-3;j<=3;j++)block(shine,j*.79,.64,.78,.15,1.32,.1).rotation.z=(j%2?1:-1)*.32;
   block(paint,0,1.4,0,w,.24,1.68);
   break;
  case 'crown':
   block(paint,0,.66,0,w,1.32,1);
   for(let j=-2;j<=2;j++){
    const height=j%2?1.1:2;
    mesh(o,new T.ConeGeometry(.9,height,4),shine,V(j*1.25,1.25+height/2,0),Math.PI/4);
   }
   for(let j=-4;j<=4;j++)block(j%2?white:black,j*.68,.57,.54,.68,.65,.09);
   break;
  case 'cacti':
   for(const j of [-1,0,1]){
    const height=j?2.1:3.6,x=j*1.68;
    disc(paint,height/2,.52,height,8).position.x=x;
    orb(paint,x,height,0,.52);
    orb(shine,x,height+.49,0,.21);
    for(const side of sides)block(paint,x+side*.48,height*.52,0,.38,.84,.44).rotation.z=-side*.7;
   }
   break;
  case 'cabin':
   block(paint,0,1.39,0,w,2.78,1.88);
   for(let j=-1;j<=1;j++)block(black,j*1.43,1.78,.96,1.29,1.4,.06);
   block(shine,0,.72,.96,w,.19,.12);
   block(black,0,2.87,0,w,.23,2);
   block(black,0,3.51,0,.31,1.3,.29);
   break;
  case 'gear':
   disc(paint,r,r*.81,1,20).rotation.x=Math.PI/2;
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    block(shine,r*.86*Math.sin(a),r+r*.86*Math.cos(a),0,.57,.61,.91).rotation.z=-a;
   }
   hoop(shine,r,.78,.18).position.z=.53;
   break;
  case 'press':
   block(black,0,.42,0,w,.84,1.92);
   for(let j=-3;j<=3;j++)block(shine,j*.72,.42,.98,.34,.86,.06).rotation.z=-.51;
   disc(paint,1.63,1,1.65);
   disc(shine,2.55,1.17,.25);
   disc(black,3.53,.56,1.83);
   break;
  case 'cart':
   block(paint,0,1.48,0,w-.5,1.57,1.54);
   block(shine,0,2.28,0,w,.18,1.72);
   for(let j=-2;j<=2;j++)orb(black,j*.77,2.35,0,j?.58:.84,0);
   for(const side of sides){
    const wheel=disc(black,.55,.56,1.66);
    wheel.rotation.x=Math.PI/2;wheel.position.x=side*1.41;
    orb(shine,side*1.41,.55,.86,.18);
   }
   break;
  case 'flake':
   disc(paint,r,r,.76,24).rotation.x=Math.PI/2;
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    block(shine,Math.sin(a)*r*.48,r+Math.cos(a)*r*.48,.44,.17,r*.97,.1).rotation.z=-a;
    for(const side of sides){
     const b=a+side*.19;
     block(shine,Math.sin(b)*1.46,r+Math.cos(b)*1.46,.44,.14,.82,.1).rotation.z=-a-side*.8;
    }
   }
   break;
  case 'pixel':
   block(paint,0,1.54,0,w,1.92,1.18);
   block(paint,0,2.68,0,w*.68,.48,1.18);
   for(const side of sides){
    block(shine,side*.88,1.7,.63,.63,.63,.09);
    block(paint,side*1.33,3.18,0,.48,.6,.96);
   }
   for(let j=-2;j<=2;j++)block(paint,j,.31,0,.6,.62,1);
   break;
  case 'spikes':
   block(black,0,.24,0,w,.48,1.32);
   for(let j=-2;j<=2;j++){
    const height=j%2?2:3.7;
    mesh(o,new T.ConeGeometry(.57,height,6),j%2?paint:shine,V(j,.36+height/2,0));
   }
   break;
  case 'idol':
   block(paint,0,2,0,3.42,4,1.69);
   block(black,0,2.66,.88,3.48,.61,.14);
   for(const side of sides)block(shine,side*.93,2.65,1,.65,.29,.2);
   block(paint,0,2.06,1,.72,1.73,.71);
   block(shine,0,.68,.88,2.22,.26,.14);
   block(shine,0,4,0,w,.44,2.07);
   break;
  case 'puck':
   disc(black,.79,r,1.58,24);
   for(const y of [.21,1.37])disc(shine,y,r+.01,.11,24);
   disc(paint,1.59,r*.81,.06,24);
   break;
  case 'speaker':
   block(paint,0,1.8,0,w,3.6,1.41);
   for(const side of sides)for(const [y,rad] of [[1.16,.96],[2.78,.51]]){
    const cone=disc(black,y,rad,.19,20);
    cone.rotation.x=Math.PI/2;cone.position.set(side*1.06,y,.74);
    hoop(shine,y,rad,.07).position.set(side*1.06,y,.85);
    orb(paint,side*1.06,y,.86,rad*.42);
   }
   break;
  case 'bubble':
   orb(paint,0,1.16,0,1.53,2);
   for(const side of sides)orb(shine,side*1.33,.68,0,.79,2);
   for(let j=0;j<3;j++)orb(shine,(j-1)*1.14,3.45-j*.43,0,.35+j*.09,2);
   orb(shine,.51,1.92,1.15,.38);
   break;
  case 'dice':
   block(paint,0,r,0,w,w,2.4);
   for(let j=-1;j<=1;j++)for(const side of sides)orb(shine,side*.92,r+j*1.05,1.17,.34);
   orb(shine,0,w,0,.46);
   break;
  case 'penguin':
   orb(paint,0,1.6,0,1.25,2).scale.y=1.25;
   orb(white,0,1.42,.62,1,2).scale.y=1.2;
   orb(paint,0,3,0,1.04,2);
   for(const side of sides){
    orb(white,side*.39,3.15,.88,.19);
    orb(shine,side*.65,.2,.44,.58).scale.y=.34;
    orb(paint,side*1.17,1.83,0,.43).scale.y=2;
   }
   mesh(o,new T.ConeGeometry(.32,.86,5),shine,V(0,2.8,1.19)).rotation.x=Math.PI/2;
   break;
  case 'saucer':
   orb(paint,0,1.22,0,1.44,2);
   disc(black,.65,r,.65,24);
   disc(shine,.7,r+.02,.16,24);
   for(let j=-2;j<=2;j++)orb(shine,j*.88,.31,1,.19);
   break;
  case 'obsidian':
   for(let j=-2;j<=2;j++){
    const height=3.14+Math.sin(j*3.9)*.79;
    block(paint,j,height/2,0,.93,height,1.24);
    block(shine,j,height*.57,.64,.11,height*.88,.07).rotation.z=-.16;
   }
   break;
  case 'tyre':
   hoop(paint,r,r*.7,r*.3);
   disc(black,r,r*.61,.66,20).rotation.x=Math.PI/2;
   hoop(shine,r,r*.5,.11).position.z=.47;
   for(let j=0;j<3;j++)block(0x989ca9,0,r,.42,.23,w*.52,.11).rotation.z=j*Math.PI/3;
   break;
  case 'gift':
   block(paint,0,1.48,0,w,2.96,2);
   block(shine,0,1.49,0,.56,3,2.07);
   block(shine,0,2.36,0,w+.05,.4,2.04);
   for(const side of sides){
    const loop=hoop(shine,3.4,.68,.14);
    loop.position.x=side*.69;loop.scale.y=.51;loop.rotation.z=side*.31;
   }
   break;
  case 'pulse':
   block(black,0,1.6,0,w,3.2,.77);
   for(let j=-5;j<=5;j++){
    const height=1.68+Math.cos(j*.91)*1.14;
    block(shine,j*.51,1.61,.4,.31,height,.1);
   }
   break;
  case 'lantern':
   disc(shine,1.88,r*.91,2.74,8);
   for(const y of [.32,3.44])disc(paint,y,r,.59,8);
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    block(black,Math.sin(a)*1.73,1.9,Math.cos(a)*1.73,.16,3,.16);
   }
   hoop(black,4.08,.49,.12);
   break;
  case 'bales':
   for(let j=-1;j<=1;j++){
    const y=j?.89:2.24;
    const bale=disc(paint,y,.94,1.88,16);
    bale.rotation.x=Math.PI/2;bale.position.x=j*1.46;
    hoop(shine,y,.68,.065).position.set(j*1.46,y,.96);
   }
   block(paint,0,.53,0,w,.96,1.85);
   break;
  case 'fir':
   for(const j of [-1,0,1]){
    block(0x613729,j*1.59,.57,0,.57,1.14,.57);
    for(let k=0;k<3;k++){
     const y=1.37+k*.88+(j?0:.55);
     mesh(o,new T.ConeGeometry(1.07-.16*k,1.95,8),paint,V(j*1.59,y,0));
     mesh(o,new T.ConeGeometry(.84-.13*k,1.59,8),white,V(j*1.59,y+.28,0));
    }
   }
   break;
  case 'chip':
   block(paint,0,1.8,0,3.52,3.55,.78);
   block(black,0,1.8,.41,2.68,2.68,.12);
   block(shine,0,1.8,.51,1.53,1.53,.12);
   for(let j=-2;j<=2;j++){
    block(shine,0,1.8+j*.61,0,w,.2,.26);
    block(shine,j*.6,2,0,.2,4,.26);
   }
   break;
  case 'sun':
   orb(shine,0,r,0,1.64,2);
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    mesh(o,new T.ConeGeometry(.43,1.07,5),paint,V(1.87*Math.sin(a),r+1.87*Math.cos(a),0)).rotation.z=-a;
   }
   break;
  case 'cup':
   block(black,0,.38,0,3,.76,1.49);
   disc(shine,1.12,.44,.83);
   mesh(o,new T.CylinderGeometry(1.65,.52,2.11,16),paint,V(0,2.56,0));
   disc(shine,3.67,1.68,.19,16);
   for(const side of sides)hoop(shine,2.65,.74,.15).position.x=side*1.51;
   block(shine,0,.39,.77,1.83,.4,.06);
   break;
 }
}
function buildHazards(course){
 const glow=color=>new T.MeshBasicMaterial({color});
 const shine=glow(track.accent),blue=glow(0x3bfffa),snow=glow(0xe5faff),paint=track.body;
 const pattern=track.hazards;
 // Vary the markings and silhouettes within the same landscape.
 const trim=Math.floor(trackId/4)%3;
 const bands=[[.25,.77],[.16,.5,.84],[.38,.62]][trim];
 // Three sectors, with deterministic spacing and lane choices for all peers.
 const count=pattern.length*3;
 const gap=(lengthM-185)/count;
 return Array.from({length:count},(_,i)=>{
  const sector=Math.floor(i/pattern.length);
  const kind=pattern[i%pattern.length],feature=kind===track.feature;
  const s=125+gap*(i+.13*Math.sin(i*2.36+trackId)),F=frame(s);
  const x=[0,-4.8,3,-2.5,5,0,-3,4.4,-5,2.3][(i+trackId*3+sector*2+track.variant*3)%10];
  const base=new T.Group(),object=new T.Group();
  base.position.copy(F.p);base.rotation.y=F.yaw;course.add(base);base.add(object);
  const pad=kind==='boost'||kind==='ice',ball=kind==='ball';
  const width=feature?track.width:kind==='ice'?8:pad?4:ball?3.4:4.8;
  const motion=feature?track.motion:kind==='slide'?'sweep':ball?'swing':'fixed';
  const rate=feature?track.rate:(ball?1.95:1.7)*(.85+.05*(trackId%7));
  const h={s,x,kind,object,width,pad,motion,rate,phase:i*1.7+trackId*.41};
  if(pad){
   const ice=kind==='ice',light=ice?snow:blue;
   box(object,ice?0x70bbfa:0x075769,V(0,.042,0),width,.035,8);
   for(const side of [-1,1]){
    box(object,shine,V(side*(width/2-.09),.065,0),.16,.02,8);
    for(let j=-1;j<=1;j++){
     const stripe=box(object,light,V(side*(ice?0:.8),.08,j*2.4),ice?2:1.95,.02,.36);
     stripe.rotation.y=-side*(ice?.79:.52);
    }
   }
   if(ice)for(const dx of [-2.7,2.7])for(let j=0;j<3;j++)
    box(object,snow,V(dx,.074,0),1.8,.023,.16,j*Math.PI/3);
   return h;
  }
  for(const side of [-1,1])for(let k=0;k<3;k++)
   box(base,shine,V((roadHalf-1.65)*side,.046,5+k*2),1.8,.035,.46).rotation.y=-side*.52;
  if(motion==='sweep'||motion==='roll'){
   box(base,black,V(0,.033,0),roadHalf*2-.4,.05,1.55);
   for(const side of [-1,1])box(base,shine,V(0,.064,side*.73),roadHalf*2-.4,.02,.08);
  }
  if(motion==='lift'||ball){
   for(const side of [-1,1]){
    box(base,paint,V((roadHalf+.45)*side,4.6,0),.6,9.2,.8);
    box(base,shine,V((roadHalf+.45)*side,4.6,.42),.23,9.2,.04);
   }
   box(base,black,V(0,9,0),roadHalf*2+1.5,.7,.9);
   box(base,shine,V(0,9,.46),roadHalf*2,.2,.04);
   if(!ball){
    box(base,paint,V(x,.035,0),width,.05,1.95);
    h.cable=box(base,black,V(x,5,0),.15,1,.15);
   }
  }
  if(feature){
   if(motion==='rise'){
    box(base,0x4c1d13,V(x,.04,0),width,.07,1.6);
    box(base,shine,V(x,.08,0),width-.25,.03,1.12);
   }
   buildFeature(h,paint,shine);
   if(motion==='roll'||kind==='fan')for(const m of object.children)m.position.y-=width/2;
  }else if(ball){
   object.position.y=9;
   mesh(object,new T.CylinderGeometry(.11,.11,7.25,8),black,V(0,-3.625,0));
   mesh(object,new T.IcosahedronGeometry(1.7,[0,1,2,1][biome]),paint,V(0,-7.25,0));
   for(const angle of [[0,Math.PI/2],[-.65,.65],[0,1.05,-1.05]][trim])
    mesh(object,new T.TorusGeometry(1.68,.09,6,28),shine,V(0,-7.25,0)).rotation.x=angle;
  }else if(kind==='barrels'){
   for(const dx of [-1.6,0,1.6]){
    const top=[.74,.42,.79,.63][biome],height=[1.8,2.4,2,1.65][biome];
    const sides=[12,6,8,5][biome]+trim*2;
    mesh(object,new T.CylinderGeometry(top,.8,height,sides),paint,V(dx,height/2,0));
    for(const f of bands)mesh(object,new T.CylinderGeometry(.83+f*(top-.8),.83+f*(top-.8),.19,sides),shine,V(dx,height*f,0));
    mesh(object,new T.CylinderGeometry(top,top,.11,sides),biome===1?snow:biome===3?shine:black,V(dx,height,0));
   }
  }else{
   if(biome===0){
    box(object,paint,V(0,.86,0),width,1.72,1.2);
    for(let j=-2;j<=2;j++)box(object,shine,V(j*.88,.86,.62),.38,1.45,.06).rotation.z=trim===0?-.44:trim===1?.44:Math.sign(j)*.44;
   }else if(biome===1){
    for(let row=0;row<3;row++)for(let j=-1;j<=1;j++)
     box(object,(trim===0?(row+j)%2:trim===1?row%2:j%2)?paint:0xc3eeff,V(j*1.58,.32+row*.64,0),1.54,.61,1.12);
   }else if(biome===2){
    box(object,black,V(0,.92,0),width,1.84,1.05);
    for(let j=-2;j<=2;j++){
     if(trim===0)box(object,shine,V(0,.93+j*.32,.56),width-.34,.11,.08);
     else box(object,shine,V(j*.86,.93,.56),.28,1.56,.08).rotation.z=trim===1?.38:Math.sign(j)*-.38;
    }
   }else{
    for(let j=-2;j<=2;j++){
     const height=trim===0?(j%2?1.51:2.04):trim===1?2.23-.34*Math.abs(j):1.65+.23*j;
     box(object,paint,V(j*.94,height/2,0),.89,height,1.14);
     box(object,shine,V(j*.94,height,.01),.89,.12,1.16);
    }
   }
   for(const side of [-1,1])box(object,shine,V(side*(width/2-.1),.95,.64),.17,1.9,.11);
  }
  return h;
 });
}
function swing(h,t){return .72*Math.sin(h.rate*t+h.phase)}
function hazardX(h,t){
 if(h.motion==='swing')return 7.25*Math.sin(swing(h,t));
 if(h.motion==='roll'||h.motion==='sweep')return (h.kind==='slide'?5:6.4)*Math.sin(h.rate*t+h.phase);
 return h.x;
}
function hazardY(h,t){
 if(h.motion==='lift')return 2.15*(1-Math.cos(h.rate*t+h.phase));
 if(h.motion==='rise')return -2.45*(1-Math.cos(h.rate*t+h.phase));
 return 0;
}
function isClear(h,t){
 if(h.motion==='swing')return 9-7.25*Math.cos(swing(h,t))-1.7>1.34;
 if(h.motion==='lift')return hazardY(h,t)>1.55;
 if(h.motion==='rise')return hazardY(h,t)<-4.1;
 return false;
}
function animateHazards(){
 for(const h of hazards){
  const o=h.object;
  if(h.motion==='swing'){o.rotation.z=swing(h,elapsed);continue}
  o.position.set(hazardX(h,elapsed),hazardY(h,elapsed),0);
  if(h.motion==='roll'||h.kind==='fan'){
   const radius=h.width/2;
   const a=h.kind==='fan'?elapsed*h.rate:-o.position.x/radius;
   o.rotation.z=a;
   o.position.y=radius;
  }
  if(h.kind==='ash')o.rotation.y=elapsed*3;
  if(h.cable){
   const gap=9-o.position.y;
   h.cable.position.y=9-gap/2;
   h.cable.scale.y=gap;
  }
 }
}
function botLane(c,i){
 let lane=c.lane+Math.sin(c.s*.024+i*2)*1.45;
 for(const h of hazards){
 const ahead=h.s-c.s%lengthM;
 if(ahead<(h.pad?0:-2.6)||ahead>68)continue;
 const arrival=elapsed+Math.max(0,ahead)/Math.max(15,c.v);
 if(isClear(h,arrival)&&isClear(h,arrival+.25))continue;
 const center=hazardX(h,arrival);
 if(h.kind==='boost')return center;
 if(Math.abs(center-lane)<h.width/2+1.45){
 const side=center>1?-1:center< -1?1:(Math.sign(lane)||1);
 return clamp(center+side*(h.width/2+1.65),1-driveLimit,driveLimit-1);
 }
 }
 return lane;
}
function checkHazards(c){
 const lapIndex=Math.floor(c.s/lengthM);
 if(lapIndex>=lapCount)return;
 for(const h of hazards){
 const distance=h.s-c.s%lengthM;
 if(Math.abs(distance)>(h.pad?4:2.6)||c.hits.get(h)===lapIndex)continue;
 if(Math.abs(c.x-hazardX(h,elapsed))>h.width/2+(h.pad?0:1))continue;
 if(isClear(h,elapsed))continue;
 // Only pads are consumed for the lap. Crashed cars must retry the obstacle.
 if(h.pad)c.hits.set(h,lapIndex);
 if(h.kind==='boost')c.v=Math.min(!online&&c.spec?c.spec.speed/3.6:86,c.v+21);
 else if(h.kind==='ice')c.slip=elapsed+.95;
 else{
 if(c===player)audio?.impact(Math.min(1,c.v/36));
 c.v=c.vx=0;
 c.nitro=false;
 c.respawnS=lapIndex*lengthM+h.s-25;
 c.respawnAt=elapsed+1.5;
 c.ghostUntil=c.respawnAt+1;
 return;
 }
 if(h.kind==='boost')c.boost=Math.min(100,c.boost+20);
 if(c===player){
 const label=$('effect');
 label.textContent=h.kind==='boost'?tr('УСКОРЕНИЕ'):tr('ГОЛОЛЁД');
 label.style.color=h.kind==='boost'?'#5ffaff':'#cfeaff';
 effectUntil=elapsed+.82;

 }
 }
}




