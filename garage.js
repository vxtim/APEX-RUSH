'use strict';
window.Garage=(()=>{
 const brands='Astra Vento Kairo Onyx Nova Lynx Vega Falcon Orion Atlas Helix Storm Ember Corsa Zenith'.split(' ');
 const models='Pulse Aero Vector Blitz Rift Comet Fury Titan Blade Echo Drift Viper Apex Mirage Fox Jet Phantom Bolt Strada Raven'.split(' ');
 const parts=[
  ['speed',tr('Предел скорости'),6, tr(' км/ч')],
  ['power',tr('Разгон'),4,'%'],
  ['grip',tr('Сцепление'),4,'%'],
  ['brakes',tr('Тормоза'),5,'%'],
  ['nitro',tr('Запас нитро'),8,'%']
 ];
 const prices=[200,350,500,700,950];
 const slots=[
  tr('Диффузор|Сплиттер|Обтекатели|Днище|Воздуховоды|Зеркала|Пороги|Капот|Решётка|Дефлекторы|Заднее крыло|Передний бампер'),
  tr('Турбина|Интеркулер|Впуск|Выпуск|Поршни|Распредвал|Маховик|Сцепление КПП|Редуктор|ЭБУ|Форсунки|Коленвал'),
  tr('Шины|Пружины|Амортизаторы|Стабилизатор|Рычаги|Ступицы|Дифференциал|Рулевая рейка|Распорки|Опоры стоек|Сайлентблоки|Подрамник'),
  tr('Колодки|Суппорты|Тормозные диски|Магистрали|Усилитель|Главный цилиндр|Тормозная жидкость|АБС|Охлаждение дисков|Регулятор давления|Педальный узел|Тормозной баланс'),
  tr('Баллон нитро|Клапан нитро|Насос нитро|Дозатор|Контроллер нитро|Распылитель|Фильтр нитро|Регулятор потока|Смеситель|Рампа нитро|Нагреватель|Датчик давления')
 ].flatMap(group=>group.split('|'));
 // Each slot contributes a primary bonus and a selectable specialization.
 const kits=slots.map((name,s)=>parts.map(([,focus],i)=>{
  const main=Math.floor(s/12),rank=s%12;
  const bonus=parts.map((_,j)=>((j===main?10+rank:0)+(j===i?6:0))/10);
  return {name,focus,bonus,price:100+rank*15+i*10};
 }));
 const installed=row=>row.slice(5).filter(Boolean).length;
 const normalize=mods=>mods.length===5?mods.concat(slots.map(()=>0)):mods.slice();
 const catalog=Array.from({length:300},(_,id)=>{
  const series=id%5;
  let seed=(id+1)*17011;
  function roll(n){
   seed=seed*16807%2147483647;
   return seed%n;
  }
  // Each series favours one attribute. Spread the remaining points across the others.
  const tier=Math.floor(id/15);
  const base=Array(5).fill(97+tier);
  for(let i=0;i<5;i++){
   const delta=roll(13)-6;
   base[i]+=delta;
   base[(i+1)%5]-=delta;
  }
  base[series]+=16;
  base[0]=300+(base[0]-95)*2;
  const color=new T.Color().setHSL((.115+id*.618034)%1,.86,.34+roll(22)/100).getHex();
  return {id,name:brands[Math.floor(id/20)]+' '+models[id%20],base:id?base:[300,96,97,100,100],
   color:id?color:0xffbb00,height:[1,.78,.91,1.24,1.12][series],width:1+roll(9)*.01-.04,
   length:[1,1.07,.91,.95,1.03][series],lines:id%3!==1,spoiler:id%4!==2,
   rims:[0x495166,0xe7ebfa,0xdba458,0x262738][roll(4)]};
 });
 // Weight acceleration and grip most heavily. Upgrades are priced separately.
 const score=({base:[speed,power,grip,brakes,nitro]})=>speed+4*power+3*grip+brakes+nitro;
 const minimum=Math.min(...catalog.slice(1).map(score));
 for(const car of catalog){
  const points=score(car)-minimum;
  car.rating=500+points;
  car.price=car.id?600+points*20+Math.round(points*points*.16):0;
 }
 const looks={};
 const styled=car=>({...car,...looks[car.id],mods:levels[car.id]});
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 const validColor=n=>Number.isInteger(n)&&n>=0&&n<=0xffffff;
 const key='apexGarage1';
 const owned=new Set([0]);
 let cash=0,active=0,temporary=false;
 const levels=catalog.map(()=>Array(parts.length+slots.length).fill(0));
 try{
  const data=JSON.parse(playerSaves().getItem(key));
  if(data&&Number.isSafeInteger(data.cash)&&data.cash>=0&&Number.isInteger(data.active)&&catalog[data.active]){
   cash=data.cash;active=data.active;
   owned.add(active);
   if(Array.isArray(data.owned))for(const id of data.owned)if(Number.isInteger(id)&&catalog[id])owned.add(id);
   levels.forEach((row,i)=>row.forEach((_,j)=>{
    const n=data.levels?.[i]?.[j];
    if(Number.isInteger(n)&&n>0&&n<=prices.length){
     row[j]=n;
     if(!data.owned)owned.add(i);
    }
   }));
   for(const id of owned){
    const {color,rims,lines,spoiler}=data.looks?.[id]||{};
    if(validColor(color)&&validColor(rims)&&typeof lines==='boolean'&&typeof spoiler==='boolean')
     looks[id]={color,rims,lines,spoiler};
   }
  }
 }catch{temporary=true}
 function save(){
  try{playerSaves().setItem(key,JSON.stringify({cash,active,levels,looks,owned:[...owned]}));temporary=false}
  catch{temporary=true}
 }
 function inventory(){
  return [...owned].filter(id=>id!==0).map(id=>({id,mods:levels[id].slice()}));
 }
 function valid(item){
  return Number.isInteger(item?.id)&&item.id>0&&item.id<catalog.length&&
   Array.isArray(item.mods)&&[5,levels[0].length].includes(item.mods.length)&&
   Array.from(item.mods).every(n=>Number.isInteger(n)&&n>=0&&n<=5);
 }
 function canTrade(give,take){
  return !temporary&&valid(give)&&valid(take)&&owned.has(give.id)&&!owned.has(take.id)&&
   normalize(give.mods).every((n,i)=>levels[give.id][i]===n);
 }
 function trade(give,take){
  if(!canTrade(give,take)||temporary)return false;
  const previous=active,oldLook=looks[give.id];
  delete looks[give.id];
  owned.delete(give.id);owned.add(take.id);
  levels[give.id].fill(0);levels[take.id]=normalize(take.mods);
  if(active===give.id)active=take.id;
  save();
  if(temporary){
   owned.delete(take.id);owned.add(give.id);
   levels[take.id].fill(0);levels[give.id]=normalize(give.mods);
   if(oldLook)looks[give.id]=oldLook;
   active=previous;return false;
  }
  apply();return true;
 }
 function value(car,i){
  const row=levels[car.id];
  let v=car.base[i]+row[i]*parts[i][2];
  for(let s=0;s<slots.length;s++)if(row[s+5])v+=kits[s][row[s+5]-1].bonus[i];
  return Math.round(v*10)/10;
 }
 function apply(){
  const car=catalog[active];
  cars[0].style(styled(car));
  cars[0].spec=Object.fromEntries(parts.map(([k],i)=>[k,value(car,i)]));
  $('garageOpen').innerHTML=tr('ГАРАЖ<small>')+cash+' CR · '+owned.size+'/300</small>';
 }
 const lapBonus=laps=>(laps-1)*10;
 function prizeLimits(level,laps=lapCount){
  const bonus=lapBonus(laps);
  const last=level===1?10:level===2?200:100;
  const win=level===1?100:(level+1)*100;
  return [last+bonus,win+bonus];
 }
 const rewardRange=level=>prizeLimits(level).join('–')+' CR';
 const previewReward=document.createElement('output');
 previewReward.id='rewardPreview';
 $('raceSettings').after(previewReward);
 function showReward(){
  const bonus=lapBonus(lapCount);
  previewReward.textContent=tr('За финиш · ')+rewardRange(botLevel)+(bonus?tr(' · Включая +')+bonus+tr(' за круги'):'');
 }
 $('botLevel').addEventListener('change',showReward);
 $('laps').addEventListener('change',showReward);
 showReward();
 function reward(place,botCount=5,level=botLevel,laps=lapCount){
  const [min,max]=prizeLimits(level,laps);
  const prize=max-Math.round((max-min)*(place-1)/botCount);
  cash+=prize;save();apply();return prize;
 }
 const dialog=document.createElement('dialog');
 dialog.id='garage';
 dialog.setAttribute('aria-label',tr('Гараж'));
 dialog.innerHTML=`
 <div class="gTop"><strong>ГАРАЖ <em id="gCount"></em></strong><em id="gCash"></em>
 <button id="gClose" aria-label="Закрыть">×</button></div>
 <div class="gBody">
 <div class="gBrowser">
 <div class="gFilters"><input id="gFind" type="search" placeholder="Найти машину" aria-label="Поиск машины">
 <select id="gSort" aria-label="Сортировка"><option value="6">Сначала дешёвые</option><option value="7">Сначала дорогие</option><option value="8">Мои машины</option><option value="9">Можно купить</option><option value="-1">По номеру</option>${parts.map(([,name],i)=>'<option value="'+i+'">'+name+' ↓</option>').join('')}<option value="5">Улучшенные ↓</option></select></div>
 <div id="gList"></div></div>
 <div class="gDetail">
 <div id="gStage"><strong id="gName"></strong><canvas id="gView" aria-label="Повернуть машину перетаскиванием"></canvas>
 <div id="gZoom"><button id="gFar" aria-label="Отдалить">−</button><button id="gNear" aria-label="Приблизить">+</button></div></div>
 <div class="gTabs"><button id="gTune" aria-pressed="true">Улучшения</button>
 <button id="gKits" aria-pressed="false">Детали · 300</button>
 <button id="gDesign" aria-pressed="false">Внешний вид</button></div>
 <div id="gParts"></div>
 <div id="gShop" hidden>
 <select id="gSlot" aria-label="Деталь"></select>
 <div id="gOptions"></div></div>
 <fieldset id="gLook" hidden>
 <label>Кузов · 120 CR<input type="color" id="gColor"></label>
 <label>Диски · 80 CR<input type="color" id="gRims"></label>
 <label>Полосы · 60 CR<input type="checkbox" id="gLines"></label>
 <label>Спойлер · 150 CR<input type="checkbox" id="gSpoiler"></label>
 <button id="gReset">Заводской вид</button><button id="gBuyLook"></button>
 </fieldset>
 <button id="gPick"></button>
 <div id="gNote" role="status"></div>
 </div></div>`;
 window.localize?.(dialog);
 document.body.append(dialog);
 let current,preview,model,draft,trial,angle=.94;
 const studio=new T.Scene(),lens=new T.PerspectiveCamera(32,1,.1,50);
 function showCar(){
  const canvas=$('gView');
  if(!preview){
   preview=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
   preview.setPixelRatio(Math.min(devicePixelRatio,2));
   model=vehicle(0xffbb00);
   model.flames.forEach(m=>m.visible=false);
   studio.add(model.o,new T.HemisphereLight(0xffffff,0x91a8cf,1.85));
   const light=new T.DirectionalLight(0xffffff,2.5);
   light.position.set(4,6,3);studio.add(light);
  }
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  preview.setSize(w,h,false);
  lens.aspect=w/h;lens.updateProjectionMatrix();
  $('gNear').disabled=lens.zoom>=2.5;
  $('gFar').disabled=lens.zoom<=.75;
  const view={...styled(current),...draft};
  if(trial){
   view.mods=view.mods.slice();
   view.mods[trial.slot+5]=trial.variant;
  }
  model.style(view);
  let target=V(0,.66,0),d=Math.max(6.6,10/lens.aspect),elevation=.32;
  if(trial){
   const s=trial.slot;
   target=model.kitFocus(s);
   if(s<12){
    d=[2.1,2.1,2.2,3.2,1.75,1.5,3,2,1.9,1.6,2.1,1.5][s];
    elevation=s===3?-.02:s===6?.04:s===7?.65:.22;
   }else if(s<24){d=1.35;elevation=.88}
   else if(s<36){d=1.65;elevation=.07}
   else if(s<48){d=1.35;elevation=.08}
   else{d=1.12;elevation=.04}
   d*=Math.max(1,1.55/lens.aspect);
  }
  lens.position.set(Math.sin(angle)*d,d*elevation,Math.cos(angle)*d).add(target);
  lens.lookAt(target);
  preview.render(studio,lens);
 }
 function zoom(delta){
  lens.zoom=clamp(lens.zoom+delta,.75,2.5);
  showCar();
 }
 $('gNear').onclick=()=>zoom(.25);
 $('gFar').onclick=()=>zoom(-.25);
 new ResizeObserver(()=>{if(dialog.open)showCar()}).observe($('gView'));
 let x;
 $('gView').onpointerdown=e=>{x=e.clientX;e.target.setPointerCapture(e.pointerId)};
 $('gView').onpointermove=e=>{
  if(e.target.hasPointerCapture(e.pointerId)){angle+=(e.clientX-x)*.014;x=e.clientX;showCar()}
 };
 const number=id=>'#'+String(id+1).padStart(3,'0');
 const count=row=>row.slice(0,5).reduce((a,b)=>a+b,0)+installed(row);
 const total=c=>count(levels[c.id]);
 function list(center=false){
  const query=$('gFind').value.trim().toLowerCase(),sort=+$('gSort').value;
  const matches=catalog.filter(c=>(sort!==8||owned.has(c.id))&&(sort!==9||!owned.has(c.id)&&c.price<=cash)&&(number(c.id)+' '+c.name).toLowerCase().includes(query));
  const score=c=>sort===8?0:sort===7?c.price:sort===6||sort===9?-c.price:sort===5?total(c):value(c,sort);
  if(sort>=0)matches.sort((a,b)=>score(b)-score(a));
  $('gCount').textContent=matches.length+' / 300';
  $('gList').innerHTML=matches.map(c=>{
   const stat=sort===5?total(c)+'/85':sort>=0&&sort<5?value(c,sort)+parts[sort][3]:tr('Рейтинг ')+c.rating;
   return `<button data-car="${c.id}" aria-pressed="${c===current}" style="--paint:${hex(styled(c).color)}"><span>${number(c.id)}</span><div>${c.name}<small>${owned.has(c.id)?c.id===active?tr('Выбрана'):tr('В гараже'):c.price+' CR'} · ${stat}</small></div><em>${total(c)?'+'+total(c):''}</em></button>`;
  }).join('')||tr('Машин не найдено');
  if(center)$('gList').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function detail(message=''){
  if(trial)lens.zoom=1;
  draft=trial=null;
  $('gBuyLook').disabled=true;
  $('gBuyLook').textContent=tr('Применить · 0 CR');
  if(!$('gShop').hidden)showKits();
  $('gCash').textContent=cash+' CR';
  const mine=owned.has(current.id);
  $('gName').textContent=current.name;
  $('gName').append(Object.assign(document.createElement('small'),{textContent:tr('Базовый рейтинг ')+current.rating+' · '+(mine?tr('В гараже'):current.price+' CR')}));
  $('gLook').disabled=!mine;
  const look=styled(current);
  $('gColor').value=hex(look.color);
  $('gRims').value=hex(look.rims);
  $('gLines').checked=look.lines;
  $('gSpoiler').checked=look.spoiler;
  $('gStage').style.setProperty('--glow',hex(look.color)+'50');
  $('gParts').innerHTML=parts.map(([,name,step,unit],i)=>{
   const level=levels[current.id][i],cost=prices[level],v=value(current,i);
   return `<div class="gPart"><div>${name}<div class="gMeter"><div style="width:${level*20}%"></div></div></div>
   <div>${v}${unit} ${cost?'<em>→ '+(v+step)+'</em>':''}</div>
   <button data-part="${i}" aria-label="${name}, ${tr('уровень')} ${level}${tr(' из 5')}, ${cost?cost+' CR':tr('максимум')}" ${!mine||!cost||cash<cost?'disabled':''}>${cost?'+ '+cost+' CR':tr('МАКС.')}</button></div>`;
  }).join('');
  $('gPick').disabled=!mine&&cash<current.price;
  $('gPick').textContent=!mine?tr('КУПИТЬ ЗА ')+current.price+' CR':current.id===active?tr('К ЗАЕЗДУ'):tr('ВЫБРАТЬ МАШИНУ');
  let note=mine?tr('За финиш ')+rewardRange(botLevel)+tr(' · В онлайне машины равны'):
   (cash<current.price?tr('Не хватает ')+(current.price-cash)+' CR. ':'')+tr('За одиночную гонку ')+rewardRange(botLevel);
  if(mine&&!$('gLook').hidden)note=tr('Примерка бесплатна. Оплата при нажатии «Применить».');
  if(mine&&!$('gShop').hidden)note=installed(levels[current.id])+tr('/60 · Нажмите на бонус для примерки, на цену для замены без возврата CR.');
  $('gNote').textContent=temporary?tr('Сохранение недоступно. Прогресс временный.'):message||note;
 }
 function switchPanel(tab){
  for(const [button,panel] of [['gTune','gParts'],['gDesign','gLook'],['gKits','gShop']]){
   $(panel).hidden=button!==tab;
   $(button).setAttribute('aria-pressed',String(button===tab));
  }
  detail();showCar();
 }
 for(const id of ['gTune','gDesign','gKits'])$(id).onclick=()=>switchPanel(id);
 function showKits(){
  const row=levels[current.id],s=+$('gSlot').value;
  $('gSlot').innerHTML=parts.map(([,name],group)=>{
   const options=slots.slice(group*12,group*12+12).map((label,i)=>{
    const index=group*12+i;
    return '<option value="'+index+'">'+(row[index+5]?'✓ ':'')+label+'</option>';
   });
   return '<optgroup label="'+name+'">'+options.join('')+'</optgroup>';
  }).join('');
  $('gSlot').value=s;
  const old=kits[s][row[s+5]-1];
  $('gOptions').innerHTML=kits[s].map((kit,i)=>{
   const stats=kit.bonus.map((n,j)=>n?parts[j][1]+' +'+n+parts[j][3]:'').filter(Boolean);
   return `<div class="gPart"><button data-preview="${i}" style="--accent:#${kitColors[i].toString(16)}" aria-label="${tr('Примерить')} · ${stats.join(' · ')}">${stats.join(' · ')}</button>
    <button data-kit="${i}" ${kit===old||!owned.has(current.id)||cash<kit.price?'disabled':''}>
    ${kit===old?tr('Установлено'):kit.price+' CR'}</button></div>`;
  }).join('');
 }
 $('gSlot').onchange=()=>{detail();showCar()};
 $('gOptions').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const s=+$('gSlot').value,i=+(btn.dataset.kit??btn.dataset.preview),row=levels[current.id],kit=kits[s][i];
  if(btn.hasAttribute('data-preview')){
   if(trial?.slot===s&&trial.variant===i+1){detail();showCar();return}
   trial={slot:s,variant:i+1};
   lens.zoom=1;
   for(const option of $('gOptions').querySelectorAll('[data-preview]')){
    option.setAttribute('aria-pressed',String(option===btn));
   }
   angle=s<12?[.42,2.75,1.05,1.5,1.2,2,1.5,2.82,3,2.4,.36,2.68][s]:
    s<24?2.95:s<48?1.57:.15;
   $('gNote').textContent=tr('Примерка · ')+kit.name+' · '+kit.focus+tr(' · Повторное нажатие вернёт общий вид');
   showCar();
   $('gStage').scrollIntoView({block:'nearest'});
   return;
  }
  if(!owned.has(current.id)||!kit||row[s+5]===i+1||cash<kit.price)return;
  cash-=kit.price;row[s+5]=i+1;
  save();apply();list(true);detail(kit.name+' · '+kit.focus+' · −'+kit.price+' CR');showCar();
 };
 const fees={color:120,rims:80,lines:60,spoiler:150};
 function lookCost(){
  const saved=styled(current);
  return Object.keys(fees).reduce((sum,k)=>sum+(draft[k]!==saved[k]?fees[k]:0),0);
 }
 $('gLook').oninput=()=>{
  if(!owned.has(current.id))return;
  draft={
   color:parseInt($('gColor').value.slice(1),16),rims:parseInt($('gRims').value.slice(1),16),
   lines:$('gLines').checked,spoiler:$('gSpoiler').checked
  };
  const price=lookCost();
  $('gBuyLook').disabled=!price||price>cash;
  $('gBuyLook').textContent=tr('Применить · ')+price+' CR';
  $('gNote').textContent=price>cash?tr('Не хватает ')+(price-cash)+' CR':tr('Примерка · Изменения ещё не сохранены');
  $('gStage').style.setProperty('--glow',hex(draft.color)+'50');
  showCar();
 };
 $('gReset').onclick=()=>{
  $('gColor').value=hex(current.color);$('gRims').value=hex(current.rims);
  $('gLines').checked=current.lines;$('gSpoiler').checked=current.spoiler;
  $('gLook').oninput();
 };
 $('gBuyLook').onclick=()=>{
  if(!draft||!owned.has(current.id))return;
  const price=lookCost();
  if(!price||price>cash)return;
  cash-=price;looks[current.id]=draft;
  save();apply();detail(tr('Внешний вид сохранён · −')+price+' CR');list(true);showCar();
 };
 $('gList').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  current=catalog[+btn.dataset.car];
  $('gList').querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
  btn.setAttribute('aria-pressed','true');
  detail();showCar();
 };
 $('gFind').oninput=$('gSort').onchange=()=>{list();$('gList').scrollTo(0,0)};
 $('gParts').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const i=+btn.dataset.part,row=levels[current.id],price=prices[row[i]];
  if(!owned.has(current.id)||!price||price>cash)return;
  cash-=price;row[i]++;save();apply();list(true);
  detail(current.name+' · '+parts[i][1]+tr(' · Уровень ')+row[i]+tr(' из 5'));
 };
 $('garageOpen').onclick=()=>{
  if(online||!['ready','finish'].includes(state))return;
  lens.zoom=1;
  keys={};current=catalog[active];$('gFind').value='';$('gSort').value='6';
  dialog.showModal();detail();list(true);showCar();
 };
 $('gPick').onclick=()=>{
  if(!owned.has(current.id)){
   if(cash<current.price)return;
   cash-=current.price;owned.add(current.id);save();apply();
   detail(tr('Куплено · ')+current.name);list(true);return;
  }
  active=current.id;save();apply();dialog.close();
 };
 $('gClose').onclick=()=>dialog.close();
 dialog.onclose=()=>$('garageOpen').blur();
 apply();
 return {apply,reward,inventory,valid,canTrade,trade,
  describe:({id,mods},full=false)=>{
   const car=catalog[id];
   const invested=mods.reduce((sum,n,i)=>sum+(i<5?prices.slice(0,n).reduce((a,b)=>a+b,0):
    n?kits[i-5][n-1].price:0),car.price);
   const summary=car.name+' · '+invested+' CR · +'+count(mods);
   if(!full)return summary;
   const changes=mods.slice(0,5).map((n,i)=>n?parts[i][1]+' '+n+'/5':'').filter(Boolean);
   if(installed(mods))changes.push(tr('Детали ')+installed(mods)+'/60');
   return summary+tr('\nРейтинг базы ')+car.rating+' · '+(changes.join(', ')||tr('Без улучшений'));
  },
  paint:(slot,id)=>cars[slot].style(id===active?styled(catalog[active]):catalog[id]||catalog[0]),
  get persistent(){return !temporary},
  get active(){return active}
 };
})();
