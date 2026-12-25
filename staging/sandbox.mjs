import {installLearningSync} from '../mova-learning-sync.mjs';
import {installSpanishCourse} from '../mova-spanish-course.mjs';
import {installUniversalCourses} from '../mova-universal-courses.mjs';
import {createProgressService} from '../mova-progress-service.mjs';

const learner={id:'sandbox'};
const session={user:learner};
const tables=JSON.parse(localStorage.getItem('tables')||'{}');
const lessons=tables.mova_language_lessons=[];

// Only implement the query operations used by these lessons. No API or auth SDK is loaded.
const client={
 auth:{getSession:async()=>({data:{session}})},
 from(table){
  const rows=tables[table]??=[];
  const filters={};
  let start=0,end;
  const matches=()=>rows.filter(row=>Object.entries(filters).every(([k,v])=>row[k]===v)).slice(start,end);
  return {
   select(){return this},
   eq(k,v){filters[k]=v;return this},
   order(){return this},
   range(first,last){start=first;end=last+1;return this},
   async maybeSingle(){return {data:matches()[0]||null,error:null}},
   then(resolve,reject){return Promise.resolve({data:matches(),error:null}).then(resolve,reject)},
   async upsert(record,{onConflict,ignoreDuplicates}){
    for(const row of [record].flat()){
     const old=rows.find(x=>onConflict.split(',').every(k=>x[k]===row[k]));
     if(!old)rows.push({...row});
     else if(!ignoreDuplicates)Object.assign(old,row);
    }
    const {mova_language_lessons,...progress}=tables;
    localStorage.setItem('tables',JSON.stringify(progress));
    return {error:null};
   }
  };
 },
 channel(){return {on(){return this},subscribe(){return this}}},
 removeChannel(){}
};

const context={client,currentUser:learner.id};
context.progressService=createProgressService(context);

async function russian(){
 window.movaCourseLanguage='ru';
 document.getElementById('lesson-view').classList.add('active');
 renderLesson();
 const sync=installLearningSync(context);
 await sync.syncMovaBlocks();
 await sync.connectDrafts();
}

async function spanish(course){
 window.movaCourseLanguage='es';
 const {ES_COURSE,openSpanish}=installSpanishCourse(context);
 const greetings=[['Hola','Привет'],['Adiós','Пока'],['Agua','Вода'],['Pan','Хлеб'],
  ['Gracias','Спасибо'],['Por favor','Пожалуйста'],['Buenos días','Доброе утро'],['Hasta luego','До встречи']];
 if(course==='es'){
  lessons.push({course_id:ES_COURSE,day:1,content:{
   title:'Saludos',subtitle:'Día 1',v:greetings,
   dialogs:[[['Buenos días','Доброе утро'],['Hola','Привет']],[['Hasta luego','До встречи'],['Adiós','Пока']]]
  }});
  await openSpanish();
  const label=document.querySelector('#mova-es-panel .lesson-hero .eyebrow');
  if(label)label.textContent='A1 · Один тестовый урок';
  return;
 }
 const {openUniversalCourse}=installUniversalCourses({...context,spanishCourseId:ES_COURSE});
 lessons.push({course_id:'mx',day:1,content:{
  format:'mova-universal-v1',title:'En la panadería',
  dialogues:[[['¿Qué tal?','Как дела?'],['Muy bien, gracias','Хорошо, спасибо']],
   [['Un bolillo, por favor','Одну булочку, пожалуйста'],['Aquí tiene','Вот, держите']]],
  exercises:[
   {kind:'write',prompt:'Как сказать «привет» по-испански?',answer:'hola'},
   {kind:'matching',answer:'completed',prompt:'Соедините пары',pairs:[['bolillo','булочка'],['agua','вода'],['pan','хлеб']]},
   {kind:'dialogue-mission',prompt:'En la panadería',answer:'completed',steps:[
    {prompt:'¿Qué desea?',options:['Un bolillo','Hasta mañana'],answer:'Un bolillo'},
    {prompt:'¿Algo más?',options:['Nada más, gracias','Buenos días'],answer:'Nada más, gracias'}
   ]},
   {kind:'recording',prompt:'Pide un bolillo',answer:'completed',prompts:['Un bolillo, por favor']}
  ],
  listening:[{title:'Escucha',question:'¿Qué escuchaste?',options:['Hola','Adiós'],answer:'Hola'}]
 }});
 await openUniversalCourse({id:'mx',language:'es-mx',title:'Español de México',published:true,total_days:1,level:'A1'});
}

window.addEventListener('load',async()=>{
 const requested=new URLSearchParams(location.search).get('course');
 const course=['ru','es','mx'].includes(requested)?requested:'ru';
 document.querySelector('[data-course="'+course+'"]').setAttribute('aria-current','page');
 window.movaReviewMode=false;
 window.movaCourseOwner=false;
 window.movaCertificateIdentity=learner;
 window.MovaBackend={base:'',environment:'sandbox',getClient:async()=>client,getSession:async()=>session};
 window.movaCheckCourseAccess=async()=>true;
 if(course==='ru')await russian();
 else await spanish(course);
 await new Promise(resolve=>setTimeout(resolve,0));
 if(!document.querySelector('.view.active .mova-lesson-tabs > button'))throw Error('Missing lesson tabs for '+course);
 if(!document.documentElement.dataset.error){
  document.getElementById('qa-status').textContent='';
  document.documentElement.dataset.ready=course;
 }
},{once:true});
