import {installSpanishCourse} from '../mova-spanish-course.mjs';
import {installUniversalCourses} from '../mova-universal-courses.mjs';
import {createProgressService} from '../mova-progress-service.mjs';

const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const controls=(parent,selector)=>[...parent.querySelectorAll(selector)];
const tabs=parent=>controls(parent,'.mova-lesson-tabs > button');
function click(parent,label){
 const button=controls(parent,'button').find(b=>b.textContent===label&&!b.closest('[hidden]'));
 assert(button&&!button.disabled,'Missing or disabled button '+label);
 button.click();
}
function enter(input,value){
 assert(input&&!input.readOnly,'Editable answer expected');
 input.value=value;
 input.dispatchEvent(new Event('input',{bubbles:true}));
 input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
}

// In-memory rows obey the same account, course, day and task filters as the adapters.
const tables={},writes=[],channels=new Set();
let failNextAnswer=false;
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
  async getUserMedia(){return {getTracks:()=>[{stop(){released++}}]}}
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
 assert(controls(panel,'button').filter(b=>b.textContent==='Parejas').length===1,'Duplicate game menu');
 click(panel,'Parejas');
 assert(task(0).hidden&&!task(1).hidden,'First unfinished game');
 assert(context.progressService.read('qa','mx').block==='exercises:1','Game resume key');
 click(task(1),'uno');click(task(1),'two');click(task(1),'one');
 failNextAnswer=true;
 click(task(1),'dos');click(task(1),'two');
 await tick();
 click(task(1),'Reintentar guardar');
 await tick();
 click(task(1),'Volver a jugar');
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
 window.MovaBackend={getClient:async()=>client};
 window.movaCheckCourseAccess=async()=>true;
 try{
  installAudioFixture();
  await russian();
  const id=await spanish();
  await mexico(id);
  await tick();
  status.textContent=window.errors.length?window.errors.join('\n'):'passed';
 }catch(error){status.textContent=[error.stack,...window.errors].join('\n')}
},{once:true});
