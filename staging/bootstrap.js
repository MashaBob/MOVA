// The sandbox loads only the lesson scripts. Keep their state out of account storage.
(()=>{
 const shell=document.getElementById('qa-shell');
 const status=document.getElementById('qa-status');
 const ids='main-nav page-title back-courses mobile-menu course-grid card-russian card-spanish flash-count flash-next flash-prev flash-card stat-progress stat-streak home-progress lesson-level lesson-course-title lesson-course-description';
 for(const id of ids.split(' ')){
  const item=document.createElement('div');
  item.id=id;
  shell.append(item);
 }
 const namespace='mova-qa-v1:';
 const storage={
  getItem:key=>sessionStorage.getItem(namespace+key),
  setItem:(key,value)=>sessionStorage.setItem(namespace+key,value),
  removeItem:key=>sessionStorage.removeItem(namespace+key)
 };
 Object.defineProperty(window,'localStorage',{value:storage});
 document.getElementById('qa-reset').onclick=()=>{
  for(const key of Object.keys(sessionStorage)){
   if(key.startsWith(namespace))sessionStorage.removeItem(key);
  }
  location.reload();
 };
 window.movaReviewMode=true;
 window.MovaBackend={base:'',environment:'sandbox'};
 window.MovaNikaVoice={mount({status}){
  status.textContent='NIKA отключена в тестовом режиме.';
 }};
 function report(){
  document.documentElement.dataset.error='true';
  status.textContent='Ошибка в тестовом уроке. Попробуйте сбросить ответы. Если ошибка повторится, сообщите разработчику курс и шаг.';
 }
 window.addEventListener('error',report);
 window.addEventListener('unhandledrejection',report);

 // Only use a voice known to run on the device.
 window.movaTTSStop=()=>window.speechSynthesis?.cancel();
 window.movaTTS=(text,options={})=>{
  const synth=window.speechSynthesis;
  const lang=options.lang||(/[а-яё]/i.test(text)?'ru-RU':'es-MX');
  const voice=synth?.getVoices().find(v=>v.localService&&v.lang.startsWith(lang.slice(0,2)));
  if(!voice){
   status.textContent='На устройстве нет подходящего локального голоса для озвучки.';
   options.after?.();
   return;
  }
  synth.cancel();
  const speech=new SpeechSynthesisUtterance(text);
  speech.voice=voice;
  speech.lang=voice.lang;
  speech.rate=options.rate??1;
  speech.volume=options.volume??1;
  speech.onend=speech.onerror=()=>options.after?.();
  synth.speak(speech);
 };
})();
