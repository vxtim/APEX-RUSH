'use strict';
(()=>{
 const tr=window.translate??(text=>text);
 const el=id=>document.getElementById(id);
 const form=el('authForm'),nick=el('authNick'),password=el('authPass'),repeat=el('authRepeat');
 const status=el('authStatus'),submit=el('authSubmit');
 const prefix='apexProfile1:';
 const normalize=name=>name.normalize('NFC').trim().replace(/\s+/g,' ');
 const idFor=name=>normalize(name).toLowerCase();
 const legacyKey=/^(apexGarage1|apexFinishes|apexLaps|apexBotLevel|apexBest-[\d.-]+)$/;
 let registering=false,busy=false,oldName='',hasLegacy=false;
 function message(text,error=false){
  status.textContent=text;
  status.classList.toggle('error',error);
 }
 function updateHint(){
  if(!registering||!hasLegacy)return message('');
  if(oldName&&idFor(nick.value)!==idFor(oldName)){
   message(tr('Для переноса прежнего прогресса зарегистрируйте ник «')+oldName+tr('».'));
  }else message(tr('Прежний прогресс будет привязан к этому нику.'));
 }
 function setVisible(input,visible){
  const button=input.nextElementSibling;
  input.type=visible?'text':'password';
  button.textContent=visible?tr('Скрыть'):tr('Показать');
  button.setAttribute('aria-label',button.textContent+(input===password?tr(' пароль'):tr(' повтор пароля')));
 }
 for(const input of [password,repeat]){
  input.nextElementSibling.onclick=()=>setVisible(input,input.type==='password');
 }
 function hidePasswords(){
  setVisible(password,false);
  setVisible(repeat,false);
 }
 const dialog=el('auth'),list=el('accountList');
 const rememberedKey='apexActiveProfile1';
 let profiles=[];
 function getProfiles(){
  const names=[];
  for(const key of Object.keys(localStorage)){
   if(!key.startsWith(prefix))continue;
   try{
    const {name}=JSON.parse(localStorage.getItem(key));
    if(typeof name==='string'&&key===prefix+idFor(name))names.push(name);
   }catch{}
  }
  return names.sort((a,b)=>a.localeCompare(b,document.documentElement.lang));
 }
 function mode(create,selected=''){
  if(busy)return;
  registering=create;
  hidePasswords();
  password.value=repeat.value='';
  el('signUp').setAttribute('aria-pressed',String(create));
  el('signIn').setAttribute('aria-pressed',String(!create));
  el('nickLabel').hidden=!create;
  nick.readOnly=!create;
  nick.value=create?(hasLegacy?oldName:''):selected;
  list.hidden=create;
  for(const button of list.children)button.setAttribute('aria-pressed',String(button.value===selected));
  el('confirmLabel').hidden=!create;
  repeat.required=create;
  repeat.disabled=!create;
  el('passwordField').hidden=submit.hidden=!create&&!selected;
  password.disabled=submit.hidden;
  password.autocomplete=create?'new-password':'current-password';
  el('passLabel').textContent=selected?tr('Пароль для «')+selected+tr('»'):tr('Пароль');
  submit.textContent=create?tr('СОЗДАТЬ АККАУНТ'):tr('ВОЙТИ');
  updateHint();
  if(!create&&!selected)message(profiles.length?tr('Выберите аккаунт для входа.'):tr('В этом браузере ещё нет аккаунтов.'));
  if(selected)password.focus();
  else if(create)(nick.value?password:nick).focus();
 }
 function showAccounts(){
  const current=window.playerProfile;
  profiles=getProfiles();
  hasLegacy=legacyAvailable()&&Object.keys(localStorage).some(key=>legacyKey.test(key));
  el('authLoading').hidden=true;
  form.hidden=false;
  el('accountClose').hidden=el('logout').hidden=!current;
  list.replaceChildren();
  for(const name of profiles){
   const active=current?.id===idFor(name);
   const button=document.createElement('button');
   button.type='button';
   button.value=name;
   button.setAttribute('aria-current',String(active));
   const title=document.createElement('span'),label=document.createElement('small');
   title.textContent=name;
   label.textContent=active?tr('В игре'):tr('Войти');
   button.append(title,label);
   button.onclick=()=>active?dialog.close():mode(false,name);
   list.append(button);
  }
  if(!dialog.open)dialog.showModal();
  mode(!profiles.length);
 }
 // Only the most recently authenticated account can resume automatically.
 async function tokenHash(token){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
 }
 async function remember(id){
  const token=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest=await tokenHash(token);
  const key=prefix+id,record=JSON.parse(localStorage.getItem(key));
  record.session=digest;
  localStorage.setItem(key,JSON.stringify(record));
  localStorage.setItem(rememberedKey,JSON.stringify({id,token}));
 }
 async function resume(){
  try{
   const {id,token}=JSON.parse(localStorage.getItem(rememberedKey)||'{}');
   if(typeof id!=='string'||typeof token!=='string')return;
   const record=JSON.parse(localStorage.getItem(prefix+id));
   if(record?.session&&record.session===await tokenHash(token))return openProfile(id,record);
  }catch{}
 }
 async function verifier(pass,salt){
  const source=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({
   name:'PBKDF2',hash:'SHA-256',salt:new Uint8Array(salt),iterations:600000
  },source,256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
 }
 function legacyAvailable(){
  if(oldName)return !localStorage.getItem(prefix+idFor(oldName));
  return !Object.keys(localStorage).some(key=>key.startsWith(prefix));
 }
 function importLegacy(id){
  const data={};
  if(!hasLegacy||!legacyAvailable()||(oldName&&id!==idFor(oldName)))return data;
  for(const key of Object.keys(localStorage)){
   if(legacyKey.test(key))data[key]=localStorage.getItem(key);
  }
  return data;
 }
 // Keep the verifier and its progress together so registration is a single write.
 function openProfile(id,record){
  const key=prefix+id;
  function read(){
   const saved=JSON.parse(localStorage.getItem(key));
   if(!saved||saved.hash!==record.hash)throw Error(tr('Профиль недоступен'));
   return saved;
  }
  const storage={
   getItem(name){return read().data[name]??null},
   setItem(name,value){
    const saved=read();
    saved.data[name]=String(value);
    localStorage.setItem(key,JSON.stringify(saved));
   }
  };
  return Object.freeze({id,name:record.name,storage});
 }
 async function authenticate(name,pass,create){
  const id=idFor(name),key=prefix+id;
  let record=JSON.parse(localStorage.getItem(key));
  if(create&&record)return message(tr('Ник уже занят. Войдите с паролем или выберите другой ник.'),true);
  if(!create&&!record)return message(tr('Профиль не найден в этом браузере. Проверьте ник или зарегистрируйтесь.'),true);
  const salt=create?Array.from(crypto.getRandomValues(new Uint8Array(16))):record.salt;
  const hash=await verifier(pass,salt);
  if(create){
   if(localStorage.getItem(key))return message(tr('Ник уже занят.'),true);
   record={name,salt,hash,data:importLegacy(id)};
   localStorage.setItem(key,JSON.stringify(record));
  }else if(hash!==record.hash){
   password.value='';
   return message(tr('Неверный пароль.'),true);
  }
  return openProfile(id,record);
 }
 function launch(profile){
  window.playerProfile=profile;
  password.value=repeat.value='';
  el('nickname').value=profile.name;
  form.hidden=true;
  el('authLoading').hidden=false;
  el('authLoading').textContent=tr('Загружаем трассу…');
  el('authLanguage').hidden=true;
  el('accounts').onclick=showAccounts;
  const failed=text=>{el('authLoading').textContent=text};
  const files=['three.min','tracks','sound','effects','game','garage','peerjs.min','online','friends'];
  for(const file of files){
   const script=document.createElement('script');
   script.async=false;
   script.src=file+'.js';
   script.onerror=()=>failed(tr('Не удалось загрузить ')+file+tr('.js. Распакуйте архив целиком и обновите страницу.'));
   if(file==='friends')script.onload=()=>{
    if(!window.Garage||!el('raceSettings'))return failed(tr('Не удалось запустить игру. Обновите страницу.'));
    setBusy(false);
    dialog.close();
    document.querySelector('main').hidden=false;
   };
   document.body.append(script);
  }
 }
 function setBusy(value){
  busy=value;
  for(const control of form.elements)control.disabled=value;
  if(!value){
   repeat.disabled=!registering;
   password.disabled=submit.hidden;
  }
 }
 dialog.oncancel=e=>{if(!window.playerProfile||busy)e.preventDefault()};
 dialog.onclose=()=>{
  password.value=repeat.value='';
  hidePasswords();
 };
 el('accountClose').onclick=()=>dialog.close();
 el('logout').onclick=()=>{
  localStorage.removeItem(rememberedKey);
  location.reload();
 };
 document.addEventListener('languagechange',()=>{
  const registeringBeforeSwitch=registering,name=nick.value,pass=password.value,confirm=repeat.value;
  showAccounts();
  mode(registeringBeforeSwitch,registeringBeforeSwitch?'':name);
  nick.value=name;password.value=pass;repeat.value=confirm;
  if(registering)updateHint();
 });
 el('signUp').onclick=()=>mode(true);
 el('signIn').onclick=()=>mode(false);
 nick.oninput=updateHint;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(busy||submit.hidden)return;
  const name=normalize(nick.value);
  if(!name||name.length>16||/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f<>]/.test(name))
   return message(tr('Введите ник до 16 символов без скрытых знаков и угловых скобок.'),true);
  if(password.value.length<8||!password.value.trim())return message(tr('Введите пароль от 8 символов.'),true);
  if(registering&&repeat.value!==password.value)return message(tr('Пароли не совпадают.'),true);
  hidePasswords();
  setBusy(true);
  message(tr('Проверяем данные…'));
  try{
   const profile=await authenticate(name,password.value,registering);
   if(profile){
    await remember(profile.id);
    password.value=repeat.value='';
    if(window.playerProfile)return location.reload();
    return launch(profile);
   }
  }catch{
   message(tr('Не удалось открыть профиль. Проверьте свободное место и доступ браузера к сохранениям.'),true);
  }
  setBusy(false);
  password.focus();
 };
 async function start(){
  dialog.showModal();
  setBusy(true);
  try{
   if(!window.crypto?.subtle)throw Error(tr('Откройте index.html локально или через HTTPS.'));
   oldName=normalize(localStorage.getItem('apexNickname')||'');
   const profile=await resume();
   if(profile)return launch(profile);
   setBusy(false);
   showAccounts();
  }catch(error){
   el('authLoading').textContent=error.name==='Error'?error.message:tr('Разрешите браузеру сохранять данные и обновите страницу.');
  }
 }
 start();
})();

