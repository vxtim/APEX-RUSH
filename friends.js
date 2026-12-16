'use strict';
(()=>{
 const panel=document.createElement('dialog');
 panel.id='friendsPanel';
 panel.setAttribute('aria-label',tr('Трейды и дуэли'));
 panel.innerHTML=`
 <div class="gTop"><strong>ИГРОКИ</strong><button id="fClose" aria-label="Закрыть">×</button></div>
 <section>
 <div id="fLobby">
  <small>Ваш код комнаты</small><div id="fShare"><strong id="fCode">…</strong><button id="fCopy" disabled>Копировать</button></div>
  <p>Передайте код другу и оставьте это окно открытым. Или введите его код.</p>
  <form id="fForm"><input id="fTarget" placeholder="Код друга" aria-label="Код друга" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" required>
  <button id="fConnect" disabled>Соединиться</button></form>
  <button id="fRetry" hidden>Попробовать снова</button>
 </div>
 <div id="fRoom" hidden>
  <small>Соперник</small><h2 id="fName"></h2>
  <div id="fActions">
   <p id="fTrack"></p><button id="fDuel">Вызвать на дуэль 1 на 1</button>
   <hr><label>Отдаю<select id="fGive"></select></label>
   <label>Получаю<select id="fTake"></select></label>
   <button id="fTrade">Предложить обмен</button>
   <p>Цена включает улучшения. Они переходят вместе с машиной. Стартовая машина и дубликаты в обмене не участвуют.</p>
  </div>
  <div id="fProposal" hidden><small id="fClock"></small><p id="fTerms"></p>
   <button id="fAccept">Принять</button><button id="fDecline">Отклонить</button>
  </div>
 </div>
 <div id="fStatus" role="status"></div>
 </section>`;
 window.localize?.(panel);
 document.body.append(panel);
 const prefix='apex-friends-4-';
 let peer,link,code,other,offer,timer,duel;
 const status=text=>$('fStatus').textContent=text;
 const name=()=>window.playerProfile?.name||cleanName(nickname.value)||tr('Гонщик');
 const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
 let countdown;
 function stopTimer(){
  clearTimeout(timer);clearInterval(countdown);
  $('fClock').textContent='';
  $('fClose').disabled=false;
 }
 function confirming(){
  stopTimer();
  $('fClose').disabled=true;
  status(tr('Подтверждаем предложение. Оставьте окно открытым.'));
  timer=setTimeout(()=>error(tr('Нет подтверждения. Проверьте гараж.')),15000);
 }
 function shutdown(){
  stopTimer();
  $('fCopy').disabled=true;
  const old=peer;
  peer=link=other=offer=duel=null;
  old?.destroy();
 }
 function error(message){
  if(duel){
   if(online===duel&&!duel.ended)duel.fail();
   return;
  }
  shutdown();
  $('fLobby').hidden=false;$('fRoom').hidden=true;
  $('fCode').textContent='—';$('fConnect').disabled=true;$('fRetry').hidden=false;
  status(message);
 }
 function send(data){
  if(link?.open){
   try{link.send(data);return true}catch{}
  }
  error(tr('Соединение потеряно. Проверьте гараж перед повторным обменом.'));
  return false;
 }
 function hello(){
  send({type:'hello',name:name(),theme,lapCount,active:Garage.active,items:Garage.inventory()});
 }
 function fill(id,items){
  $(id).replaceChildren(...items.map(item=>new Option(Garage.describe(item),item.id)));
  if(!items.length)$(id).add(new Option(tr('Нет подходящих машин'),''));
  $(id).disabled=!items.length;
 }
 function sameRace(){
  return other.theme===theme&&other.lapCount===lapCount;
 }
 function room(message){
  stopTimer();offer=null;
  $('fLobby').hidden=true;$('fRoom').hidden=false;
  $('fActions').hidden=false;$('fProposal').hidden=true;
  $('fName').textContent=other.name+' · '+link.peer.slice(prefix.length);
  $('fDuel').disabled=!sameRace();
  $('fTrack').textContent=sameRace()?track.name+' · '+lapLabel(lapCount)+tr(' · Равные характеристики'):
   tr('Для дуэли выберите одинаковую трассу и число кругов. У соперника — ')+tracks[other.theme].name+' · '+lapLabel(other.lapCount)+'.';
  const mine=Garage.inventory();
  fill('fGive',mine.filter(a=>!other.items.some(b=>b.id===a.id)));
  fill('fTake',other.items.filter(a=>!mine.some(b=>b.id===a.id)));
  $('fTrade').disabled=!Garage.persistent||$('fGive').disabled||$('fTake').disabled;
  if(!Garage.persistent)message=tr('Для обмена разрешите сохранение данных в браузере.');
  status(message||($('fTrade').disabled?tr('Для обмена купите разные машины в гараже.'):''));
 }
 function proposal(data,incoming){
  offer={...data,incoming};
  $('fActions').hidden=true;$('fProposal').hidden=false;
  $('fAccept').hidden=!incoming;$('fDecline').hidden=false;
  $('fDecline').textContent=incoming?tr('Отклонить'):tr('Отменить');
  $('fTerms').textContent=data.kind==='duel'?tr('Дуэль · ')+track.name+' · '+lapLabel(lapCount):
   tr('Отдаёте — ')+Garage.describe(data.give,true)+tr('\n\nПолучаете — ')+Garage.describe(data.take,true)+tr('\n\nОбмен без доплаты. Суммы включают улучшения.');
  status(incoming?tr('Входящее предложение'):tr('Ждём ответа игрока…'));
  const deadline=Date.now()+45000;
  const refresh=()=>$('fClock').textContent=tr('До отмены ')+Math.max(0,Math.ceil((deadline-Date.now())/1000))+tr(' с');
  refresh();countdown=setInterval(refresh,1000);
  timer=setTimeout(cancel,45000);
 }
 function invite(kind){
  const data={type:'invite',id:random(),kind};
  if(kind==='trade'){
   data.give=Garage.inventory().find(c=>c.id===+$('fGive').value);
   data.take=other.items.find(c=>c.id===+$('fTake').value);
   if(!Garage.canTrade(data.give,data.take))return;
  }else if(!sameRace())return;
  if(send(data))proposal(data,false);
 }
 function cancel(){
  if(offer&&send({type:'no',id:offer.id}))room(tr('Предложение отменено.'));
 }
 function begin(host){
  stopTimer();
  const race=duel=online=new PublicRace();
  race.peer=peer;race.host=host;race.duel=true;
  race.names=host?[name(),other.name]:[other.name,name()];
  if(host){
   const entry={name:other.name,car:cars[1],input:{},seen:performance.now()};
   cars[1].input=entry.input;race.links.set(link,entry);
  }else race.link=link;
  panel.close();keys={};
  $('pause').textContent='×';$('pause').className='exit';
  $('pause').setAttribute('aria-label',tr('Выйти из дуэли'));
  $('start').onclick=()=>race.leave();
  Garage.paint(host?0:1,Garage.active);
  Garage.paint(host?1:0,other.active);
  race.begin(host?0:1,2);
 }
 function receive(data){
  if(duel){
   if(online!==duel||duel.ended)return;
   if(!duel.host){duel.lastSeen=performance.now();duel.receive(data)}
   else if(Number.isInteger(data)){
    const entry=duel.links.get(link);
    entry.seen=performance.now();
    controls.forEach((key,i)=>entry.input[key]=!!(data&(1<<i)));
   }
   return;
  }
  if(!data||typeof data!=='object')return;
  if(data.type==='hello'&&!offer){
   if(!Number.isInteger(data.lapCount)||data.lapCount<1||data.lapCount>10||
    !Number.isInteger(data.theme)||!tracks[data.theme]||!Number.isInteger(data.active)||data.active<0||data.active>=300||
    !Array.isArray(data.items)||data.items.length>299||!data.items.every(Garage.valid))return;
   const refresh=!!other;
   other={...data,name:cleanName(data.name)||tr('Гонщик')};
   room(refresh?tr('Гаражи обновлены.'):'');
   return;
  }
  if(!other||!Number.isInteger(data.id))return;
  if(data.type==='invite'){
   const {kind,id,give,take}=data;
   if(offer||!(kind==='duel'&&sameRace()||kind==='trade'&&Garage.canTrade(take,give)&&
    other.items.some(c=>c.id===give.id&&c.mods.every((n,i)=>n===give.mods[i])))){
    send({type:'no',id});return;
   }
   proposal({kind,id,give:take,take:give},true);return;
  }
  if(!offer||offer.id!==data.id)return;
  if(data.type==='no'){room(tr('Предложение отклонено или отменено.'));return}
  if(data.type==='yes'&&!offer.incoming&&!offer.committed){
   if(offer.kind==='duel'){
    if(send({type:'go',id:offer.id}))begin(true);
   }else{
    if(!Garage.canTrade(offer.give,offer.take)){cancel();return}
    offer.committed=true;
    $('fDecline').hidden=true;
    confirming();
    send({type:'commit',id:offer.id});
   }
   return;
  }
  if(offer.incoming&&offer.accepted){
   if(data.type==='go'&&offer.kind==='duel')begin(false);
   else if(data.type==='commit'&&offer.kind==='trade'){
    if(!Garage.trade(offer.give,offer.take)){cancel();return}
    if(send({type:'done',id:offer.id})){room(tr('Обмен завершён.'));hello()}
   }
  }else if(data.type==='done'&&offer.committed){
   if(Garage.trade(offer.give,offer.take)){room(tr('Обмен завершён.'));hello()}
  }
 }
 function attach(channel){
  if(link||channel.serialization!=='json'||!channel.peer.startsWith(prefix)||!/^[0-9]{8}$/.test(channel.peer.slice(prefix.length))){
   channel.close();return;
  }
  link=channel;$('fConnect').disabled=true;
  status(tr('Соединяемся…'));
  timer=setTimeout(()=>error(tr('Игрок недоступен. Проверьте код.')),18000);
  channel.on('open',()=>{if(channel===link)hello()});
  channel.on('data',data=>{if(channel===link)receive(data)});
  const lost=()=>{if(channel===link)error(tr('Соединение закрыто. Проверьте гараж, если шёл обмен.'))};
  channel.on('close',lost);channel.on('error',lost);
 }
 function open(){
  shutdown();status(tr('Подключаемся…'));
  $('fLobby').hidden=false;$('fRoom').hidden=true;
  $('fCode').textContent='…';$('fRetry').hidden=true;$('fConnect').disabled=true;
  code=String(10000000+random()%90000000);
  try{
   const p=peer=new Peer(prefix+code);
   timer=setTimeout(()=>error(tr('Проверьте подключение к интернету.')),18000);
   p.on('open',()=>{
    if(peer!==p)return;
    clearTimeout(timer);$('fCopy').disabled=false;$('fCode').textContent=code;$('fConnect').disabled=false;status('');
   });
   p.on('connection',c=>{if(peer===p)attach(c);else c.close()});
   p.on('error',e=>{
    if(peer===p&&!link?.open)error(e.type==='peer-unavailable'?tr('Игрок не найден. Проверьте код.'):tr('Не удалось подключиться. Попробуйте ещё раз.'));
   });
  }catch{error(tr('Нет подключения к сети.'))}
 }
 $('friends').onclick=()=>{
  if(online||!['ready','finish'].includes(state))return;
  keys={};panel.showModal();open();
 };
 $('fRetry').onclick=open;
 $('fForm').onsubmit=e=>{
  e.preventDefault();
  const target=$('fTarget').value;
  if(code===target){status(tr('Введите код другого игрока.'));return}
  if(peer&&!link)attach(peer.connect(prefix+target,{reliable:true,serialization:'json'}));
 };
 $('fTrade').onclick=()=>invite('trade');
 $('fDuel').onclick=()=>invite('duel');
 $('fAccept').onclick=()=>{
  if(!offer?.incoming||offer.accepted)return;
  if(offer.kind==='trade'&&!Garage.canTrade(offer.give,offer.take)){cancel();return}
  offer.accepted=true;
  confirming();
  $('fAccept').hidden=$('fDecline').hidden=true;
  send({type:'yes',id:offer.id});
 };
 $('fDecline').onclick=cancel;
 $('fCopy').onclick=async()=>{
  try{
   await navigator.clipboard.writeText(code);
   if(!link)status(tr('Код скопирован.'));
  }catch{
   const range=document.createRange();range.selectNodeContents($('fCode'));
   const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
   status(tr('Скопируйте выделенный код.'));
  }
 };
 panel.oncancel=e=>{if($('fClose').disabled)e.preventDefault()};
 $('fClose').onclick=()=>panel.close();
 panel.onclose=()=>{if(!duel)shutdown();$('friends').blur()};
})();
