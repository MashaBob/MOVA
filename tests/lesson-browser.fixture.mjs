import {installLearningSync} from '../mova-learning-sync.mjs';
import {installSpanishCourse} from '../mova-spanish-course.mjs';
import {installUniversalCourses} from '../mova-universal-courses.mjs';
import {createProgressService} from '../mova-progress-service.mjs';

const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const controls=(parent,selector)=>[...parent.querySelectorAll(selector)];
const tabs=parent=>controls(parent,'.mova-lesson-tabs > button');
function click(parent,label){
 const button=controls(parent,'button').find(b=>b.textContent===label&&!b.closest('[hidden]'));
 assert(button&&!button.disabled,'Missing or disabled button '+label+'; controls: '+controls(parent,'button').map(x=>x.textContent.trim()+':'+x.disabled).join(' | '));
 button.click();
}
async function clickWhenReady(parent,label,attempts=100){
 for(let i=0;i<attempts;i++){
  const button=controls(parent,'button').find(b=>b.textContent===label&&!b.disabled&&!b.closest('[hidden]'));
  if(button){button.click();return}
  await tick();
 }
 const state=controls(parent,'button').map(b=>({text:b.textContent,disabled:b.disabled,hidden:!!b.closest('[hidden]')}));
 assert(false,'Timed out waiting for '+label+'; controls='+JSON.stringify(state));
}
function enter(input,value){
 assert(input&&!input.readOnly,'Editable answer expected');
 input.value=value;
 input.dispatchEvent(new Event('input',{bubbles:true}));
 input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
}

// In-memory rows obey the same account, course, day and task filters as the adapters.
const tables={},writes=[],channels=new Set();
let failNextAnswer=false,failCheckpoint=false;
function emit(table,row){
 for(const channel of channels)for(const handler of channel.handlers){
  if(handler.table===table)handler.callback({new:row});
 }
}
const client={
 auth:{getSession:async()=>({data:{session:{user:{id:'qa'}}}})},
 from(table){
  const rows=tables[table]??=[],filters={};
  return {
   select(){return this},eq(k,v){filters[k]=v;return this},order(){return this},range(){return this},
   async maybeSingle(){return {data:null,error:null}},
   then(resolve,reject){
    const data=rows.filter(row=>Object.entries(filters).every(([k,v])=>row[k]===v));
    return Promise.resolve({data,error:null}).then(resolve,reject);
   },
   async upsert(record,{onConflict}){
    if(failCheckpoint&&record.item==='world-checkpoint'){
     failCheckpoint=false;
     return {error:Error('Test checkpoint failure')};
    }
    if(failNextAnswer&&table==='mova_language_answers'){
     failNextAnswer=false;
     return {error:Error('Test write failure')};
    }
    for(const row of [record].flat()){
     writes.push({table,...row});
     const previous=rows.find(x=>onConflict.split(',').every(k=>x[k]===row[k]));
     if(previous)Object.assign(previous,row);else rows.push({...row});
    }
    return {error:null};
   }
  };
 },
 channel(){return {
  handlers:[],
  on(_,filter,callback){this.handlers.push({table:filter.table,callback});return this},
  subscribe(){channels.add(this);return this}
 }},
 removeChannel(channel){channels.delete(channel)}
};
const context={client,currentUser:'qa'};
context.progressService=createProgressService(context);

// Simulate permission and the recorder event sequence without opening any device.
const voiceUploads=[];
let released=0;
function installAudioFixture(){
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
  async getUserMedia(){return {getAudioTracks:()=>[],getTracks:()=>[{stop(){released++}}]}}
 }});
 window.MediaRecorder=class{
  mimeType='audio/webm';
  start(){this.state='recording'}
  stop(){
   this.state='inactive';
   this.ondataavailable({data:new Blob(['test audio'])});
   queueMicrotask(this.onstop);
  }
 };
 window.movaVoiceStorage=async(action,day,key,blob,uid)=>voiceUploads.push({action,day,key,size:blob.size,uid});
}
async function record(parent,start='🎙 Grabar',stop='Detener'){
 const before=released;
 click(parent,start);
 await tick();
 click(parent,stop);
 await tick();
 assert(released===before+1,'Expected one microphone release');
}

async function russian(){
 const drafts=new Map();
 window.movaGameSave=(key,data)=>drafts.set(key,JSON.stringify(data));
 window.movaGameRead=key=>drafts.get(key);
 localStorage.setItem('mova-section-progress:ru:1:qa','[2,5]');
 renderLesson();
 await tick();
 const root=document.querySelector('#lesson-content');
 assert(root.querySelectorAll('.mova-section-progress').length===1,'Day 1 has duplicate menus');
 assert(tabs(root)[1].textContent.startsWith('✓')&&tabs(root)[4].textContent.startsWith('✓'),'Legacy local indices');
 tabs(root)[3].click();
 await tick();
 assert(!root.querySelector('#d1stage').closest('[hidden]'),'Practice did not open');
 assert(writes.some(r=>r.table==='mova_section_progress'&&r.day===1&&r.section_key==='3'&&r.user_id==='qa'),'Day 1 practice ID');
 const stage=root.querySelector('#d1stage'),select=root.querySelector('#d1select');
 const open=i=>{select.value=i;select.dispatchEvent(new Event('change'))};
 open(2);
 click(stage,'Привет!');click(stage,'Hola formal');
 click(stage,'Привет!');click(stage,'Hola informal');
 assert(stage.textContent.includes('Parejas: 1/'),'Russian guided pairs');
 open(3);
 click(stage,'Привет!');click(stage,'Continuar →');
 assert(stage.textContent.includes('Ronda 2 /'),'Russian choice did not advance');
 open(4);
 click(stage,'П');click(stage,'Reiniciar');
 for(const letter of 'Привет')click(stage,letter);
 click(stage,'Comprobar');
 assert(stage.textContent.includes('Modelo: Пока'),'Russian order did not advance');
 open(6);
 enter(stage.querySelector('input'),'неверно');
 assert(stage.textContent.includes('Pista:'),'Missing Russian hint');
 enter(stage.querySelector('input'),'привет');
 assert(stage.textContent.includes('Ronda 2 /'),'Russian dictation did not advance');
 open(5);
 enter(stage.querySelector('input'),'Привет!');
 assert(stage.textContent.includes('Ronda 2 /'),'Speech fallback did not advance');
 click(root,'Práctica adicional · 17 ejercicios');
 const pairs=root.querySelector('.m1-pairs'),words=window.MovaRussianData[1].words;
 click(pairs,words[0][0]);click(pairs,words[0][1]);
 assert(drafts.get('game-day1-pairs')==='[0]','Russian matching ID changed');
 drafts.set('game-day1-pairs','[0,1,99,1]');
 window.dispatchEvent(new Event('mova-game-restore'));
 assert(pairs.querySelectorAll('button:disabled').length===4,'Russian pairs restore');
 const extra=root.querySelector('#m1-new input');
 enter(extra,'зовут');
 assert([...drafts.keys()].some(k=>k.startsWith('answer-')),'Day 1 extra draft missing');
 await record(root.querySelector('#m1-new'));
 assert(JSON.parse(localStorage.getItem('mova-day1-done')).includes(10),'Russian recording completion ID');
 assert(voiceUploads.length===0,'Local Russian recording was uploaded');
 await oralPractice(root,1,15);
 document.querySelector('#day-list [data-day="2"]').click();
 const audio=tabs(root).find(btn=>btn.textContent.includes('Аудирование'));
 assert(audio,'Missing day 2 listening');
 audio.click();
 const field=root.querySelector('input[placeholder="Escribe en ruso"]');
 const clip=field.parentElement.querySelector('details p').textContent;
 enter(field,clip);
 assert(JSON.parse(drafts.get('listening-exercises-v1'))[0].correct,'Russian listening save');
 audio.click();
 assert(root.querySelector('input[placeholder="Escribe en ruso"]').value===clip,'Russian listening restore');
 tabs(root)[4].click();
 assert(root.querySelector('[data-mova-result]')?.textContent.includes('0 / 17'),'Russian day 2 denominator');
 window.movaGameSave('resume-practice',15);
 tabs(root)[3].click();
 await oralPractice(root,2,15);
 tabs(root)[4].click();
 assert(root.querySelector('[data-mova-result]')?.textContent.includes('1 / 17'),'Day 2 oral completion');
}

async function spanish(){
 window.movaCourseLanguage='es';
 const {openSpanish,ES_COURSE}=installSpanishCourse(context);
 tables.mova_language_lessons=[{course_id:ES_COURSE,day:1,content:{
  title:'Saludos',subtitle:'Día 1',v:[['Hola','Привет'],['Adiós','Пока'],['Agua','Вода'],['Pan','Хлеб']],
  dialogs:[[['Hola','Привет'],['Adiós','Пока']]]
 }}];
 await openSpanish();
 const panel=document.querySelector('#mova-es-panel');
 assert(tabs(panel).length>=6,'Spanish course failed '+panel.querySelector('.lesson-content > p')?.textContent);
 tabs(panel)[5].click();
 const field=panel.querySelector('input[placeholder="Escribe la frase en español"]');
 const audio=field.parentElement;
 click(audio,'Hola');click(audio,'Adiós');
 assert(audio.querySelector('[role=status]').textContent.includes('Correcto'),'Spanish listening retry');
 enter(field,'adios');
 assert(audio.textContent.includes('frase correcta'),'Spanish accent normalization');
 tabs(panel)[3].click();
 click(panel,'Привет');
 await tick();
 assert(writes.some(x=>x.table==='mova_language_answers'&&x.course_id===ES_COURSE&&x.task===0&&x.correct),'Spanish practice save');
 assert(panel.querySelector('[data-next-round]'),'Spanish practice next button');
 tabs(panel)[6].click();
 await record(panel,'🎙 Записать голос','Остановить');
 const upload=voiceUploads[0];
 assert(upload?.uid==='qa'&&upload.day===1&&upload.action==='save'&&upload.key==='es-recording-main'&&upload.size>0,'Spanish voice storage identity');
 assert(writes.some(r=>r.kind==='recording'&&r.course_id===ES_COURSE&&r.item==='main'&&r.payload.path==='qa/1/es-recording-main'),'Spanish recording artifact');
 assert(panel.textContent.includes('✓ Запись сохранена для преподавателя'),'Spanish recording status');
 tabs(panel)[4].click();
 click(panel,'Перевод');
 const lookup=new Map(tables.mova_language_lessons[0].content.v.map(([es,ru])=>[ru,es]));
 for(let i=0;i<lookup.size;i++){
  const prompt=controls(panel,'h2').find(n=>!n.closest('[hidden]')&&lookup.has(n.textContent));
  assert(prompt,'Spanish translation game prompt');
  click(prompt.parentElement,lookup.get(prompt.textContent));
 }
 await tick();
 tabs(panel)[7].click();
 const summary=panel.querySelector('[data-mova-result]');
 assert(summary&&!summary.closest('[hidden]')&&summary.textContent==='0 / 17 · 0%','Incomplete Spanish rounds counted');
 assert(summary.parentElement.textContent.includes('Traducción · 4/4'),'Spanish bonus game score');
 for(let i=1;i<=5;i++){
  const row={user_id:'qa',course_id:ES_COURSE,day:1,task:1000+i,answer:'test',correct:true,updated_at:new Date().toISOString()};
  tables.mova_language_answers.push(row);
  emit('mova_language_answers',row);
 }
 assert(summary.textContent==='1 / 17 · 6%','Spanish realtime round completion');
 await tick();
 await openSpanish();
 const reopened=document.querySelector('#mova-es-panel');
 assert(tabs(reopened)[7]?.getAttribute('aria-current')==='step','Spanish results reopened the wrong tab');
 assert(reopened.querySelector('[data-mova-result]')?.textContent===summary.textContent,'Spanish result after reopening');
 return ES_COURSE;
}

async function mexico(spanishCourseId){
 const {openUniversalCourse}=installUniversalCourses({...context,spanishCourseId});
 const course={id:'mx',language:'es-mx',title:'Español de México',published:true,total_days:1};
 const match={kind:'matching',answer:'completed',prompt:'Une',pairs:[['uno','one'],['dos','two']]};
 tables.mova_language_lessons.push({course_id:'mx',day:1,content:{
  format:'mova-universal-v1',title:'Saludos',exercises:[match,{...match,prompt:'Une otra vez'},{kind:'write',prompt:'Saludo',answer:'hola'},
   {kind:'recording',prompt:'Graba',answer:'completed',prompts:['Hola']}],
  listening:[{title:'Escucha',question:'¿Qué escuchaste?',options:['Hola','Adiós'],answer:'Hola',acceptedAnswers:['Buenos días']}]
 }});
 tables.mova_language_answers.push({course_id:'mx',day:1,user_id:'qa',task:0,correct:true,answer:'completed'});
 await openUniversalCourse(course);
 let panel=document.querySelector('#mova-universal-panel');
 const current=()=>panel.querySelector('.mova-lesson-tabs [aria-current=step]')?.textContent;
 const task=n=>panel.querySelector('[data-mova-draft-task="'+n+'"]');
 assert(current()?.includes('Juegos'),'Mexican course failed '+panel.querySelector('p')?.textContent);
  const gameMenu=panel.querySelector('[data-mova-game-menu]');
  const pairButtons=gameMenu?controls(gameMenu,'button').filter(b=>b.textContent.replace(/^[✓○]\s*/,'').trim()==='Parejas'):[];
  assert(pairButtons.length===1,'Duplicate game menu ('+pairButtons.length+')');
  pairButtons[0].click();
 assert(task(0).hidden&&!task(1).hidden,'First unfinished game');
 assert(context.progressService.read('qa','mx').block==='exercises:1','Game resume key');
 click(task(1),'uno');click(task(1),'two');click(task(1),'one');
 failNextAnswer=true;
 click(task(1),'dos');click(task(1),'two');
 await tick();
 click(task(1),'Reintentar guardar');
 await tick();
 await clickWhenReady(task(1),'Volver a jugar');
 click(task(1),'uno');click(task(1),'one');click(task(1),'dos');click(task(1),'two');
 await tick();
 assert(writes.filter(r=>r.table==='mova_language_answers'&&r.course_id==='mx'&&r.task===1).length===1,'Replay duplicated a completed result');
 tabs(panel).find(b=>b.textContent.includes('Resultados')).click();
 const result=panel.querySelector('[data-mova-result]');
 assert(result.textContent==='2 / 4 · 50%','Mexican partial results');
 click(panel,'Ir a la primera actividad pendiente');
 assert(!task(2).hidden,'First pending task');
 tabs(panel).find(b=>b.textContent.includes('Juegos')).click();
 click(panel,'Siguiente →');
 click(panel,'Siguiente lección →');
 assert(current().includes('Práctica')&&!task(2).hidden,'Continue did not update active tab');
 assert(writes.some(r=>r.course_id==='mx'&&r.section_key==='exercises'),'Practice section progress missing');
 enter(task(2).querySelector('input'),'Hola!');
 await tick();
 assert(writes.filter(r=>r.table==='mova_language_answers'&&r.course_id==='mx'&&r.task===2&&r.correct).length===1,'Mexican answer saved incorrectly');
 await openUniversalCourse(course);
 panel=document.querySelector('#mova-universal-panel');
 assert(current()?.includes('Práctica')&&task(2).querySelector('input').value==='Hola!','Draft and position after reopen');
 click(panel,'Siguiente lección →');
 await record(task(3));
 assert(writes.some(r=>r.table==='mova_language_answers'&&r.course_id==='mx'&&r.task===3&&r.correct&&r.answer==='completed'),'Mexican recording completion');
 assert(voiceUploads.length===1,'Only Spanish recording should call voice storage');
 tabs(panel).find(b=>b.textContent.includes('Comprensión auditiva')).click();
 const card=panel.querySelector('article');
 click(card,'Adiós');click(card,'Hola');
 enter(card.querySelector('input'),'¡Buenos días!');
 assert(card.textContent.includes('✓ Correcto')&&card.textContent.includes('✓ ¡Muy bien!'),'Mexican dictation variant');
 await tick();
 tabs(panel).find(b=>b.textContent.includes('Resultados')).click();
 const completed=panel.querySelector('[data-mova-result]');
 assert(completed.textContent==='4 / 4 · 100%','Mexican required task total');
 emit('mova_language_artifacts',{user_id:'qa',course_id:'mx',day:1,kind:'game',item:'listen',payload:{score:2,total:2}});
 assert(completed.parentElement.textContent.includes('Juego de audio · 2/2'),'Missing remote game score');
 await tick();
 const before=writes.length;
 window.movaCourseOwner=true;
 await openUniversalCourse(course,'qa');
 panel=document.querySelector('#mova-universal-panel');
 tabs(panel).find(b=>b.textContent.includes('Práctica')).click();
 assert(task(2).querySelector('input').readOnly,'Review input must be read only');
 await tick();
 assert(writes.length===before,'Review changed student records');
 window.movaCourseOwner=false;
 tables.mova_language_lessons.push({course_id:'cards',day:1,content:{
  format:'mova-universal-v1',title:'Tarjetas',exercises:[{...match,kind:'flashcards'}]
 }});
 await openUniversalCourse({...course,id:'cards'});
 panel=document.querySelector('#mova-universal-panel');
 click(task(0),'Siguiente →');click(task(0),'Siguiente →');await tick();
 click(task(0),'Volver a jugar');
 assert(task(0).querySelector('h2')?.textContent==='uno','Flashcard replay did not return to first card');
 await tick();
 window.movaSetUser('other');
 assert(!context.progressService.read('qa','mx'),'Resume leaked into another local account');
}

window.addEventListener('load',async()=>{
 const status=document.querySelector('#test-result');
 window.movaSetUser('qa');
 window.movaReviewMode=false;
 window.movaCourseOwner=false;
 window.movaCertificateIdentity={id:'qa'};
 window.MovaBackend={getClient:async()=>client,getSession:async()=>({user:{id:'qa'},access_token:'test'})};
 window.movaCheckCourseAccess=async()=>true;
 try{
  installAudioFixture();
  const scenario=new URLSearchParams(location.search).get('scenario');
  if(scenario==='practice'){
   await russian();
   const id=await spanish();
   await mexico(id);
  }else await syncCourses(scenario==='writer');
  await tick();
  status.textContent=window.errors.length?window.errors.join('\n'):'passed';
 }catch(error){status.textContent=[error.stack,...window.errors].join('\n')}
},{once:true});

// Exercise the real NIKA controller. No audio, account, model or service is contacted.
async function oralPractice(root,day,block){
 let channel,ended=0;
 const before=released,originalFetch=window.fetch;
 window.RTCPeerConnection=class{
  addTrack(){}
  createDataChannel(){return channel={send(){},close(){}}}
  async createOffer(){return {sdp:'fixture'}}
  async setLocalDescription(){}
  async setRemoteDescription(){channel.onopen()}
  close(){}
 };
 window.fetch=async(url,{body})=>{
  assert(url==='/fixture/functions/v1/nika-managed-call','Unexpected voice endpoint');
  if(JSON.parse(body).action==='end')ended++;
  return {ok:true,json:async()=>({remaining_seconds:60,session_id:'fixture',sdp:'fixture'})};
 };
 click(root,'🎙 Hablar con NIKA');
 await tick();
 assert(channel?.onmessage,'Voice controller did not connect');
 const emit=(type,data={})=>channel.onmessage({data:JSON.stringify({type,...data})});
 const done=()=>JSON.parse(localStorage.getItem(window.MovaLessonCore.russianProgressKey(day))||'[]').includes(block);
 function turn(item_id,transcript){
  emit('input_audio_buffer.speech_started',{audio_start_ms:0});
  emit('input_audio_buffer.speech_stopped',{item_id,audio_end_ms:900});
  emit('input_audio_buffer.committed',{item_id});
  emit('conversation.item.input_audio_transcription.completed',{item_id,transcript});
  emit('response.done',{response:{status:'completed'}});
  emit('output_audio_buffer.stopped');
 }
 emit('session.updated');
 emit('response.done',{response:{status:'completed'}});
 emit('output_audio_buffer.stopped');
 turn('noise','[noise]');
 turn('1','Привет');
 turn('2','Я из Мексики');
 assert(!done(),'Noise or greeting counted as an oral turn');
 turn('3','Я студент');
 assert(done(),'Three oral turns did not complete day '+day+' block '+block);
 if(day===1)click(root,'Terminar conversación');
 else tabs(root)[1].click();
 await tick();
 assert(released===before+1&&ended===1,'Conversation did not release its session on navigation');
 window.fetch=originalFetch;
}

async function syncRussian(writer){
 const root=document.querySelector('#lesson-content');
 assert(!localStorage.getItem('mova-day30-answers-1'),'Russian profile was reused');
 if(!writer)window.MovaRussianData[30].tasks[1][0]='Gramática A1';
 renderLesson();
 const sync=installLearningSync(context);
 await sync.syncMovaBlocks();
 await sync.connectDrafts();
 await tick();
 if(writer){
  document.querySelector('#day-list [data-day="30"]').click();
  await tick();
  click(root,'2 · Gramática');
  click(root,'живу');
  tabs(root)[0].click();
  click(root,'4 · Expresión escrita');
  const data=window.MovaRussianData[30];
  enter(root.querySelector('input[placeholder="Escribe en ruso"]'),data.words[data.tasks[3][2]][0]);
  tabs(root)[0].click();
  click(root,'5 · Conversación con NIKA');
  await oralPractice(root,30,4);
  await sync.syncMovaBlocks();
  await tick();
  const rows=tables.mova_exercise_drafts.filter(row=>row.day_number===30);
  assert(rows.filter(row=>row.field_key.startsWith('answer-')).length===2,'Russian cloud answers missing');
  assert(rows.some(row=>row.field_key.startsWith('field-v2-')&&row.value===data.words[data.tasks[3][2]][0]),'Russian text draft missing');
 }else{
  assert(activeDay===30,'Russian resume did not restore day 30');
  assert(JSON.parse(localStorage.getItem('mova-day30-done-v6')).includes(4),'Russian oral block not restored');
  assert(!localStorage.getItem('mova-day30-answers-1'),'Russian test copied local answers');
  assert(tabs(root)[1]?.getAttribute('aria-current')==='step','Russian results tab not restored');
 }
 const result=root.querySelector('[data-mova-result]');
 assert(result?.textContent.startsWith('2 / 38 · 5%'),'Russian exam '+result?.textContent);
 assert(root.textContent.includes('Conversación realizada')&&!root.textContent.includes('Finalizar curso'),'Russian exam eligibility');
 if(!writer){
  tabs(root)[0].click();
  click(root,'4 · Expresión escrita');
  await tick();
  const data=window.MovaRussianData[30];
  assert(root.querySelector('input[placeholder="Escribe en ruso"]').value===data.words[data.tasks[3][2]][0],'Russian draft missing on second device');
 }
}

const dialogues=[
 [['Hola','Привет'],['Adiós','Пока']],
 [['¿Qué tomas?','Что пьёшь?'],['Agua','Вода']]
];
function choices(panel){
 const node=controls(panel,'[data-mova-mission]').find(n=>!n.closest('[hidden]'));
 assert(node,'Missing visible mission choices');
 return node;
}
async function world(panel,course,writer){
 const spanish=course!=='mx';
 const checkpoint=()=>writes.filter(r=>r.course_id===course&&r.item==='world-checkpoint');
 if(spanish)click(panel,'MOVA World');
 else click(panel,'Empezar o continuar');
 if(writer){
  const first=choices(panel);
  click(first,'Agua');
  assert(!checkpoint().length,'Wrong answer moved the cursor');
  failCheckpoint=true;
  click(first,'Adiós');
  await tick();
  assert(choices(panel)===first&&!checkpoint().length,'Save failure skipped a scene');
  const correct=controls(first,'button').find(n=>n.textContent==='Adiós');
  assert(correct,'Correct answer should be retryable after a failed checkpoint'); correct.click();
  await tick();
  assert(checkpoint().length===1&&checkpoint()[0].payload.scene===1&&checkpoint()[0].payload.turn===0,'Checkpoint saved incorrectly');
  assert(checkpoint()[0].kind===(spanish?'game':'draft'),'Wrong storage contract');
 }else{
  assert(choices(panel).parentElement.textContent.includes('¿Qué tomas?'),'World did not resume at the second scene');
  click(choices(panel),'Agua');
  await tick();
  assert(writes.some(r=>r.course_id===course&&r.kind==='game'&&r.item==='world'&&r.payload.score===2),'World result missing');
  const restart=controls(panel,'button').find(b=>['Начать заново','Volver a empezar'].includes(b.textContent)&&!b.disabled&&!b.closest('[hidden]'));
  assert(restart,'World restart button missing');
  await clickWhenReady(panel,restart.textContent);
  await tick();
  assert(checkpoint().at(-1)?.payload.scene===0&&choices(panel).parentElement.textContent.includes('Hola'),'World replay did not reset the stored position');
 }
}
async function syncCourses(writer){
 if(!writer)Object.assign(tables,JSON.parse(decodeURIComponent(window.seedRows)));
 await syncRussian(writer);
 window.movaCourseLanguage='es';
 const {openSpanish,ES_COURSE}=installSpanishCourse(context);
 const {openUniversalCourse}=installUniversalCourses({...context,spanishCourseId:ES_COURSE});
 const course={id:'mx',language:'es-mx',title:'Español de México',published:true,total_days:1};
 if(writer){
  const lesson={title:'Saludos',subtitle:'Día 1',dialogs:dialogues,
   v:[['Hola','Привет'],['Adiós','Пока'],['Agua','Вода'],['Pan','Хлеб']]};
  tables.mova_language_lessons=[
   {course_id:ES_COURSE,day:1,content:lesson},
   {course_id:ES_COURSE,day:30,content:{...lesson,title:'Examen'}},
   {course_id:'mx',day:1,content:{format:'mova-universal-v1',title:'Saludos',dialogues,exercises:[
    {kind:'dialogue-mission',prompt:'En la tienda',answer:'completed',steps:[
     {prompt:'¿Qué desea?',options:['Pan','No sé'],answer:'Pan'},
     {prompt:'¿Algo más?',options:['Nada más','Hola'],answer:'Nada más'}
    ]},
    {kind:'write',prompt:'Saludo',answer:'hola'}
   ]}}
  ];
  tables.mova_language_answers=Array.from({length:31},(_,task)=>({
   course_id:ES_COURSE,day:30,user_id:'qa',task,answer:'test',correct:true
  }));
 }
 assert(!context.progressService.read('qa','mx')&&!context.progressService.read('qa',ES_COURSE),'Fixture reused browser cache');
 await openSpanish();
 const panel=document.querySelector('#mova-es-panel');
 if(writer){
  tabs(panel)[3].click();
  click(panel,'Привет');
  await tick();
  tabs(panel)[4].click();
 }else assert(tabs(panel)[4]?.getAttribute('aria-current')==='step','Spanish games tab not restored');
 await world(panel,ES_COURSE,writer);
 if(!writer){
  const day=controls(panel,'.mova-spanish-day-list .day-item').at(-1);
  day.click();
  tabs(panel)[7].click();
  assert(panel.querySelector('[data-mova-result]')?.textContent==='31 / 38 · 82%','Spanish exam grading');
  assert(panel.querySelector('[data-exam-sections]')?.textContent.includes('Письмо: 1 / 8'),'Spanish exam section totals');
  assert(!panel.textContent.includes('Сертификат MOVA'),'Certificate without prerequisites');
 }
 await openUniversalCourse(course);
 const mx=document.querySelector('#mova-universal-panel');
 const tab=label=>tabs(mx).find(n=>n.textContent.includes(label));
 const field=mx.querySelector('[data-mova-draft-task="1"] input');
 if(writer){
  tab('Práctica').click();
  click(choices(mx),'No sé');
  click(choices(mx),'Pan');await tick();
  failNextAnswer=true;
  click(choices(mx),'Nada más');await tick();
  click(choices(mx),'Nada más');await tick();
  assert(writes.filter(r=>r.table==='mova_language_answers'&&r.course_id==='mx'&&r.task===0&&r.correct).length===1,'Dialogue completion or retry failed');
  click(mx,'Siguiente →');
  field.value='hol';
  field.dispatchEvent(new Event('input',{bubbles:true}));
  await tick();
  tab('Juegos').click();
 }else{
  assert(tab('Juegos')?.getAttribute('aria-current')==='step','Mexican games tab not restored');
  assert(field.value==='hol','Unsubmitted Mexican draft not restored');
  assert(mx.querySelector('[data-mova-result]')?.textContent==='1 / 2 · 50%','Mexican answer not restored');
 }
 await world(mx,'mx',writer);
 await tick();
 if(writer)document.querySelector('#test-rows').textContent=encodeURIComponent(JSON.stringify(tables));
 else{
  assert(!writes.some(r=>r.table==='mova_language_answers'),'Reader resubmitted saved answers');
  assert(!writes.some(r=>r.user_id!=='qa'),'Cross-account write');
 }
}
