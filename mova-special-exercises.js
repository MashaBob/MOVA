/** Общие специальные упражнения: запись, письменные ответы и распознавание речи. */
(()=>{'use strict';const {e,b,audio}=window.MovaLessonCore;
function recording(parent,{
 prompts=[],heading='',download=false,maxMs=60000,onComplete,filename='mova-recording',
 play=audio,isCurrent=()=>true,labels={},player,status
}){
 if(heading)e('p',heading,parent);
 for(const prompt of prompts){e('p',prompt,parent);play(parent,prompt)}
 status??=e('p','',parent);
 status.setAttribute('role','status');
 player??=e('audio','',parent);
 player.controls=true;
 const text={
  start:'🎙 Grabar',stop:'Detener',recording:'Grabando…',
  ready:download?'Escucha tu grabación. Puedes descargarla para tu profesor.':'Grabación lista · autoevaluación',
  empty:'No se grabó audio. Intenta otra vez.',denied:'Revisa los permisos del micrófono.',
  error:'No se pudo guardar la grabación.',...labels
 };
 const link=download?e('a','Descargar grabación',parent):null;
 if(link)link.hidden=true;
 let active=null,url=null;
 const start=b(parent,text.start,begin);
 const stop=b(parent,text.stop,()=>stopRecording(active));
 stop.disabled=true;
 const live=run=>active===run&&parent.isConnected&&isCurrent()&&run.account===window.movaVoiceAccount?.();
 function release(run){
  clearTimeout(run.timer);
  run.stream?.getTracks().forEach(track=>track.stop());
  run.stream=null;
 }
 function reset(){
  active=null;
  start.disabled=false;
  stop.disabled=true;
 }
 function stopRecording(run){
  if(!run||run!==active||run.recorder?.state!=='recording')return;
  stop.disabled=true;
  run.recorder.stop();
 }
 function discard(){
  const run=active;
  reset();
  if(run){
   if(run.recorder?.state==='recording')run.recorder.stop();
   release(run);
  }
  if(url){URL.revokeObjectURL(url);url=null;player.removeAttribute('src')}
  if(link){link.hidden=true;link.removeAttribute('href')}
  status.textContent='';
 }
 async function finish(run){
  if(active!==run)return;
  stop.disabled=true;
  release(run);
  try{
   if(!live(run))return;
   const blob=new Blob(run.chunks,{type:run.recorder.mimeType});
   if(!blob.size){status.textContent=text.empty;return}
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(blob);
   player.src=url;
   if(link){
    link.href=url;
    link.download=filename+'-'+Date.now()+(blob.type.includes('mp4')?'.m4a':'.webm');
    link.hidden=false;
   }
   status.textContent=text.ready;
   const saved=await onComplete?.(blob);
   if(live(run)&&saved===true&&text.saved)status.textContent=text.saved;
  }catch{
   if(live(run))status.textContent=text.error;
  }finally{
   if(active===run)reset();
  }
 }
 async function begin(){
  if(active||!parent.isConnected||!isCurrent())return;
  const run={chunks:[],account:window.movaVoiceAccount?.()};
  active=run;
  start.disabled=true;
  try{
   run.stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(!live(run)){
    release(run);
    if(active===run)reset();
    return;
   }
   const recorder=run.recorder=new MediaRecorder(run.stream);
   recorder.ondataavailable=event=>{if(active===run&&event.data.size)run.chunks.push(event.data)};
   recorder.onstop=()=>finish(run);
   recorder.onerror=()=>{
    if(active!==run)return;
    release(run);
    reset();
    status.textContent=text.empty;
   };
   recorder.start();
   stop.disabled=false;
   status.textContent=text.recording;
   run.timer=setTimeout(()=>stopRecording(run),maxMs);
  }catch{
   release(run);
   if(active===run){reset();status.textContent=text.denied}
  }
 }
 // A late permission grant or stop event must not complete a different lesson.
 const observer=new MutationObserver(()=>{
  if(parent.isConnected)return;
  observer.disconnect();
  window.removeEventListener('pagehide',discard);
  window.removeEventListener('mova-nika-account-change',discard);
  discard();
 });
 observer.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('pagehide',discard);
 window.addEventListener('mova-nika-account-change',discard);
}
function record(p,ids,words,mark,i){return recording(p,{prompts:ids.map(id=>words[id][0]),heading:'Lee en voz alta y escucha tu grabación.',onComplete:()=>mark(i)})}
function writing(p,{prompt,key,draftKey,styled,onComplete,buttonLabel='Guardar para revisión',savedLabel='Guardado · pendiente de revisión'}){e('p',prompt,p);const t=e('textarea','',p);if(draftKey){t.value=localStorage.getItem(draftKey)||'';t.oninput=()=>localStorage.setItem(draftKey,t.value)}if(styled)t.className='mova-writing';t.style.width='100%';b(p,buttonLabel,()=>{if(t.value.trim()){localStorage.setItem(key,t.value);e('p',savedLabel,p);onComplete()}})}
function recognize(parent,{expected,next,free=false,norm,mark,onRecognized,getRecognition,setRecognition}){const f=e('p','Reconocimiento de palabras, no evaluación fonética.',parent);const R=window.SpeechRecognition||window.webkitSpeechRecognition;let done=false;
 const core=window.MovaLessonCore;
 core.renderPracticeInput({
  parent,kind:'write',advanceOnEnter:false,
  labels:{placeholder:'Alternativa escrita (no evalúa pronunciación)',check:'Comprobar respuesta escrita'},
  onAnswer(value){
   if(done||!f.isConnected)return;
   const ok=free?norm(value).startsWith(norm(expected)+' '):core.matchesAnswer(value,expected,norm);
   mark(ok,expected,f);
   if(ok){done=true;next()}
  }
 });
 b(parent,'🎙 Hablar',()=>{if(done)return;if(!R){f.textContent='Reconocimiento no disponible en este navegador. Usa Safari o Chrome compatible.';return}try{getRecognition()?.abort();const recognition=new R();setRecognition(recognition);recognition.lang='ru-RU';recognition.interimResults=false;recognition.onresult=event=>{if(done||!f.isConnected)return;const a=event.results[0][0];if(a.confidence>0&&a.confidence<.55){f.textContent='No estoy segura de lo que oí. Repite, por favor.';return}const n=norm(a.transcript),ok=free?n.startsWith(norm(expected))&&n.length>norm(expected).length:n===norm(expected);f.textContent='Escuché: '+a.transcript;if(ok){done=true;onRecognized();e('p','✓ Frase reconocida.',parent);b(parent,'Continuar',next)}else f.textContent+=' · Repite el modelo; no se ha calificado tu acento.'};recognition.onerror=()=>f.textContent='No pude escuchar. Revisa el permiso y vuelve a intentar.';recognition.start();f.textContent='Escuchando…'}catch{f.textContent='No se pudo iniciar el micrófono.'}})}
function worldScene(p,{sc,deskLabel,key,onNika,onWorld,markDone}){const room=e('div','',p);room.style.cssText='position:relative;height:280px;overflow:hidden;border-radius:22px;background:linear-gradient(160deg,#d6e8e8,#f8f1df);perspective:600px;color:#173e49';const floor=e('div','',room);floor.style.cssText='position:absolute;bottom:-50px;left:-30%;width:160%;height:160px;background:repeating-linear-gradient(90deg,#c4a98a 0 40px,#d8c2a4 40px 80px);transform:rotateX(55deg);transform-origin:top';const sign=e('div',sc[1]+' '+sc[0].toUpperCase(),room);sign.style.cssText='position:absolute;top:18px;left:12px;right:12px;text-align:center;font-weight:800;letter-spacing:2px';const avatar=e('img','',room);avatar.src='nika-v1.png';avatar.alt='NIKA';avatar.style.cssText='position:absolute;left:50%;top:65px;transform:translateX(-50%);width:112px;height:145px;object-fit:cover;border-radius:55px 55px 20px 20px;box-shadow:0 8px 22px #2345';const desk=e('div',deskLabel,room);desk.style.cssText='position:absolute;bottom:25px;left:12%;width:76%;height:68px;background:linear-gradient(#a8d9d6 0 12px,#267c83 12px);color:white;border-radius:8px;text-align:center;padding-top:28px;box-shadow:0 15px 18px #2344;transform:rotateX(-8deg)';const qbox=e('div','',p);const total=sc[3].length;let initial=0;try{initial=Number(localStorage.getItem(key))||0}catch{}
const createState=position=>window.MovaLessonCore.createGameState({total,initial:position,onProgress:step=>localStorage.setItem(key,String(step))});
let game=createState(initial);function draw(){qbox.innerHTML='';if(game.completed){e('h3','✓ Misión completada',qbox);markDone();b(qbox,'🎙 Hablar con NIKA',onNika);b(qbox,'Volver al mundo',onWorld);b(qbox,'Repetir',()=>{game=createState(0);localStorage.setItem(key,'0');draw()});return}const step=game.position;const q=sc[3][step];e('small','Misión '+(step+1)+' / '+total,qbox);e('h3',q[0],qbox);audio(qbox,q[0]);b(qbox,'Ver traducción',()=>e('p',q[1],qbox));const feedback=e('p','',qbox);q[2].forEach((v,j)=>{const btn=b(qbox,v,()=>{if(j!==q[3]){feedback.textContent='Inténtalo otra vez';return}feedback.textContent='✓ Correcto';qbox.querySelectorAll('button').forEach(x=>x.disabled=true);b(qbox,'Continuar →',()=>{game.advance();draw()})});btn.style.cssText='display:block;width:100%;margin:8px 0;text-align:left'} )}draw()}
// Pair IDs always refer to the original row, even when the visible batch changes.
function matching(parent,{
 pairs,batchSize=0,shuffle=window.MovaLessonCore.shuffleItems,clearOnMiss=false,
 onSelect=()=>{},onAttempt=()=>{},onMatch=()=>{},onFinish=()=>{},
 isCurrent=()=>parent.isConnected,matchedClass=''
}){
 const left=e('div','',parent),right=e('div','',parent);
 const ids=pairs.map((_,i)=>i),matched=new Set();
 let selected=null,revision=0,finished=false;
 function draw(){
  const version=++revision;
  const active=()=>version===revision&&isCurrent()&&!finished;
  left.replaceChildren();
  right.replaceChildren();
  selected=null;
  const visible=batchSize?ids.filter(i=>!matched.has(i)).slice(0,batchSize):ids;
  const buttons=new Map();
  function select(index){
   selected=index;
   for(const [id,btn] of buttons){
    btn.setAttribute('aria-pressed',String(index===id));
    btn.style.outline=index===id?'2px solid #087f9c':'';
   }
  }
  function decorate(btn,id){
   btn.disabled=matched.has(id);
   if(btn.disabled&&matchedClass)btn.classList.add(matchedClass);
   return btn;
  }
  for(const id of visible){
   const btn=decorate(b(left,pairs[id][0],()=>{
    if(!active()||matched.has(id))return;
    select(id);
    onSelect(id);
   }),id);
   btn.setAttribute('aria-pressed','false');
   buttons.set(id,btn);
  }
  for(const id of shuffle([...visible])){
   const btn=decorate(b(right,pairs[id][1],()=>{
    if(!active()||selected===null||matched.has(id))return;
    const correct=selected===id;
    onAttempt(correct,id);
    if(!correct){if(clearOnMiss)select(null);return}
    matched.add(id);
    select(null);
    decorate(buttons.get(id),id);
    decorate(btn,id);
    onMatch([...matched]);
    if(batchSize)draw();
    finish();
   }),id);
  }
 }
 function finish(){
  if(!finished&&ids.length&&matched.size===ids.length){finished=true;onFinish()}
 }
 function restore(values){
  if(!isCurrent()||finished||!Array.isArray(values))return;
  const size=matched.size;
  for(const id of values)if(Number.isInteger(id)&&id>=0&&id<ids.length)matched.add(id);
  if(size!==matched.size){draw();finish()}
 }
 draw();
 return {restore,get count(){return matched.size}};
}
/** Общая механика Memory: совпадение пар и завершение игры. */
function memory(parent,{cards,total,columns=2,delay=800,onReveal=()=>{},onMatch=()=>{},onFinish,onMismatch=()=>{},decorate=()=>{},isCurrent=()=>parent.isConnected}){const grid=e('div','',parent);grid.style.cssText='display:grid;grid-template-columns:repeat('+columns+',minmax(0,1fr));gap:6px';let first=null,locked=false,attempts=0;
const game=window.MovaLessonCore.createGameState({total});for(const card of cards){const btn=b(grid,'?',()=>{if(!isCurrent()||locked||btn.disabled||btn===first?.btn)return;btn.textContent=card.text;onReveal(card,btn);if(!first){first={card,btn};return}attempts++;const prev=first;first=null;if(prev.card.id===card.id){prev.btn.disabled=btn.disabled=true;game.advance();onMatch(game.position,attempts,prev.btn,btn);if(game.completed)onFinish(game.position,total)}else{locked=true;onMismatch(attempts);setTimeout(()=>{if(!isCurrent())return;prev.btn.textContent=btn.textContent='?';prev.btn.style.background=btn.style.background='';locked=false},delay)}});decorate(btn)}return grid}
function examScore(blocks){const rows=blocks.map(({title,total,correct})=>({title,total:Math.max(0,total),correct:Math.min(Math.max(0,correct),Math.max(0,total))}));const total=rows.reduce((a,x)=>a+x.total,0),correct=rows.reduce((a,x)=>a+x.correct,0);return {rows,total,correct,percent:total?Math.round(100*correct/total):0}}
window.MovaSpecialExercises=Object.freeze({record,recording,writing,recognize,worldScene,matching,memory,examScore});})();
