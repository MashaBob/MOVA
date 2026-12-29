import {installUniversalCourses} from '../mova-universal-courses.mjs';
import {createProgressService} from '../mova-progress-service.mjs';

const nextTick=()=>new Promise(resolve=>setTimeout(resolve,0));
const check=(condition,message)=>{if(!condition)throw Error(message)};
const pairs=[['hoy','сегодня'],['ayer','вчера']];
const course={id:'fixture',language:'es',title:'Test B1',level:'B1',total_days:1,published:true};
const exercises=[
 {kind:'flashcards',prompt:'Tarjetas',answer:'completed',pairs},
 {kind:'matching',prompt:'Pares',answer:'completed',pairs},
 {kind:'maze',prompt:'Laberinto',answer:'completed',grid:[['start','finish'],['path','wall']]},
 {kind:'choice',prompt:'Quizá',answer:'возможно',options:['возможно','siempre','nunca']},
 {kind:'dialogue-mission',prompt:'Conversación',answer:'completed',steps:[{prompt:'Hola',answer:'Hola',options:['Hola','Adiós']}]},
 {kind:'recording',prompt:'Graba',answer:'completed',prompts:['Hola']},
 {kind:'dictation',prompt:'Dictado',answer:'mañana',stimulus:{kind:'tts',value:'mañana'}}
];
const lesson={format:'mova-universal-v1',title:'Una conversación',exercises,
 dialogues:[[['Hola','Привет'],['Adiós','Пока']]]};
const writes=[],tables={mova_language_lessons:[{course_id:course.id,day:1,content:lesson}]};
let rejectAnswer=false;
const client={
 from(table){
  const rows=tables[table]??=[],filters={};
  return {
   select(){return this},eq(k,v){filters[k]=v;return this},order(){return this},range(){return this},
   then(resolve){resolve({data:rows.filter(r=>Object.entries(filters).every(([k,v])=>r[k]===v)),error:null})},
   async upsert(row,{onConflict}){
    if(rejectAnswer&&table==='mova_language_answers'){rejectAnswer=false;return {error:Error('offline')}}
    writes.push({table,...row});
    const old=rows.find(r=>onConflict.split(',').every(k=>r[k]===row[k]));
    if(old)Object.assign(old,row);else rows.push({...row});
    return {error:null};
   }
  };
 },
 channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}
};
const count=i=>writes.filter(w=>w.table==='mova_language_answers'&&w.task===i).length;
const panel=()=>document.getElementById('mova-universal-panel');
const current=()=>panel().querySelector('.lesson-block:not([hidden])');
const tab=label=>{
 const btn=[...panel().querySelectorAll('nav button')].find(n=>n.textContent.includes(label));
 check(btn,'No tab '+label);btn.click();
};
function click(label,root=current()){
 const btn=[...root.querySelectorAll('button')].find(n=>n.textContent===label&&!n.disabled&&!n.closest('[hidden]'));
 check(btn,'Blocked or missing button '+label);
 btn.click();
}
async function clickWhenReady(label,root=current(),attempts=100){
 for(let i=0;i<attempts;i++){
  const btn=[...root.querySelectorAll('button')].find(n=>n.textContent===label&&!n.disabled&&!n.closest('[hidden]'));
  if(btn){btn.click();return}
  await nextTick();
 }
 const state=[...root.querySelectorAll('button')].map(n=>({text:n.textContent,disabled:n.disabled,hidden:!!n.closest('[hidden]')}));
 check(false,'Timed out waiting for '+label+'; controls='+JSON.stringify(state));
}
const next=()=>click('Далее →',panel());
async function enter(value){
 const input=current().querySelector('input');
 check(input&&!input.readOnly,'Expected written input');
 input.value=value;
 input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
 await nextTick();
}
async function run(){
 const ctx={client,currentUser:'test'};
 ctx.progressService=createProgressService(ctx);
 window.movaCourseOwner=false;
 window.movaCheckCourseAccess=async()=>true;
 window.MovaNikaVoice={mount(){}};
 window.MovaBackend={base:location.origin,key:'fixture',getSession:async()=>({access_token:'fixture'})};
 const signals=[];
 window.fetch=(_,options)=>new Promise((resolve,reject)=>{
  const signal=options.signal;
  signals.push(signal);
  signal.addEventListener('abort',()=>reject(new DOMException('Cancelled','AbortError')),{once:true});
 });
 const {openUniversalCourse}=installUniversalCourses(ctx);
 const reopen=async student=>{await openUniversalCourse(course,student);await nextTick()};
 await reopen();
 click('🔊 Прослушать');click('🔊 Прослушать');await nextTick();
 check(signals.length===1,'Double tap sent two speech requests');
 next();
 check(signals[0].aborted,'Old card still playing');
 click('Перейти к диалогам →');await nextTick();
 check(ctx.progressService.read('test',course.id).block==='dialogues:0','Card overwrote saved dialogue');
 await reopen();
 check(current().textContent.includes('Diálogo')&&panel().querySelector('nav [aria-current=step]').textContent.includes('Диалоги'),'Dialogue resume');
 tab('Карточки');
 check(current().querySelector('h2').textContent==='ayer','Lost card position');
 rejectAnswer=true;next();await nextTick();
 click('Повторить сохранение');await nextTick();
 await clickWhenReady('Повторить сохранение',panel());
 await nextTick();
 await clickWhenReady('Повторить',panel());
 check(current().querySelector('h2').textContent==='hoy','Flashcard restart');
 next();next();await nextTick();
 check(count(0)===1,'Replay duplicated completion');
 tab('Игры');
 for(const label of ['hoy','сегодня','ayer','вчера'])click(label);
 await nextTick();await clickWhenReady('Повторить');click('hoy');
 next();click('★');await nextTick();click('Reiniciar');click('★');await nextTick();
 check(count(2)===1,'Maze replay rewrote progress');
 next();click('Начать или продолжить');
 check(current().textContent.includes('Пока')&&current().querySelector('input'),'Single scene gives away the answer');
 await enter('Hola');
 check(current().querySelector('input')&&!writes.some(w=>w.item==='world-checkpoint'),'Wrong written turn advanced the world');
 await enter('Adiós');
 check(writes.filter(w=>w.item==='world-checkpoint').length===1,'Written turn saved more than once');
 check(current().textContent.includes('Все ситуации пройдены'),'Scene answer rejected');
 tab('Практика');
 check(current().querySelectorAll('.mova-answer-card').length===0,'Single-option giveaway');
 await enter('возможно');
 check(count(3)===1&&tables.mova_language_answers.some(row=>row.task===3&&row.correct),'Written answer identity');
 next();click('Hola');await nextTick();click('Повторить');click('Hola');await nextTick();
 check(count(4)===1,'Mission replay rewrote progress');
 next();
 tables.mova_language_answers.push({course_id:course.id,user_id:'test',day:1,task:5,answer:'completed',correct:true});
 await reopen();
 check(current().textContent.includes('Grabar'),'Cannot record after reopening');
 tab('Аудирование');
 click('Hola');click('Adiós');
 check(current().textContent.includes('✓ Correcto'),'Listening cannot retry after wrong option');
 next();click('🔊 Escuchar dictado');await nextTick();
 await enter('mañana');
 check(signals.length===2&&signals[1].aborted,'Playback survived answer');
 check(count(6)===1,'Enter saved twice');
 tab('Результаты');
 check(current().querySelector('[data-mova-result]')?.textContent==='7 / 7 · 100%','Replays or optional games changed the required total');
 check(count(1)===1,'Matching replay duplicated completion');
 tab('Аудирование');
 lesson.listening=[{audioText:'Hola. Adiós.',question:'¿Qué oyes?',options:['Adiós'],answer:'Adiós'}];
 await reopen();
 check(current().querySelector('article')&&current().querySelector('input'),'Authored audio should replace generated audio');
 check(!current().querySelector('.mova-answer-card'),'Only one listening option');
 const before=writes.length;
 window.movaCourseOwner=true;
 await reopen('test');
 tab('Практика');check(current().querySelector('input').readOnly,'Review input editable');
 tab('Карточки');next();next();await nextTick();
 check(writes.length===before,'Review changed learner data');
}
window.addEventListener('load',async()=>{
 const output=document.getElementById('test-result');
 try{await run();await nextTick();output.textContent=errors.length?errors.join('\n'):'passed'}
 catch(error){output.textContent=[error.stack,...errors].join('\n')}
},{once:true});
