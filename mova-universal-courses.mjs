/** Каталог, импорт, публикация и отображение универсальных курсов. */
export function installUniversalCourses(context){
/* MOVA data-defined course catalog, importer and renderer. */
const legacyCourseIds=new Set([context.spanishCourseId,'f2ed520b-e3e5-4401-b695-0e5ac4495eb8']);
let catalogEpoch=0,universalEpoch=0;
function validateCoursePackage(raw){return window.MovaUniversalEngine.validate(raw)}
async function importUniversalCourse(raw){
 if(!window.movaCourseOwner||!context.currentUser)throw Error('Solo organizadora');
 const p=validateCoursePackage(raw),uid=context.currentUser,id=crypto.randomUUID();
 const course={id,title:p.title,description:String(p.description||''),language:p.language,level:String(p.level||'A1'),total_days:p.lessons.length,published:false};
 const created=await context.client.from('courses').insert(course);if(created.error)throw created.error;
 if(uid!==context.currentUser)throw Error('Sesión cerrada');
 const rows=p.lessons.map((content,i)=>({course_id:id,day:i+1,content:{...content,format:'mova-universal-v1'}}));
 const result=await context.client.from('mova_language_lessons').insert(rows);if(result.error)throw Error('Curso creado como borrador; lecciones no guardadas: '+result.error.message);
 if(uid!==context.currentUser)throw Error('Sesión cerrada');
 const verify=await context.client.from('mova_language_lessons').select('day').eq('course_id',id);
 if(verify.error||verify.data.length!==rows.length)throw Error('No se pudo verificar la importación; el curso sigue como borrador');
 return id;
}
function courseImportUI(grid){
 const card=document.createElement('article');card.className='course-card';grid.append(card);
 const {e,b}=window.MovaLessonCore;e('h3','Importar nuevo curso',card);e('p','Archivo JSON · se importa como borrador',card);
 const file=e('input','',card);file.type='file';file.accept='.json,application/json';const status=e('p','',card);
 const example={title:'Mi curso',language:'es',level:'A1',description:'',lessons:[{title:'Saludos',grammar:'Hola es un saludo.',vocabulary:[['Hola','Привет']],dialogues:[[['Hola','Привет'],['Buenos días','Доброе утро']]],exercises:[{kind:'choice',prompt:'Elige la traducción de Hola',answer:'Привет',options:['Привет','Пока']},{kind:'write',prompt:'Escribe Hola',answer:'Hola'}]}]};
 b(card,'Descargar plantilla',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(example,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='mova-course.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 const submit=b(card,'Importar JSON',async()=>{if(!file.files[0]){status.textContent='Selecciona un archivo';return}submit.disabled=true;try{if(file.files[0].size>2000000)throw Error('Máximo 2 MB');const id=await importUniversalCourse(JSON.parse(await file.files[0].text()));status.textContent='Curso importado: '+id;renderCourses()}catch(err){status.textContent=err.message||'Error de importación'}finally{submit.disabled=false}});
}
async function openUniversalCourse(course,student=null){
 const uid=context.currentUser,owner=window.movaCourseOwner,review=!!student,run=++universalEpoch;
 if(!uid||(!owner&&(!course.published||course.language!==window.movaCourseLanguage))||(review&&!owner))return;
 const core=window.MovaLessonCore,{e,b}=core,valid=()=>uid===context.currentUser&&run===universalEpoch&&panel.isConnected&&panel.classList.contains('active');
 document.getElementById('mova-universal-panel')?.remove();
 const panel=e('section','',document.getElementById('lesson-view').parentElement);panel.id='mova-universal-panel';panel.className='view active';document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v===panel));
 const close=()=>{universalEpoch++;window.movaTTSStop?.();watch.disconnect();panel.remove();window.removeEventListener('mova-nika-account-change',close)};
 const watch=new MutationObserver(()=>{if(!panel.classList.contains('active'))close()});watch.observe(panel,{attributes:true,attributeFilter:['class']});window.addEventListener('mova-nika-account-change',close);
 b(panel,'← Cursos',()=>{close();show('courses')});e('h2',course.title,panel);const status=e('p','Cargando…',panel),body=e('div','',panel);body.className='lesson-content';
 try{
 const l=await context.client.from('mova_language_lessons').select('day,content').eq('course_id',course.id).order('day');if(l.error)throw l.error;if(!valid())return;
 const engine=window.MovaUniversalEngine;engine.validateRows(course,l.data);
 const answers=new Map(),store=window.MovaLearningStore.create(context.client);if(!owner||review){const q=await store.readAll('answers',{userId:student||uid,courseId:course.id,columns:'day,task,answer,correct',isCurrent:valid});if(!valid())return;if(q.error)throw q.error;q.data.forEach(x=>answers.set(x.day+':'+x.task,x))}
 const select=e('select','',panel);panel.insertBefore(select,body);
 function refresh(){const p=engine.progress(l.data,answers);status.textContent=p.done+'/'+p.total+' · '+p.percent+'%';[...select.options].forEach(o=>o.disabled=!engine.canOpen(Number(o.value),l.data,answers,owner));return p}
 l.data.forEach(x=>{const o=e('option',x.day+' · '+x.content.title,select);o.value=x.day});
 function draw(day){if(!valid()||!engine.canOpen(day,l.data,answers,owner))return;window.movaTTSStop?.();body.replaceChildren();const row=l.data.find(x=>x.day===day),lesson=row.content;select.value=day;e('h3',lesson.title,body);if(lesson.grammar)e('p',lesson.grammar,body);const speak=t=>window.movaTTS?.(t,{lang:engine.locale(course.language)});for(const v of lesson.vocabulary||[]){const p=e('p',v[0]+' — '+v[1],body);b(p,'🔊',()=>speak(v[0]))}for(const dialog of lesson.dialogues||[]){const p=core.section(body,'Diálogo');for(const v of dialog){const line=e('p',v[0]+' — '+v[1],p);b(line,'🔊',()=>speak(v[0]))}}
 lesson.exercises.forEach((x,i)=>{const block=core.section(body,(i+1)+' · '+x.prompt),key=day+':'+i;const feedback=e('p','',block);const previous=answers.get(key);if(previous)feedback.textContent=(previous.correct?'✓ ':'✗ ')+previous.answer;const submit=core.createAnswerSubmission({readOnly:review,isCurrent:valid,write:async a=>{const record={user_id:uid,course_id:course.id,day,task:i,answer:a.value,correct:a.correct,updated_at:new Date().toISOString()};if(!owner){const q=await window.MovaLearningStore.create(context.client).save('answers',record);if(q.error)throw q.error}if(valid()){answers.set(key,record);refresh()}}});core.renderPracticeInput({parent:block,kind:x.kind,options:x.options||[],words:x.words||[],previous,readOnly:review,shuffle:core.shuffleItems,onAnswer:async v=>{const a=await submit(v,x.answer);if(!valid())return;if(a.status==='saved')feedback.textContent=a.correct?'✓ Correcto':'Intenta otra vez';else if(a.status==='error')feedback.textContent='No se pudo guardar. Intenta de nuevo.'}})});
 const mission=core.section(body,'NIKA · Práctica oral');const voiceStatus=e('p','Lista para conversar',mission),transcript=e('div','',mission),player=e('audio','',mission);player.autoplay=true;player.setAttribute('playsinline','');const target=course.language==='es'?'español':course.language==='ru'?'ruso':course.language,explanation=course.language==='es'?'ruso':'español';window.MovaNikaVoice.mount({parent:mission,root:panel,player,status:voiceStatus,transcript,button:b,element:e,readOnly:review,isCurrent:valid,language:course.language==='es'?'ru':'es',instructions:lesson.nika?.instructions||('Enseña '+target+' con explicaciones en '+explanation+'. Nivel '+course.level+'. Tema: '+lesson.title+'. Una pregunta por turno; espera y corrige con paciencia.'),firstPrompt:lesson.nika?.firstPrompt||('Presenta la actividad '+lesson.title+' y formula una pregunta breve en '+target+'.')});
 b(body,'Siguiente lección →',()=>{if(day<course.total_days&&engine.canOpen(day+1,l.data,answers,owner))draw(day+1);else refresh()});
 }
 select.onchange=()=>draw(Number(select.value));draw(refresh().next);
 }catch(err){if(valid())status.textContent=err.message||'Error al cargar curso'}
}
const legacyCatalogRender=renderCourses;
renderCourses=function(){legacyCatalogRender();const uid=context.currentUser,run=++catalogEpoch,grid=document.getElementById('course-grid');if(!uid||!grid)return;if(window.movaCourseOwner)courseImportUI(grid);(async()=>{const q=await context.client.from('courses').select('id,title,description,language,level,total_days,published').order('created_at');if(q.error||uid!==context.currentUser||run!==catalogEpoch)return;for(const course of q.data){if(legacyCourseIds.has(course.id))continue;if(!window.movaCourseOwner&&!course.published)continue;const {e,b}=window.MovaLessonCore,card=e('article','',grid);card.className='course-card';e('h3',course.title,card);e('p',course.level+' · '+course.total_days+' lecciones'+(course.published?'':' · Borrador'),card);b(card,'Abrir curso →',()=>openUniversalCourse(course));if(window.movaCourseOwner&&!course.published)b(card,'Publicar',async()=>{const l=await context.client.from('mova_language_lessons').select('day,content').eq('course_id',course.id);try{if(l.error)throw l.error;window.MovaUniversalEngine.validateRows(course,[...l.data].sort((a,b)=>a.day-b.day))}catch(err){e('p',err.message||'Importa todas las lecciones antes de publicar.',card);return}const result=await context.client.from('courses').update({published:true}).eq('id',course.id);if(result.error)e('p',result.error.message,card);else renderCourses()})}})().catch(err=>console.warn('MOVA catalog',err.message))};


 return {openUniversalCourse,importUniversalCourse};
}
