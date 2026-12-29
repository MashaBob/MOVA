import {createContinueLearningHandler,selectLatestStartedCourse} from './mova-continue-learning.mjs?v=1';
import {renderDialogueWorld} from './mova-dialogue-world.mjs?v=3';
import { startSpanishTranslationGame } from './mova-spanish-translation-game.mjs?v=3';
import { startSpanishMemoryGame } from './mova-spanish-memory-game.mjs';
import { startSpanishLettersGame } from './mova-spanish-letters-game.mjs?v=3';
import { startSpanishListenGame } from './mova-spanish-listen-game.mjs?v=3';
import { startWordSearch, normalizeWordSearchText } from './mova-word-search.mjs';
import { createSpanishAnswerExplanation } from './mova-spanish-answer-explanation.mjs?v=2';
import { practiceHint } from './mova-practice-hints.mjs';
import {universalTaskIdentity} from './mova-course-identity.mjs';
import {spanishProgress} from './mova-spanish-lesson-state.mjs?v=2';
import {applyAnswerUpdate} from './mova-progress-service.mjs?v=2';
import { renderLessonTheory } from './mova-lesson-theory.mjs';
import { specs, pairKinds, mediaKinds, pairs, compile, fromPackage } from './mova-studio-lesson-model.mjs';
import { saveStudioDraft } from './mova-studio-draft-storage.mjs';
import { renderCourseImportUI } from './mova-course-import-ui.mjs';
import { createCoursePackages } from './mova-course-packages.mjs';
import { createUniversalMedia, createLessonPlayback } from './mova-universal-media.mjs?v=3';
import { practiceOptions, renderListening } from './mova-universal-practice.mjs?v=2';
import { renderSpeech } from './mova-universal-speech.mjs?v=2';
import { catalogCover, catalogGroup } from './mova-catalog-presentation.mjs';
import { isSpainB1Preview, groupB1PreviewLessons } from './mova-b1-module-navigation.mjs';
/** Каталог, импорт, публикация и отображение универсальных курсов. */
export function installUniversalCourses(context){
/* MOVA data-defined course catalog, importer and renderer. */
const legacyCourseIds=new Set([context.spanishCourseId,'f2ed520b-e3e5-4401-b695-0e5ac4495eb8']);
let catalogEpoch=0,universalEpoch=0,closeUniversal;
const { resolveMedia, attachMedia } = createUniversalMedia(context);

const { validateCoursePackage, importUniversalCourse, template, downloadPackage, readPackage } = createCoursePackages(context);
function courseImportUI(grid){return renderCourseImportUI(grid,{context,validateCoursePackage,importUniversalCourse,template,downloadPackage,renderCourses,e,b})}
async function openUniversalCourse(course,student=null){
if(!await window.movaCheckCourseAccess?.()){show('subscription');return;}
 const uid=context.currentUser,owner=window.movaCourseOwner,review=!!student;
 if(!uid||(!owner&&!course.published)||(review&&!owner))return;
 closeUniversal?.();
 const run=++universalEpoch;
 const core=window.MovaLessonCore,{e,b}=core,valid=()=>uid===context.currentUser&&run===universalEpoch&&panel.isConnected&&panel.classList.contains('active');
 document.getElementById('mova-universal-panel')?.remove();
 const panel=e('section','',document.getElementById('lesson-view').parentElement);panel.id='mova-universal-panel';panel.dataset.keyboardLanguage=course.language;panel.className='view active';const theme=e('style','',panel);theme.textContent=`
#mova-universal-panel .lesson-content button:not([aria-current]){appearance:none;box-sizing:border-box;font:inherit;font-size:15px;font-weight:600;line-height:1.35;min-height:46px;padding:10px 16px;margin:4px;border:1px solid #78c9cf;border-radius:12px;background:#eaf8fa;color:#164c60;white-space:normal;overflow-wrap:anywhere;cursor:pointer;transition:background .15s,box-shadow .15s}
#mova-universal-panel .lesson-content button:not([aria-current]):hover:not(:disabled){background:#d1f0f2;box-shadow:0 2px 8px #168f9120}
#mova-universal-panel .lesson-content button:focus-visible{outline:3px solid #168f91;outline-offset:2px}
#mova-universal-panel .lesson-content button:disabled{opacity:.5;cursor:default}
#mova-universal-panel .lesson-content>button:last-child{display:block;margin:18px 0 0 auto;background:#087f9c;color:white;border-color:#087f9c;min-height:48px}
@media(max-width:600px){#mova-universal-panel .lesson-content button:not([aria-current]){font-size:14px;padding:10px;max-width:100%}}
`;document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v===panel));
 let lessonChannel=null;
 const playback=createLessonPlayback(panel,course.language,valid);
 const {speak}=playback;
 const close=()=>{if(closeUniversal!==close)return;closeUniversal=null;universalEpoch++;playback.dispose();watch.disconnect();if(lessonChannel)context.client.removeChannel(lessonChannel);panel.remove();window.removeEventListener('mova-nika-account-change',close)};
 closeUniversal=close;
 const watch=new MutationObserver(()=>{if(!panel.classList.contains('active'))close()});watch.observe(panel,{attributes:true,attributeFilter:['class']});window.addEventListener('mova-nika-account-change',close);
 b(panel,'← Cursos',()=>{close();show('courses')});e('h2',course.title,panel);const status=e('p','Cargando…',panel),courseMeter=e('progress','',panel);courseMeter.max=100;courseMeter.value=0;courseMeter.setAttribute('aria-label','Progreso del curso');courseMeter.style.cssText='display:block;width:100%;height:12px;margin:10px 0 18px;accent-color:#13a9b7';const body=e('div','',panel);body.className='lesson-content';
 try{
 const l=await context.client.from('mova_language_lessons').select('day,content').eq('course_id',course.id).order('day');if(l.error)throw l.error;if(!valid())return;
 const engine=window.MovaUniversalEngine;engine.validateRows(course,l.data);if(!owner&&!review)remember(course.id);
 const answers=new Map(),store=window.MovaLearningStore.create(context.client);if(!owner||review){const q=await store.readAll('answers',{userId:student||uid,courseId:course.id,columns:'day,task,answer,correct,updated_at',isCurrent:valid});if(!valid())return;if(q.error)throw q.error;q.data.forEach(x=>answers.set(universalTaskIdentity(x.day,x.task),x))}
 const resumeKey='mova-resume:'+(student||uid)+':'+course.id;
 const readLocal=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
 const writeLocal=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 const personal=!owner&&!review;
 const remoteDrafts=new Map(),gameScores=new Map(),gameMenuButtons=new Map();
 let latestRemote=null,updateResults=()=>{};
 const canResume=p=>engine.canOpen(p.day,l.data,answers,owner)&&(p.block===null||typeof p.block==='string');
 if(personal||review){
  const q=await store.readAll('artifacts',{userId:student||uid,courseId:course.id,columns:'day,kind,item,payload,updated_at',isCurrent:valid});
  if(!valid())return;
  const rows=q.error?[]:q.data;
  for(const row of rows){
   if(row.kind==='draft')remoteDrafts.set(row.day+':'+row.item,row.payload);
   if(row.kind==='game')gameScores.set(row.day+':game:'+row.item,row.payload);
  }
  latestRemote=context.progressService.resolve(student||uid,course.id,rows,{includeLocal:personal,accept:canResume});
  if(personal&&latestRemote)context.progressService.cache(uid,course.id,latestRemote);
 }
 let writes=Promise.resolve();
 function syncError(){if(valid())status.textContent='No se pudo sincronizar. Inténtalo de nuevo.'}
 function persist(day,kind,item,payload){
  if(!personal||!valid())return false;
  writes=writes.then(()=>context.progressService.saveArtifact(uid,course.id,day,kind,item,payload))
   .then(result=>!!result).catch(()=>{syncError();return false});
  return writes;
 }
 function rememberPosition(day,block){
  if(!personal||!valid())return;
  const payload=context.progressService.snapshot(day,block);
  context.progressService.save(uid,course.id,payload).catch(syncError);
 }
 async function recordGame(day,name,score,total){
  if(!valid()||review||!Number.isFinite(score)||!Number.isFinite(total)||total<=0)return;
  const payload={score,total,saved_at:new Date().toISOString()};
  if(personal&&!await persist(day,'game',name,payload))return false;
  if(!valid())return true;
  const key=day+':game:'+name;
  if(!(gameScores.get(key)?.saved_at>payload.saved_at))gameScores.set(key,payload);
  updateResults();
  return true;
 }
 function dayProgress(row){
  return core.createProgressState({
   count:row.content.exercises.length,isComplete:i=>answers.get(universalTaskIdentity(row.day,i))?.correct===true
  }).snapshot();
 }
 const select=e('select','',panel);panel.insertBefore(select,body);
 function refresh(){const p=engine.progress(l.data,answers);status.textContent='Progreso del curso · '+p.done+'/'+p.total+' · '+p.percent+'%';courseMeter.value=p.percent;[...select.options].forEach(o=>o.disabled=!engine.canOpen(Number(o.value),l.data,answers,owner));syncProgram();updateResults();return p}
 let group=null,lastSection=null;l.data.forEach(x=>{const section=x.content.section||'';if(section!==lastSection){group=section?e('optgroup','',select):null;if(group)group.label=section;lastSection=section}const o=e('option',x.day+' · '+x.content.title,group||select);o.value=x.day});
 const program=e('details','',panel);panel.insertBefore(program,body);const summary=e('summary','▾ Твоя программа',program);const programBody=e('div','',program);select.hidden=true;select.style.display='none';const lessonButtons=new Map(),moduleCards=new Map();const b1Preview=owner&&!course.published&&isSpainB1Preview(course,l.data)?groupB1PreviewLessons(l.data):null;const navigationGroups=b1Preview||(()=>{const groups=[];let current=null;for(const row of l.data){const name=row.content.section||(course.language==='es'?'Lecciones':'Уроки');if(!current||current.name!==name){current={id:name,title:name,description:'',lessons:[]};groups.push(current)}current.lessons.push(row)}return groups})();for(const module of navigationGroups){let moduleRoot=programBody;if(b1Preview){moduleRoot=e('details','',programBody);moduleRoot.className='mova-b1-module';moduleRoot.open=moduleCards.size===0;const moduleSummary=e('summary','',moduleRoot);moduleSummary.className='mova-b1-module-summary';moduleCards.set(module.id,{root:moduleRoot,summary:moduleSummary,module})}else e('h4',module.title,moduleRoot);if(module.description){const description=e('p',module.description,moduleRoot);description.className='mova-program-description'}const sectionGrid=e('div','',moduleRoot);sectionGrid.className=b1Preview?'mova-b1-module-lessons':'';sectionGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:8px;margin:12px 0 4px';for(const row of module.lessons){const btn=b(sectionGrid,row.content.title,()=>{select.value=row.day;program.open=false;select.onchange?.()});btn.className='mova-program-lesson';lessonButtons.set(row.day,btn)}}
 const syncProgram=()=>{for(const [day,btn] of lessonButtons){const row=l.data.find(x=>x.day===day),{total:size,done,percent}=dayProgress(row);btn.replaceChildren();const mark=e('span',size&&done===size?'✓':done?'◐':'○',btn);mark.className='mova-program-mark';const copy=e('span',row.content.title,btn);copy.className='mova-program-title';const meter=e('span',percent+'%',btn);meter.className='mova-program-percent';const track=e('span','',btn);track.className='mova-program-track';const fill=e('span','',track);fill.style.width=percent+'%';const option=[...select.options].find(o=>Number(o.value)===day);btn.disabled=!!option?.disabled;btn.setAttribute('aria-label',row.content.title+' '+percent+'%');core.setNavigationCurrent(btn,Number(select.value)===day);}for(const {summary:moduleSummary,module} of moduleCards.values()){const stats=module.lessons.map(row=>dayProgress(row)),done=stats.reduce((n,x)=>n+x.done,0),total=stats.reduce((n,x)=>n+x.total,0),percent=total?Math.round(done*100/total):0;moduleSummary.replaceChildren();const title=e('span',module.title,moduleSummary);title.className='mova-b1-module-title';const meta=e('span',module.lessons.length+' temas · '+percent+'%',moduleSummary);meta.className='mova-b1-module-meta';const track=e('span','',moduleSummary);track.className='mova-b1-module-track';e('span','',track).style.width=percent+'%';}const row=l.data.find(x=>x.day===Number(select.value));summary.textContent='▾ Ту programa'.replace('Tu','Твоя')+(row?' · '+row.content.title:'');};
 const programStyle=e('style','',program);programStyle.textContent=`#mova-universal-panel>button,#mova-universal-panel details button,#mova-universal-panel summary{font:inherit;font-weight:600;padding:12px 16px;border:1px solid #80c9cf;border-radius:12px;background:#eaf8fa;color:#164c60;cursor:pointer;min-height:44px;text-align:left}#mova-universal-panel details button[aria-current="step"]{background:#e0f6fa;color:#07516b;border-color:#0b8ca7}#mova-universal-panel details button:disabled{opacity:.45;cursor:default}#mova-universal-panel details{margin:12px 0;padding:14px;border:1px solid #b8dfe3;border-radius:18px;background:#fff}#mova-universal-panel .mova-b1-module{margin:10px 0;padding:0;border:1px solid #b8dfe3;border-radius:16px;background:linear-gradient(145deg,#f5fcfd,#fff);overflow:hidden}#mova-universal-panel .mova-b1-module>summary{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:center;padding:16px;border:0;border-radius:0;background:#f0fafb;color:#07516b;list-style:none}#mova-universal-panel .mova-b1-module>summary::-webkit-details-marker{display:none}#mova-universal-panel .mova-b1-module>summary:after{content:'＋';grid-column:2;grid-row:1;color:#0b86a2;font-size:20px}#mova-universal-panel .mova-b1-module[open]>summary:after{content:'−'}#mova-universal-panel .mova-b1-module-title{font-size:16px;font-weight:750}#mova-universal-panel .mova-b1-module-meta{grid-column:1;color:#64818a;font-size:12px;font-weight:500}#mova-universal-panel .mova-b1-module-track{grid-column:1/3;display:block;height:6px;background:#dcebed;border-radius:8px;overflow:hidden;margin-top:5px}#mova-universal-panel .mova-b1-module-track>span{display:block;height:100%;background:#18aeb8;border-radius:8px}#mova-universal-panel .mova-b1-module-lessons{padding:0 12px 12px}#mova-universal-panel .mova-b1-module .mova-program-lesson{min-height:62px}#mova-universal-panel .mova-b1-module .mova-program-mark{width:26px;height:26px;font-size:12px}#mova-universal-panel .mova-program-lesson{display:grid;grid-template-columns:34px minmax(0,1fr) auto;grid-template-rows:auto 6px;align-items:center;gap:7px 10px;width:100%;min-height:72px;padding:12px;border:1px solid #d5e9eb;background:#fff;border-radius:12px;text-align:left;color:#164c60}#mova-universal-panel .mova-program-mark{grid-row:1/3;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#0b86a2;color:#fff;font-weight:700}#mova-universal-panel .mova-program-title{font-weight:600;line-height:1.25}#mova-universal-panel .mova-program-percent{font-size:12px;color:#66838d}#mova-universal-panel .mova-program-track{grid-column:2/4;height:6px;background:#e5eff0;border-radius:9px;overflow:hidden}#mova-universal-panel .mova-program-track>span{display:block;height:100%;background:#18aeb8;border-radius:9px}#mova-universal-panel .mova-program-lesson[aria-current="step"]{background:#e4f7fb;border-color:#9ddce1}#mova-universal-panel .word-card{background:#fff!important;min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}#mova-universal-panel .word-card h2{font-size:clamp(26px,6vw,38px);color:#123e5e}#mova-universal-panel .word-card button{min-width:160px}#mova-universal-panel .lesson-content progress{width:100%;accent-color:#13a9b7}#mova-universal-panel .mova-program-lesson:disabled{opacity:.6}`;
 const updateNotice=e('div','',panel);panel.insertBefore(updateNotice,body);
 lessonChannel=context.client.channel('mova-lesson-content-'+course.id+'-'+run).on('postgres_changes',{event:'UPDATE',schema:'public',table:'mova_language_lessons',filter:'course_id=eq.'+course.id},event=>{
 if(!valid()||!event.new?.content)return;
 const index=l.data.findIndex(x=>x.day===event.new.day);if(index<0)return;
 const next=l.data.map((x,i)=>i===index?{day:x.day,content:event.new.content}:x);
 try{engine.validateRows(course,next)}catch{return}
 l.data=next;refresh();
 if(Number(select.value)!==event.new.day)return;
 updateNotice.replaceChildren();e('p',course.language==='es'?'Материал урока обновлён. Сохраните текущий ответ перед обновлением.':'La lección se actualizó. Guarda tu respuesta antes de actualizar.',updateNotice);
 b(updateNotice,course.language==='es'?'Обновить урок':'Actualizar lección',()=>{if(!valid())return;updateNotice.replaceChildren();draw(Number(select.value),readLocal(resumeKey)?.block,true)});
 }).on('postgres_changes',{event:'*',schema:'public',table:'mova_language_answers',filter:'user_id=eq.'+(student||uid)},event=>{
  if(!valid()||(!personal&&!review))return;
  if(applyAnswerUpdate(answers,event.new,{
   userId:student||uid,courseId:course.id,
   accept:(day,task)=>task<l.data[day-1]?.content.exercises.length
  }))refresh();
 }).on('postgres_changes',{event:'*',schema:'public',table:'mova_language_artifacts',filter:'user_id=eq.'+(student||uid)},event=>{
 const row=event.new;if(!valid()||!row||row.user_id!==(student||uid)||row.course_id!==course.id)return;
 if(row.kind==='game'&&row.payload&&(personal||review)){
  const key=row.day+':game:'+row.item;
  if(gameScores.get(key)?.saved_at>row.payload.saved_at)return;
  gameScores.set(key,row.payload);
  updateResults();
  return;
 }
 if(row.kind==='resume'&&row.item==='location'){
  if(!personal&&!review)return;
  const p=context.progressService.resolve(student||uid,course.id,[row],{includeLocal:false,accept:canResume});
  const previous=review?latestRemote:context.progressService.read(uid,course.id);
  if(!p||previous&&Date.parse(previous.saved_at)>=Date.parse(p.saved_at))return;
  if(review)latestRemote=p;
  else context.progressService.cache(uid,course.id,p);
  draw(row.day,p.block,true).catch(syncError);
  return;
 }
 if(row.kind!=='draft'||!row.payload||typeof row.payload.saved_at!=='string')return;
 const key=row.day+':'+row.item,previous=remoteDrafts.get(key);if(previous?.saved_at&&previous.saved_at>=row.payload.saved_at)return;
 remoteDrafts.set(key,row.payload);
 if(Number(select.value)!==row.day)return;
 if(/^card-\d+$/.test(row.item)&&Number.isInteger(row.payload.index)){const blockKey='exercises:'+row.item.slice(5);const local=readLocal(resumeKey);if(personal&&local?.day===row.day&&local?.block===blockKey)draw(row.day,blockKey,true);return;}
 if(typeof row.payload.value!=='string')return;
 const block=body.querySelector('[data-mova-draft-task="'+String(Number(row.item))+'"]');
 const input=block?.querySelector('textarea,input[type=text],input:not([type])');
 if(input&&document.activeElement!==input)input.value=row.payload.value;
 }).subscribe();
 async function draw(day,resumeBlock=null,remote=false){if(!valid()||!engine.canOpen(day,l.data,answers,owner))return;playback.stop();updateResults=()=>{};body.replaceChildren();const row=l.data.find(x=>x.day===day),lesson=row.content;select.value=day;syncProgram();if(lesson.section)e('p',lesson.section,body);const lessonHeading=e('h3',lesson.title,body);if(lesson.purpose||(Array.isArray(lesson.goals)&&lesson.goals.length)){const intro=core.section(body,course.language==='es'?'Цель урока':'Objetivo de la lección');renderLessonTheory(intro,{language:course.language,purpose:lesson.purpose,goals:lesson.goals});}const orderedNodes=new Map();const teen=course.title==='Español Teens';const teenScene=(raw)=>{const t=String(raw||'').toLowerCase();let kind='team';if(/metro|estaci|tren|and[eé]n|billete|salida/.test(t))kind='metro';else if(/derecha|izquierda|recto|gira|direcci/.test(t))kind='route';else if(/pizza|queso|tomate|champi/.test(t))kind='pizza';else if(/llave|puerta|caja|c[oó]digo|escape/.test(t))kind='escape';const art={metro:'<rect x="65" y="50" width="510" height="52" rx="18" fill="#176da0"/><text x="320" y="85" text-anchor="middle" font-size="27" font-weight="800" fill="white">METRO · MADRID</text><rect x="150" y="125" width="340" height="112" rx="35" fill="#20a9b5"/><rect x="185" y="145" width="110" height="48" rx="12" fill="#dff8ff"/><rect x="345" y="145" width="110" height="48" rx="12" fill="#dff8ff"/><circle cx="225" cy="218" r="13" fill="#123c58"/><circle cx="415" cy="218" r="13" fill="#123c58"/><path d="M90 250H550" stroke="#31566c" stroke-width="10" stroke-linecap="round"/>',route:'<path d="M110 210H300Q360 210 360 150V105" fill="none" stroke="#1ca5b3" stroke-width="24" stroke-linecap="round"/><path d="M300 65L360 105L420 65" fill="none" stroke="#1ca5b3" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="110" cy="210" r="25" fill="#ffbd59"/><text x="320" y="270" text-anchor="middle" font-size="25" font-weight="800" fill="#17466b">→ SIGUE LA RUTA</text>',pizza:'<circle cx="320" cy="160" r="112" fill="#d98a38"/><circle cx="320" cy="160" r="94" fill="#f6d36c"/><path d="M320 160L400 80A112 112 0 0 1 430 205Z" fill="#e85f4d"/><circle cx="270" cy="120" r="13" fill="#d94f40"/><circle cx="350" cy="205" r="13" fill="#d94f40"/><circle cx="365" cy="130" r="12" fill="#fff0d0"/>',escape:'<rect x="215" y="48" width="190" height="220" rx="18" fill="#8d5caa"/><rect x="240" y="72" width="140" height="170" rx="12" fill="#f1d9a9"/><circle cx="355" cy="160" r="9" fill="#b77831"/><path d="M105 185L170 120L235 185L170 250Z" fill="#ffc65c" stroke="#9b681e" stroke-width="8"/><circle cx="170" cy="185" r="18" fill="#fff2c7"/>',team:'<circle cx="230" cy="125" r="52" fill="#f2bd91"/><circle cx="410" cy="125" r="52" fill="#d99a72"/><path d="M140 265Q150 175 230 175Q310 175 320 265" fill="#338eb4"/><path d="M320 265Q330 175 410 175Q490 175 500 265" fill="#21a99d"/>'};const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#e7faff"/><stop offset="1" stop-color="#c8e9f4"/></linearGradient></defs><rect width="640" height="300" rx="30" fill="url(#bg)"/>'+art[kind]+'</svg>';return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg)};if(lesson.mission){const mission=core.section(body,lesson.mission.title||'Tu misión');mission.style.cssText='border:1px solid #b8dfe3;border-radius:18px;padding:16px;margin:12px 0;background:linear-gradient(135deg,#f1fbfc,#e4f5f5)';if(teen){const img=e('img','',mission);img.src=lesson.mission.image||teenScene(lesson.title+' '+(lesson.mission.story||''));img.alt=lesson.mission.alt||lesson.title;img.loading='eager';img.style.cssText='display:block;width:100%;max-height:250px;object-fit:contain;border-radius:16px;background:#eaf8fa;margin:8px auto 12px'}const missionText=teen?e('details','',mission):mission;if(teen)e('summary','Ver instrucciones de la misión',missionText);if(lesson.mission.story)e('p',lesson.mission.story,missionText);if(lesson.mission.goal)e('p','🎯 '+lesson.mission.goal,missionText);orderedNodes.set('mission:0',mission)}if(lesson.grammar){const teen=course.title==='Español Teens';const box=core.section(body,teen?'Regla opcional · Ver solo si la necesitas':'Gramática · Regla y ejemplo');box.style.cssText='border:1px solid #b8dfe3;border-radius:16px;padding:14px;margin-block:12px';let theoryHost=box;if(teen){theoryHost=e('details','',box);const summary=e('summary','Quiero ver la regla',theoryHost);summary.style.cssText='font-weight:700;cursor:pointer;padding:8px'}renderLessonTheory(theoryHost,{language:course.language,summary:lesson.grammar,details:lesson.grammar_details});orderedNodes.set('grammar:0',box)}for(const [index,m] of (lesson.media||[]).entries()){const block=core.section(body,m.caption||m.kind);orderedNodes.set('media:'+index,block);if(m.kind==='pdf'){const link=e('a','Abrir PDF',block);attachMedia(link,m.url,'href');link.target='_blank';link.rel='noopener noreferrer'}else{const node=e(m.kind==='image'?'img':m.kind,'',block);attachMedia(node,m.url);node.style.maxWidth='100%';if(m.kind==='image'){node.alt=m.caption||'Imagen';node.loading='lazy'}else{node.controls=true;node.preload='none'}}}const vocabBlock=lesson.vocabulary?.length?core.section(body,'Diccionario'):null;if(vocabBlock)orderedNodes.set('vocabulary:0',vocabBlock);for(const v of lesson.vocabulary||[]){const p=e('p',v[0]+' — '+v[1],vocabBlock);b(p,'🔊',()=>speak(v[0]))}for(const [index,dialog] of (lesson.dialogues||[]).entries()){const p=core.section(body,teen?'Mira y escucha':'Diálogo');orderedNodes.set('dialogues:'+index,p);for(const v of dialog){if(teen){const card=e('article','',p);card.style.cssText='display:grid;grid-template-columns:minmax(110px,180px) minmax(0,1fr);gap:12px;align-items:center;padding:12px;margin:10px 0;border:1px solid #c5e7eb;border-radius:18px;background:#f5fcfd';const img=e('img','',card);img.src=teenScene(v[0]+' '+lesson.title);img.alt='Ilustración: '+lesson.title;img.loading='lazy';img.style.cssText='width:100%;max-height:115px;object-fit:contain;border-radius:12px';const content=e('div','',card);b(content,'🔊 Escuchar',()=>speak(v[0]));const details=e('details','',content);e('summary','Ver frase',details);e('p',v[0],details);if(v[1])e('small',v[1],details)}else{const line=e('p',v[0]+' — '+v[1],p);b(line,'🔊',()=>speak(v[0]))}}}
 const replacement=renderListening({lesson,language:course.language,body,orderedNodes,review,playback,core});
 if(resumeBlock==='audio:0'&&replacement)resumeBlock=replacement;

 lesson.exercises.forEach((x,i)=>{
 const options=x.kind==='choice'?practiceOptions(x,lesson,core.shuffleItems):[];
 const written=x.kind==='choice'&&options.length<2;
 const displayNumber=lesson.layout?lesson.layout.filter(k=>k.startsWith('exercises:')).indexOf('exercises:'+i)+1:i+1;const prompt=written?x.prompt.replace(/^Выбери(?=\s)/i,'Напиши').replace(/^Elige(?=\s)/i,'Escribe'):x.prompt;
 const displayPrompt=prompt.replace(/^Выбери подходящее слово:\s*Запиши перевод на русский(?: язык)?\s*:?/i,'Выбери правильный перевод:');const longPrompt=displayPrompt.length>110;const block=core.section(body,displayNumber+' · '+(longPrompt?(course.language==='es'?'Comprensión y práctica':'Понимание и практика'):displayPrompt)),key=universalTaskIdentity(day,i);if(longPrompt){const split=prompt.lastIndexOf('. ¿');const reading=e('p',split>=0?prompt.slice(0,split+1):prompt,block);reading.style.cssText='font:inherit;font-size:17px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;max-width:75ch';if(split>=0){const question=e('p',prompt.slice(split+2),block);question.style.cssText='font-size:17px;font-weight:700;line-height:1.5'}}orderedNodes.set('exercises:'+i,block);block.dataset.movaDraftTask=String(i);if(personal){const mark=()=>{
  // A nested control may already have navigated to a different block.
  if(!block.isConnected||block.hidden)return;
  const last=context.progressService.read(uid,course.id);
  if(last?.day!==day||last.block!=='exercises:'+i)rememberPosition(day,'exercises:'+i);
 };block.addEventListener('focusin',mark);block.addEventListener('click',mark);const draftKey=resumeKey+':draft:'+day+':'+i;block.addEventListener('input',event=>{if(valid()&&event.target.matches('textarea,input[type=text],input:not([type])')){const payload={value:event.target.value,saved_at:new Date().toISOString()};writeLocal(draftKey,payload);remoteDrafts.set(day+':'+i,payload);persist(day,'draft',String(i),payload)}});queueMicrotask(()=>{if(!valid()||!block.isConnected)return;const input=block.querySelector('textarea,input[type=text],input:not([type])');const local=readLocal(draftKey),remote=remoteDrafts.get(day+':'+i);const draft=remote&&(!local?.saved_at||remote.saved_at>local.saved_at)?remote:local;const value=typeof draft==='string'?draft:draft?.value;if(input&&typeof value==='string')input.value=value;});}else if(review){queueMicrotask(()=>{const input=block.querySelector('textarea,input[type=text],input:not([type])');const draft=remoteDrafts.get(day+':'+i);if(input&&typeof draft?.value==='string')input.value=draft.value;});}const feedback=e('p','',block);if(x.stimulus){const s=x.stimulus;if(s.kind==='tts')b(block,'🔊 Escuchar dictado',()=>speak(s.value));else if(s.kind==='text'){const reading=e('p',s.value,block);reading.style.whiteSpace='pre-wrap'}else{const media=e(s.kind==='image'?'img':'audio','',block);attachMedia(media,s.value);media.style.maxWidth='100%';if(s.kind==='image')media.alt='Material del ejercicio';else{media.controls=true;media.preload='none'}}}
 const previous=answers.get(key);
 const ru=course.language==='es';
 if(previous)feedback.textContent=previous.correct&&previous.answer==='completed'
  ?(ru?'✓ Выполнено':'✓ Completado'):(previous.correct?'✓ ':'✗ ')+previous.answer;
 const submit=core.createAnswerSubmission({readOnly:review,isCurrent:()=>valid()&&block.isConnected,write:async a=>{
  if(!block.hidden)playback.stop();
  if(answers.get(key)?.correct&&(!a.correct||a.value==='completed'))return;
  const record=core.createAnswerRecord({userId:uid,courseId:course.id,day,task:i,value:a.value,correct:a.correct});if(!owner){const q=await store.save('answers',record);if(q.error)throw q.error}if(valid()){answers.set(key,record);refresh()}}});if(teen&&x.kind==='choice'&&!written&&!review){const scene=e('div','',block);scene.style.cssText='position:relative;border-radius:22px;overflow:hidden;background:#e5f5fa;padding:12px;display:grid;gap:12px';const picture=e('img','',scene);picture.src=teenScene(lesson.title);picture.alt=lesson.title;picture.style.cssText='width:100%;height:clamp(140px,32vw,260px);object-fit:contain';const voice=x.stimulus?.kind==='tts'?x.stimulus.value:x.prompt;const play=b(scene,'🔊 Слушать',()=>speak(voice));play.style.cssText='justify-self:center;min-height:52px';const grid=e('div','',scene);grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px';const iconFor=v=>{const t=String(v).toLowerCase();if(/билет/.test(t))return '🎫';if(/телефон/.test(t))return '📱';if(/вод[ау]/.test(t))return '💧';if(/сок/.test(t))return '🧃';if(/молок/.test(t))return '🥛';if(/счёт/.test(t))return '🧾';if(/меню/.test(t))return '📋';if(/салфет/.test(t))return '▧';if(/стол/.test(t))return '🪑';if(/короб/.test(t))return '📦';if(/двер/.test(t))return '🚪';if(/станци|sol|atocha|retiro|gran vía/.test(t))return '🚉';if(/минут|сейчас/.test(t))return '🕒';return ''};let busy=false;const tileValues=core.shuffleItems(options);scene.tabIndex=0;scene.setAttribute('aria-label','Игровая сцена');const hint=e('p','Выбери ответ',scene);hint.style.cssText='font-size:13px;text-align:center;margin:0';scene.addEventListener('keydown',ev=>{if(ev.altKey||ev.ctrlKey||ev.metaKey)return;const n=Number(ev.key);if(n>=1&&n<=tileValues.length){ev.preventDefault();grid.querySelectorAll('button')[n-1]?.click()}else if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();const tiles=[...grid.querySelectorAll('button')];const i=tiles.indexOf(document.activeElement);tiles[(i+(ev.key==='ArrowRight'?1:tiles.length-1)+tiles.length)%tiles.length]?.focus()}});for(const option of tileValues){const tile=b(grid,'',async()=>{if(busy||!valid())return;busy=true;const a=await submit(option,x.answer);busy=false;if(!valid())return;feedback.textContent=a.status==='saved'?(a.correct?'⭐ Отлично!':'Попробуй ещё раз'):'Не удалось сохранить';tile.style.outline=a.correct?'3px solid #20a99d':'2px solid #e6a14c';if(a.status==='saved'&&a.correct)grid.querySelectorAll('button').forEach(n=>n.disabled=true)});tile.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:92px;white-space:normal;overflow-wrap:anywhere';e('small',String(tileValues.indexOf(option)+1),tile).style.opacity='.65';const symbol=iconFor(option);if(symbol)e('span',symbol,tile).style.fontSize='34px';e('span',option,tile).style.fontSize=symbol?'13px':'22px';}return;}
 if(x.kind==='maze'){if(review){if(!previous)e('p','Sin completar',block);return}const g=x.grid,w=g[0].length,start=g.flat().indexOf('start');let pos=start,busy=false;const board=e('div','',block);board.style.cssText='display:grid;gap:3px;grid-template-columns:repeat('+w+',minmax(0,1fr));max-width:480px';const status=e('p','',block);status.setAttribute('role','status');function drawMaze(){board.replaceChildren();g.flat().forEach((cell,i)=>{const adjacent=Math.abs(Math.floor(i/w)-Math.floor(pos/w))+Math.abs(i%w-pos%w)===1;const btn=b(board,i===pos?'●':cell==='finish'?'★':cell==='wall'?'■':'·',()=>move(i));btn.disabled=busy||!adjacent||cell==='wall';btn.setAttribute('aria-label','Fila '+(Math.floor(i/w)+1)+', columna '+(i%w+1)+' · '+cell);btn.style.cssText='min-width:0;aspect-ratio:1;padding:0;'+(cell==='wall'?'background:#52636a;':i===pos?'background:#58bfc1;':'')})}async function move(i){if(busy||!valid()||!board.isConnected)return;if(Math.abs(Math.floor(i/w)-Math.floor(pos/w))+Math.abs(i%w-pos%w)!==1||g.flat()[i]==='wall')return;pos=i;if(g.flat()[i]==='finish'){busy=true;drawMaze();const a=await submit('completed',x.answer);if(!valid())return;status.textContent=a.status==='saved'?'✓ Laberinto completado':'No se pudo guardar. Reinicia para intentar de nuevo.';return}drawMaze()}b(block,'Reiniciar',()=>{if(busy&&!status.textContent)return;busy=false;pos=start;status.textContent='';drawMaze()});drawMaze();return}if(x.kind==='free-writing'){const input=e('textarea','',block);input.value=previous?.answer==='completed'?'':previous?.answer||'';input.disabled=review;input.style.width='100%';const save=b(block,'Guardar para revisión',async()=>{if(!input.value.trim()||!valid())return;const payload={value:input.value,saved_at:new Date().toISOString()};if(!owner){const q=await store.save('artifacts',{user_id:uid,course_id:course.id,day,kind:'draft',item:String(i),payload,updated_at:payload.saved_at});if(q.error){feedback.textContent='No se pudo guardar.';return}}const a=await submit('completed',x.answer);if(valid())feedback.textContent=a.status==='saved'?'Guardado · pendiente de revisión':'No se pudo guardar.'});save.disabled=review;return}
 if(x.kind==='dialogue-mission'){
  if(review){if(!previous)e('p','Sin completar',block);return}
  const stage=e('div','',block);
  let step=0;
  function drawStep(){
   if(!valid()||!stage.isConnected)return;
   stage.replaceChildren();
   const s=x.steps[step],last=step===x.steps.length-1,choices=[...new Set(s.options)];
   e('p',(step+1)+' / '+x.steps.length,stage);
   e('p',s.prompt,stage);
   b(stage,'🔊',()=>speak(s.prompt));
   window.MovaSpecialExercises.missionChoices(stage,{
    options:choices,correct:choices.indexOf(s.answer),shuffle:core.shuffleItems,feedback,
    language:ru?'ru':'es',isCurrent:valid,onAttempt:playback.stop,
    onSave:async()=>!last||(await submit('completed',x.answer)).status==='saved',
    onAdvance:()=>{
     if(!last){step++;drawStep();return}
     feedback.textContent=ru?'✓ Миссия пройдена':'✓ Misión completada';
     stage.replaceChildren();
     b(stage,ru?'Повторить':'Volver a jugar',()=>{step=0;feedback.textContent='';drawStep()});
    }
   });
  }
  drawStep();
  return;
 }
 if(x.kind==='recording'){if(review){if(!previous)e('p','Sin completar',block);return}window.MovaSpecialExercises.recording(block,{prompts:x.prompts,download:true,play:(p,t)=>b(p,'🔊',()=>speak(t)),onComplete:async()=>{if(!valid()||!block.isConnected)return;const a=await submit('completed',x.answer);if(valid()&&block.isConnected)feedback.textContent=a.status==='saved'?'✓ Grabación completada':'No se pudo guardar. Vuelve a grabar.'}});return}if(x.kind==='speech'){const expected=[x.answer,...(x.acceptedAnswers||[])];const check=async v=>{const a=await submit(v,expected);if(valid()&&block.isConnected)feedback.textContent=a.status==='saved'?(a.correct?'✓ Correcto':'Intenta otra vez'):'No se pudo guardar.'};renderSpeech(block,{isCurrent:valid,locale:engine.locale(course.language),readOnly:review,onAnswer:check});if(!review){const field=e('textarea','',block);field.placeholder=course.language==='es'?'Escribe tu respuesta si prefieres no hablar':'Напиши ответ';field.style.cssText='width:100%;box-sizing:border-box;min-height:70px';b(block,'Comprobar respuesta escrita',()=>{if(field.value.trim())check(field.value.trim())});}return}
 if(['matching','flashcards'].includes(x.kind)){
 const active=()=>valid()&&block.isConnected;
 if(x.kind!=='flashcards'&&review){if(!previous)e('p','Sin completar',block);return}
 const stage=e('div','',block);
 let finished=false,restart;
 async function complete(){
  if(!active()||finished||review)return;
  finished=true;
  stage.replaceChildren();
  const result=await submit('completed',x.answer);
  if(!active())return;
  if(result.status!=='saved'){
   finished=false;
   feedback.textContent=(ru?'Не удалось сохранить.':'No se pudo guardar.')+' '+(result.error?.message||result.status||'');
   b(stage,ru?'Повторить сохранение':'Reintentar guardar',complete);
   return;
  }
  feedback.textContent=ru?'✓ Верно':'✓ Correcto';
  const replayLabel=ru?'Повторить':'Volver a jugar';
  for(const stale of block.querySelectorAll('button'))if(stale.textContent.trim()===replayLabel)stale.remove();
  const replay=b(stage,replayLabel,()=>{
   if(!active()||!finished)return;
   finished=false;
   feedback.textContent='';
   restart();
  });
  replay.disabled=false;
 }
 if(x.kind==='flashcards'){const cardKey=resumeKey+':card:'+day+':'+i;const remoteCard=remoteDrafts.get(day+':card-'+i),localCard=readLocal(cardKey);const savedCard=remoteCard&&(!localCard?.saved_at||remoteCard.saved_at>localCard.saved_at)?remoteCard:localCard;let index=Math.max(0,Math.min(x.pairs.length-1,Number(savedCard?.index)||0));function saveCard(){if(!personal)return;const payload={index,saved_at:new Date().toISOString()};writeLocal(cardKey,payload);remoteDrafts.set(day+':card-'+i,payload);persist(day,'draft','card-'+i,payload);}let hideTarget=false,hideTranslation=false;
 function card(){stage.replaceChildren();const pair=x.pairs[index];e('p',(ru?'Карточка ':'Tarjeta ')+(index+1)+' / '+x.pairs.length,stage);b(stage,ru?'Скрыть / показать испанский':'Mostrar / ocultar idioma de estudio',()=>{hideTarget=!hideTarget;card()});b(stage,ru?'Скрыть / показать русский':'Mostrar / ocultar traducción',()=>{hideTranslation=!hideTranslation;card()});const face=e('article','',stage);face.className='word-card';face.style.cssText='width:100%;box-sizing:border-box;padding:24px;text-align:center;border:1px solid #9acbd1;border-radius:16px;overflow-wrap:anywhere';if(!hideTarget)e('h2',pair[0],face);if(!hideTranslation)e('p',pair[1],face);b(face,ru?'🔊 Прослушать':'🔊 Escuchar',()=>speak(pair[0]));if(personal&&!review){const save=b(face,ru?'＋ В мой словарь':'＋ Mi diccionario',async()=>{try{const payload={es:ru?pair[0]:pair[1],ru:ru?pair[1]:pair[0],saved_at:new Date().toISOString()};if(!owner){const q=await store.save('artifacts',{user_id:uid,course_id:course.id,day,kind:'dictionary',item:i+'-'+index,payload,updated_at:payload.saved_at});if(q.error)throw q.error;}else{save.textContent=ru?'Недоступно в режиме владельца':'No disponible en modo propietario';return;}save.textContent=ru?'✓ В словаре':'✓ Guardado';}catch{save.textContent=ru?'Ошибка сохранения':'Error al guardar';}})}b(stage,ru?'← Назад':'← Atrás',()=>{playback.stop();index=(index+x.pairs.length-1)%x.pairs.length;saveCard();card()});b(stage,ru?'Далее →':'Siguiente →',()=>{
   if(index+1===x.pairs.length&&!review){complete();return}
   playback.stop();
   index=(index+1)%x.pairs.length;
   saveCard();
   card();
  });if(lesson.dialogues?.length)b(stage,ru?'Перейти к диалогам →':'Ir a diálogos →',()=>{const key=visibleKeys.find(k=>groupFor(k)==='dialogues');if(!key)return;saveCard();activateGroup('dialogues',key);core.scrollToExercise(orderedNodes.get(key));});}
  restart=()=>{index=0;hideTarget=false;hideTranslation=false;saveCard();card()};
  card();
  return;
 }
 restart=()=>{
  stage.replaceChildren();
  const grid=e('div','',stage);
  grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:12px';
  window.MovaSpecialExercises.matching(grid,{
   pairs:x.pairs,isCurrent:()=>active()&&grid.isConnected,
   onAttempt:ok=>{if(!ok)feedback.textContent=ru?'Попробуй ещё раз':'Intenta otra vez'},
   onMatch:ids=>{feedback.textContent=ids.length+' / '+x.pairs.length},
   onFinish:complete
  });
 };
 restart();
 return;
 }if(x.kind==='memory'){if(review)return;const game=e('div','',block);const play=()=>{game.replaceChildren();window.MovaSpecialExercises.memory(game,{cards:core.shuffleItems(x.pairs.slice(0,6).flatMap((pair,id)=>pair.map(text=>({id,text})))),total:Math.min(6,x.pairs.length),isCurrent:()=>valid()&&game.isConnected,onFinish:async()=>{const a=await submit('completed',x.answer);if(valid()&&game.isConnected)feedback.textContent=a.status==='saved'?'✓ Correcto':'No se pudo guardar.'}})};b(block,course.language==='es'?'Повторить игру':'Volver a jugar',play);play();return}if(x.kind==='order'&&x.stimulus?.kind==='text'&&x.stimulus.value.includes('___')){const parts=x.stimulus.value.split('___');const reading=Array.from(block.querySelectorAll('p')).find(n=>n.textContent===x.stimulus.value);if(reading)reading.remove();const passage=e('div','',block);passage.style.cssText='line-height:2.5;font-size:17px';const bank=e('div','',block);bank.style.cssText='display:flex;flex-wrap:wrap;gap:8px';let selected=null;const slots=Array(parts.length-1).fill('');const tokens=core.shuffleItems(x.words.map((word,id)=>({word,id})));const used=Array(slots.length).fill(null);const controls=[];function draw(){passage.replaceChildren();parts.forEach((part,j)=>{passage.append(document.createTextNode(part));if(j>=slots.length)return;const slot=b(passage,slots[j]||'______',()=>{if(review)return;if(selected!==null){put(j,selected)}else{slots[j]='';used[j]=null;draw()}});slot.style.cssText='display:inline-block;min-width:80px;margin:3px;border:1px dashed #168f91';slot.ondragover=ev=>ev.preventDefault();slot.ondrop=ev=>{ev.preventDefault();if(!review)put(j,Number(ev.dataTransfer.getData('text/plain')))};});controls.forEach((n,k)=>{n.disabled=review||used.includes(tokens[k].id);n.style.outline=selected===tokens[k].id?'2px solid #168f91':''});}function put(j,id){const token=tokens.find(t=>t.id===id);if(!token||used.includes(id))return;slots[j]=token.word;used[j]=id;selected=null;draw()}tokens.forEach(t=>{const n=b(bank,t.word,()=>{selected=t.id;draw()});n.draggable=!review;n.ondragstart=ev=>ev.dataTransfer.setData('text/plain',String(t.id));controls.push(n)});if(!review)b(block,'Проверить',async()=>{if(slots.some(v=>!v)){feedback.textContent='Заполни все пропуски';return}const a=await submit(slots.join(' '),x.answer);feedback.textContent=a.correct?'✓ Верно':'Попробуй ещё раз'});draw();return;}
 if(written)e('p',ru?'Напиши ответ.':'Escribe tu respuesta.',block);
 core.renderPracticeInput({parent:block,kind:x.kind==='dictation'||written?'write':x.kind,options,
  labels:written&&ru?{placeholder:'Твой ответ',check:'Проверить'}:{},
  words:x.words||[],previous,readOnly:review,shuffle:core.shuffleItems,onAnswer:async v=>{const expected=(x.kind==='write'||written)?[x.answer,...(Array.isArray(x.acceptedAnswers)?x.acceptedAnswers.filter(t=>typeof t==='string'&&t.trim()):[])]:x.answer;const a=await submit(v,expected);if(!valid())return;if(a.status==='saved'){const ru=course.language==='es';const candidates=[...(lesson.vocabulary||[]),...(lesson.dialogues||[]).flat()].filter(p=>Array.isArray(p)&&p.includes(x.answer));const promptNorm=String(x.prompt).toLowerCase();const pair=candidates.find(p=>p.some(t=>t!==x.answer&&promptNorm.includes(String(t).toLowerCase())))||(candidates.length===1?candidates[0]:null);const mode=x.kind==='dictation'?2:x.kind==='order'?8:x.kind==='choice'?9:1;const failures=Number(feedback.dataset.failures||0)+(a.correct?0:1);feedback.dataset.failures=String(a.correct?0:failures);let reason=x.explanation;if(!reason&&ru){const thematic=x.prompt.includes('___')?{prompt:x.prompt}:null;reason=createSpanishAnswerExplanation({expected:x.answer,thematic,lesson,mode:mode===9?1:mode,words:x.words||[],phrase:x.answer,pool:lesson.vocabulary||[],norm:t=>String(t).trim().toLowerCase(),w:pair||[x.answer,''],override:null}).explain();if(!pair&&!thematic&&mode!==8)reason='Правильный вариант для этого задания: '+x.answer;}if(!reason)reason=pair?pair.join(' — '):('Respuesta esperada: '+x.answer);feedback.style.whiteSpace='pre-line';feedback.setAttribute('aria-live','polite');feedback.style.color=a.correct?'#16765a':'#a34d35';feedback.textContent=!a.correct&&failures<3?(ru?'Попробуй ещё раз. '+practiceHint({mode,failures,expected:x.answer}):'Intenta otra vez. Revisa el significado y la forma.'):(a.correct?(ru?'✓ Верно. ':'✓ Correcto. '):(ru?'Правильный ответ: ':'Respuesta correcta: '))+x.answer+'\n'+reason;}else if(a.status==='error')feedback.textContent='No se pudo guardar. Intenta de nuevo.'}})});
 const mission=core.section(body,'NIKA · Práctica oral');orderedNodes.set('nika:0',mission);
 const target=course.language==='es'?'español':course.language==='ru'?'ruso':course.language,explanation=course.language==='es'?'ruso':'español';window.MovaSpecialExercises.conversation(mission,{root:panel,statusText:'Lista para conversar',readOnly:review,isCurrent:valid,language:course.language==='es'?'ru':'es',instructions:lesson.nika?.instructions||('Enseña '+target+' con explicaciones en '+explanation+'. Nivel '+course.level+'. Tema: '+lesson.title+'. Una pregunta por turno; espera y corrige con paciencia.'),firstPrompt:lesson.nika?.firstPrompt||('Presenta la actividad '+lesson.title+' y formula una pregunta breve en '+target+'.')});
 if(lesson.layout){for(const key of lesson.layout){const node=orderedNodes.get(key);if(node)body.append(node)}if(!lesson.layout.includes('nika:0'))mission.hidden=true;}
 if((lesson.vocabulary||[]).some(p=>p[0].split(/\s+/).some(w=>{const n=normalizeWordSearchText(w,course.language);return n.length>=3&&n.length<=9}))){
 const soup=core.section(body,course.language==='es'?'Sopa de letras · Суп из букв':'Sopa de letras');orderedNodes.set('soup:0',soup);const gameBody=e('div','',soup);const result=e('p','',soup);
 const saved=remoteDrafts.get(day+':soup');if(saved?.value)result.textContent=saved.value;
 const soupGame=()=>{gameBody.replaceChildren();startWordSearch({language:course.language,gameStart:()=>{},shuffle:core.shuffleItems,lesson:{v:lesson.vocabulary},e,gameBody,gameGrid:(parent,n)=>{const grid=e('div','',parent);grid.style.cssText='display:grid;grid-template-columns:repeat('+n+',minmax(0,1fr));max-width:480px;width:100%;margin:12px auto';return grid},button:b,soupGame,recordGame:async(kind,found,total)=>{if(!valid())return;const value='✓ '+found+' / '+total;result.textContent=value;recordGame(day,kind,found,total);if(personal)await persist(day,'draft','soup',{value,saved_at:new Date().toISOString()});}})};soupGame();}
 const nav=e('nav','',body);nav.setAttribute('aria-label','Разделы урока');nav.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 20px;align-items:center';body.insertBefore(nav,body.querySelector('h3')?.nextSibling||body.firstChild);
 const russian=course.language==='es';
 const labels=russian?{soup:'Суп из букв',flashcards:'Карточки',memory:'Мемори',vocabulary:'Слова',matching:'Найди пары',dialogues:'Диалоги',grammar:'Грамматика',exercises:'Практика',games:'Игры',homework:'Домашнее задание',results:'Результаты',nika:'Разговорная миссия',media:'Материалы',audio:'Аудирование'}:{soup:'Sopa de letras',flashcards:'Tarjetas',memory:'Memoria',vocabulary:'Vocabulario',matching:'Relacionar',dialogues:'Diálogos',grammar:'Gramática',exercises:'Práctica',games:'Juegos',homework:'Tarea',results:'Resultados',nika:'Misión conversacional',media:'Materiales',audio:'Comprensión auditiva'};
 if(teen){for(const [key,node] of orderedNodes){if(!key.startsWith('exercises:')){node.hidden=true;node.style.display='none';}}} const groupFor=key=>{const [type,index]=key.split(':');const kind=type==='exercises'?lesson.exercises[Number(index)]?.kind:type;return (type.startsWith('game-')||['memory','matching','soup','maze'].includes(kind))?'games':kind==='flashcards'?'flashcards':['audio','listening','dictation'].includes(kind)?'audio':type;};
 labels.games=russian?'Игры':'Juegos';labels.vocabulary=russian?'Словарь':'Diccionario';
 const order=['grammar','flashcards','dialogues','games','exercises','audio','results','nika','homework','media','vocabulary'];
 if(!teen&&!review&&lesson.vocabulary?.length>=2){for(const [id,label,starter] of [['translation','Перевод',startSpanishTranslationGame],['letters','Собери слово',startSpanishLettersGame],['listen','Аудиоигра',startSpanishListenGame],...(!lesson.exercises.some(x=>x.kind==='memory')?[['memory','Memory',startSpanishMemoryGame]]:[])]){if(id==='listen'||id==='translation'){
  const side=id==='listen'?1:0;
  if(new Set(lesson.vocabulary.map(pair=>core.norm(pair[side]))).size<2)continue;
 }
const key='game-'+id+':0',block=core.section(body,course.language==='es'?label:({translation:'Traducción',letters:'Forma la palabra',listen:'Juego de audio',memory:'Memoria'})[id]),gameBody=e('div','',block);orderedNodes.set(key,block);let epoch=0;const launch=()=>starter({uiLanguage:russian?'ru':'es',gameStart:()=>{gameBody.replaceChildren();return ++epoch},shuffle:core.shuffleItems,lesson:{v:lesson.vocabulary},gameBody,e,button:b,recordGame:(name,score,total)=>{if(gameBody.isConnected&&valid())recordGame(day,name,score,total)},matchGame:launch,memoryGame:launch,lettersGame:launch,listenGame:launch,audio:speak,stopAudio:playback.stop,norm:t=>String(t).trim().toLowerCase(),memory:(...args)=>window.MovaSpecialExercises.memory(...args),getGameEpoch:()=>epoch});b(block,russian?'Начать игру':'Empezar juego',launch);}}
 if(!teen&&!review&&lesson.dialogues?.some(lines=>lines.length>=2)){
  const key='game-world:0',block=core.section(body,'MOVA World'),stage=e('div','',block);
  orderedNodes.set(key,block);
  const checkpoint='world-checkpoint',draftKey=day+':'+checkpoint;
  const current=()=>valid()&&block.isConnected;
  b(stage,russian?'Начать или продолжить':'Empezar o continuar',()=>{
   if(!current()||block.hidden)return;
   renderDialogueWorld(stage,{
    title:lesson.title,language:russian?'ru':'es',dialogues:lesson.dialogues,audio:speak,stopAudio:playback.stop,
    checkpoint:remoteDrafts.get(draftKey),recorded:gameScores.has(day+':game:world'),isCurrent:current,
    async save(position){
     const payload={...position,saved_at:new Date().toISOString()};
     if(personal&&!await persist(day,'draft',checkpoint,payload))return false;
     if(!current())return false;
     if(!(remoteDrafts.get(draftKey)?.saved_at>payload.saved_at))remoteDrafts.set(draftKey,payload);
     if(!block.hidden)rememberPosition(day,key);
     return true;
    },
    record:total=>recordGame(day,'world',total,total)
   });
  });
 }
 if(!teen){
  const results=core.section(body,labels.results);
  orderedNodes.set('results:0',results);
  const summary=e('p','',results),scores=e('div','',results);
  const games=russian
   ?{translation:'Перевод',letters:'Собери слово',listen:'Аудиоигра',memory:'Мемори',soup:'Суп из букв',world:'MOVA World'}
   :{translation:'Traducción',letters:'Forma la palabra',listen:'Juego de audio',memory:'Memoria',soup:'Sopa de letras',world:'MOVA World'};
  const resume=review?null:b(results,'',()=>{
   if(!valid()||!results.isConnected)return;
   const key='exercises:'+(dayProgress(row).firstPending??0);
   if(!visibleKeys.includes(key))return;
   activateGroup(groupFor(key),key);
   core.scrollToExercise(orderedNodes.get(key));
  });
  updateResults=()=>{
   if(!valid()||!results.isConnected)return;
   const state=core.renderLessonResult(summary,dayProgress(row));
   core.renderGameResults(scores,gameScores,day,games);
   for(const [kind,item] of gameMenuButtons){const done=item.keys.every(k=>gameScores.has(day+':game:'+kind));item.button.textContent=item.label;item.button.style.background=done?'#d5f5df':'#eaf8fa';item.button.style.color=done?'#125c32':'#164c60';item.button.style.borderColor=done?'#239b70':'#78c9cf';}
   if(resume)resume.textContent=state.finished
    ?(russian?'Практиковаться снова':'Volver a practicar')
    :(russian?'К первому незавершённому заданию':'Ir a la primera actividad pendiente');
  };
  updateResults();
 }
 const visibleKeys=[...orderedNodes.keys()].filter(k=>!orderedNodes.get(k).hidden).sort((a,b)=>teen?0:order.indexOf(groupFor(a))-order.indexOf(groupFor(b)));
 const groups=new Map();for(const key of visibleKeys){const group=groupFor(key);if(!groups.has(group))groups.set(group,orderedNodes.get(key));}
 const pager=e('div','',body);pager.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;margin:16px 0;flex-wrap:wrap';
 let currentGroup=null,currentKey=null;let onGroupActivated=()=>{};
 const previousButton=b(pager,russian?'← Назад':'← Anterior',()=>move(-1));
 const counter=e('span','',pager);counter.setAttribute('aria-live','polite');
 const nextButton=b(pager,russian?'Далее →':'Siguiente →',()=>move(1));
 function move(delta){const keys=visibleKeys.filter(k=>groupFor(k)===currentGroup);const index=core.navigationIndex(keys.indexOf(currentKey),delta,keys.length);if(index===null)return;const key=keys[index];activateGroup(currentGroup,key);core.scrollToExercise(orderedNodes.get(key));}
 const activateGroup=(group,preferred,savePosition=true)=>{
  const keys=visibleKeys.filter(k=>groupFor(k)===group);
  const next=keys.includes(preferred)?preferred:keys[0];
  if(!next||!valid()||!nav.isConnected)return;
  if(currentKey!==null&&currentKey!==next)playback.stop();
  currentGroup=group;
  currentKey=next;
  for(const key of visibleKeys){
   const node=orderedNodes.get(key);
   const active=key===currentKey;
   node.hidden=!active;
   node.style.display=active?'':'none';
  }
  const index=keys.indexOf(currentKey);
  pager.hidden=keys.length<=1;
  pager.style.display=keys.length<=1?'none':'flex';
  previousButton.disabled=index<=0;
  nextButton.disabled=index>=keys.length-1;
  counter.textContent=group==='exercises'
   ?(russian?'Раунд ':'Ronda ')+(Math.floor(index/12)+1)+' / '+Math.ceil(keys.length/12)+' · '+(index%12+1)+' / '+Math.min(12,keys.length-Math.floor(index/12)*12)
   :(russian?'Задание ':'Actividad ')+(index+1)+' / '+keys.length;
  if(currentKey)orderedNodes.get(currentKey).after(pager);
  if(savePosition)rememberPosition(day,currentKey);
  onGroupActivated(group);
 };

 const gameKeys=visibleKeys.filter(k=>groupFor(k)==='games');
 if(gameKeys.length){
  const menu=e('div','',body);
  menu.style.cssText='display:none;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0';
  const names={
   translation:russian?'Перевод':'Traducción',letters:russian?'Собери слово':'Forma la palabra',
   listen:russian?'Аудиоигра':'Juego de audio',memory:russian?'Memory':'Memoria',
   matching:russian?'Найди пары':'Parejas',soup:russian?'Суп из букв':'Sopa de letras',
   maze:'MOVA World',world:'MOVA World'
  };
  const gameKind=key=>{
   const type=key.split(':')[0];
   return type==='exercises'?lesson.exercises[Number(key.split(':')[1])]?.kind:type.replace('game-','')
  };
  const gameTypes=new Map();
  for(const key of gameKeys){
   const kind=gameKind(key);
   if(!gameTypes.has(kind))gameTypes.set(kind,[]);
   gameTypes.get(kind).push(key);
  }
  for(const [kind,keys] of gameTypes){
   const label=(names[kind]||kind);
   const button=b(menu,label,()=>{
    const key=keys.find(k=>k.startsWith('exercises:')&&!answers.get(universalTaskIdentity(day,Number(k.split(':')[1])))?.correct)||keys[0];
    activateGroup('games',key);
   });
   const plainLabel=(names[kind]||kind).trim();
   for(const duplicate of panel.querySelectorAll('button')){
    if(duplicate!==button&&duplicate.textContent.replace(/^[✓○]\s*/,'').trim()===plainLabel)duplicate.remove();
   }
   button.style.cssText='min-height:48px;white-space:normal';
   gameMenuButtons.set(kind,{button,keys,label});
  }
  const refreshMenu=()=>{
   for(const [kind,item] of gameMenuButtons){const done=item.keys.every(k=>gameScores.has(day+':game:'+kind));item.button.textContent=(names[kind]||kind);item.button.style.background=done?'#d5f5df':'#eaf8fa';item.button.style.color=done?'#125c32':'#164c60';item.button.style.borderColor=done?'#239b70':'#78c9cf';}
   menu.style.display=currentGroup==='games'?'grid':'none';
   if(currentGroup==='games'&&currentKey)orderedNodes.get(currentKey).before(menu);
  };
  const observer=new MutationObserver(refreshMenu);
  for(const key of gameKeys)observer.observe(orderedNodes.get(key),{attributes:true,attributeFilter:['hidden']});
  refreshMenu();
 }
 const initialGroup=resumeBlock&&visibleKeys.includes(resumeBlock)?groupFor(resumeBlock):groups.keys().next().value;
 activateGroup(initialGroup,resumeBlock,!remote);
 nav.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:8px;margin:12px 0 20px;align-items:stretch';
 const progressUser=student||uid;
 const progressKey='mova-section-progress:'+progressUser+':'+course.id+':'+day;
 const sectionProgress=core.createSectionProgress(()=>[...groups.keys()]);
 try{const saved=JSON.parse(localStorage.getItem(progressKey)||'{}');sectionProgress.merge(Object.keys(saved||{}).filter(k=>saved[k]===true));}catch{}
 const serverProgress=await core.readSectionViews(context.client,{userId:progressUser,courseId:course.id,day});
 const sectionCurrent=()=>valid()&&Number(select.value)===day&&nav.isConnected;
 if(!sectionCurrent())return;
 if(!serverProgress.error)sectionProgress.merge((serverProgress.data||[]).map(row=>row.section_key));
 const sectionMeter=core.createSectionMeter({heading:course.language==='ru'?'Прогресс разделов · ':'Progreso de secciones · ',suffix:course.language==='ru'?' просмотрено':' vistas'});
 nav.after(sectionMeter.root);
 const tabs=new Map();
 let navIndex=0;
 for(const [group,node] of groups){
  const label=String(++navIndex).padStart(2,'0')+' · '+(labels[group]||group);
  const btn=b(nav,label,()=>{if(!sectionCurrent())return;activateGroup(group);core.scrollToExercise(node)});
  btn.style.cssText='font-size:13px;min-height:42px;padding:8px 12px;border-radius:12px;white-space:normal;border:1px solid #c9e8ef;background:#fff';
  tabs.set(group,{btn,label});node.style.scrollMarginTop='90px';
 }
 function updateSectionProgress(){sectionMeter.update(sectionProgress);for(const [group,{btn,label}] of tabs)core.renderSectionButton(btn,{label,viewed:sectionProgress.has(group),active:group===currentGroup})}
 onGroupActivated=group=>{
  if(!sectionCurrent()||!groups.has(group))return;
  const firstView=!sectionProgress.has(group);
  if(personal){
   sectionProgress.mark(group);
   if(firstView){
    try{localStorage.setItem(progressKey,JSON.stringify(Object.fromEntries(sectionProgress.values().map(k=>[k,true]))))}catch{}
    Promise.resolve(core.saveSectionView(context.client,{userId:progressUser,courseId:course.id,day,key:group})).then(({error})=>{if(error&&sectionCurrent())status.textContent='No se pudo sincronizar el progreso. Se conservará localmente hasta reintentar.'}).catch(()=>{if(sectionCurrent())status.textContent='No se pudo sincronizar el progreso. Se conservará localmente hasta reintentar.'});
   }
  }
  updateSectionProgress();
 };
 window.MovaLessonUI?.attach(nav,day,{review,language:course.language,totalDays:course.total_days,showEditor:false});
 onGroupActivated(currentGroup);

 const continueButton=b(body,course.title==='Español Teens'?'Siguiente actividad →':'Siguiente lección →',()=>{const index=visibleKeys.indexOf(currentKey);if(index>=0&&index<visibleKeys.length-1){const key=visibleKeys[index+1],group=groupFor(key);activateGroup(group,key);core.scrollToExercise(orderedNodes.get(key));return;}if(day<course.total_days){if(engine.canOpen(day+1,l.data,answers,owner)){draw(day+1).catch(err=>{if(valid())status.textContent=err.message||'Error al cargar curso'});}else{status.textContent='Completa las actividades obligatorias de esta misión para desbloquear la siguiente.';refresh();}}else{status.textContent='¡Has llegado al final del contenido disponible!';}});
 continueButton.style.setProperty('background','#087f9c','important');continueButton.style.setProperty('color','#fff','important');continueButton.style.setProperty('opacity','1','important');continueButton.style.setProperty('border-color','#087f9c','important');continueButton.style.setProperty('box-shadow','none','important');continueButton.style.setProperty('min-height','48px','important');
 core.scrollToExercise(orderedNodes.get(currentKey)||lessonHeading);
 }
 select.onchange=()=>draw(Number(select.value)).catch(err=>{if(valid())status.textContent=err.message||'Error al cargar curso'});
 const next=refresh().next;
 await (latestRemote?draw(latestRemote.day,latestRemote.block,true):draw(next));
 }catch(err){if(valid())status.textContent=err.message||'Error al cargar curso'}
}

// Studio uses the existing validated package, submission and progress pipeline.
function installStudio(){
 const {e,b}=window.MovaLessonCore,nav=document.getElementById('main-nav'),host=document.getElementById('lesson-view')?.parentElement;
 if(!nav||!host||document.getElementById('mova-studio-nav'))return;
 const button=e('button','▧ MOVA Studio',nav);button.id='mova-studio-nav';button.className='nav-link';button.type='button';
 const panel=e('section','',host);panel.id='studio-view';panel.className='view';
 const style=document.createElement('style');style.textContent=`
 #studio-view{max-width:1100px;margin-inline:auto;min-width:0;padding-bottom:100px}
 #studio-view .studio-section,#studio-view .studio-lesson{border:1px solid #58bfc14d;border-radius:18px;padding:14px;margin:12px 0;min-width:0}
 #studio-view summary{cursor:pointer;font-weight:700;padding:8px 0;overflow-wrap:anywhere}
 #studio-view label{font-size:14px;font-weight:500;margin-top:10px}
 #studio-view input,#studio-view textarea{border:1px solid #58bfc15c;border-radius:10px;padding:10px;font:inherit;min-height:44px}
 #studio-view .studio-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(125px,100%),1fr));gap:9px;margin:10px 0}
 #studio-view .studio-grid button{display:flex!important;flex-direction:column;justify-content:center;align-items:center;gap:6px;min-width:0;width:100%;min-height:78px;white-space:normal;overflow-wrap:anywhere;text-align:center;font-size:13px;line-height:1.25;background:#58bfc112!important;color:inherit!important;border:1px solid #58bfc15c!important;border-radius:12px!important;padding:10px!important;margin:0!important}
 #studio-view .studio-grid button:hover{background:#58bfc12b!important}
 #studio-view .studio-icon{font-size:23px;color:#168f91}
 #studio-view .studio-group{margin:10px 0;padding:6px 10px;border:1px solid #58bfc133;border-radius:12px}
 #studio-view .studio-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
 #studio-view .studio-actions button{margin:0!important}
 #studio-view .studio-delete{background:transparent!important;color:#b94b55!important;border:1px solid #b94b553f!important;font-size:13px!important;padding:8px 12px!important;min-height:36px!important;margin-top:12px!important}
 #studio-view .studio-added{margin:14px 0}
 #studio-view .studio-added>div{padding:12px;border:1px solid #58bfc14d;border-radius:12px;margin:10px 0}
 @media(max-width:600px){#studio-view .studio-section,#studio-view .studio-lesson{padding:10px}#studio-view .studio-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
 `;document.head.append(style);
 
 const extra=e('style','',document.head);extra.textContent='#studio-view .studio-block{border:1px solid #58bfc155;border-radius:16px;padding:14px;margin:8px 0;overflow-wrap:anywhere}#studio-view .studio-insert{display:block;width:100%;background:transparent!important;color:#168f91!important;border:1px dashed #58bfc1!important;margin:8px 0!important}#studio-view .studio-toolbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#studio-view .studio-toolbar button{margin:0!important;font-size:13px!important}#studio-view .studio-preview{white-space:pre-wrap;margin:12px 0}#studio-view .studio-library{border:1px solid #58bfc1;border-radius:14px;padding:10px;margin:8px 0}';
 extra.textContent+="#studio-view button:not([data-template]):not(.studio-insert):not(.mova-answer-card){min-height:52px;padding:13px 18px!important;border-radius:14px!important;background:#f5f8fa!important;border:1px solid #b9d6dd!important;color:#173e59!important;font:600 15px/1.35 inherit;font-size:15px!important;font-weight:600!important;white-space:normal;box-shadow:0 2px 6px #173e590b;margin:5px 0!important;touch-action:manipulation}#studio-view .studio-toolbar{gap:8px!important;margin:8px 0}#studio-view .studio-toolbar button:not(.mova-answer-card){margin:0!important;min-width:52px}#studio-view button.studio-primary{background:#168f91!important;color:white!important;border-color:#168f91!important;min-height:56px;width:100%;font-size:16px!important}#studio-view button.studio-danger{color:#a44750!important;background:#fff5f5!important;border-color:#e7c6cb!important}#studio-view button.studio-lesson-link{flex:1;min-width:0;text-align:left}#studio-view button:disabled{opacity:.45;box-shadow:none}#studio-view button:focus-visible{outline:3px solid #58bfc1;outline-offset:2px}@media(prefers-color-scheme:dark){#studio-view button:not([data-template]):not(.studio-insert):not(.mova-answer-card):not(.studio-primary):not(.studio-danger){background:#e6f0f2!important;color:#173e59!important}}@media(max-width:600px){#studio-view .studio-toolbar button.studio-lesson-link{flex:1 1 65%}#studio-view button.studio-primary{margin-top:12px!important}}";
 extra.textContent+="#studio-view button.studio-insert{display:flex!important;align-items:center;justify-content:center;width:100%;min-height:58px!important;padding:14px 20px!important;border-radius:18px!important;background:#f6fffe!important;border:2px dashed #7fcfd2!important;color:#237e83!important;font-size:17px!important;font-weight:700!important;line-height:1.3;box-shadow:0 2px 8px #1b5d6e14;margin:10px 0!important;touch-action:manipulation}#studio-view button.studio-insert:hover{background:#eefcfb!important;border-color:#5cc4c8!important}#studio-view button.studio-insert:active{transform:translateY(1px)}";
 let owner=null,draft=null,screen='home',activeLesson=null,editing=null,insert=-1,preview=false,saving=false,epoch=0;
 const draftKey='mova-studio-working-draft-v1';
 function persistDraft(){if(!owner||owner!==context.currentUser)return;try{if(draft)localStorage.setItem(draftKey,JSON.stringify(draft));else localStorage.removeItem(draftKey)}catch(err){console.warn('Studio draft',err.message);const note=panel.querySelector('[data-studio-autosave]');if(note)note.textContent='No se pudo guardar localmente. Guarda el curso antes de salir.'}}
 function restoreDraft(){try{const d=JSON.parse(localStorage.getItem(draftKey)||'null');return d&&typeof d.title==='string'&&Array.isArray(d.sections)&&d.sections.every(s=>Array.isArray(s.lessons)&&s.lessons.every(l=>Array.isArray(l.blocks)))?d:null}catch{return null}}
 function field(parent,label,value,onChange,multi=false){const wrap=e('label',label,parent);wrap.style.display='block';const input=e(multi?'textarea':'input','',wrap);input.value=value||'';input.style.cssText='display:block;width:100%;box-sizing:border-box;margin:6px 0 12px';if(multi)input.rows=4;input.oninput=()=>{onChange(input.value);persistDraft()};return input}
 function toolbar(parent){const n=e('div','',parent);n.className='studio-toolbar';return n}
 function go(next){screen=next;editing=null;insert=-1;preview=false;draw();panel.scrollIntoView({block:'start'})}
 function makeLesson(){return {title:'Nueva lección',blocks:[]}}
 function packageDraft(){return {format:window.MovaUniversalEngine.FORMAT,title:draft.title.trim(),language:draft.language.trim(),level:draft.level.trim(),description:draft.description,lessons:draft.sections.flatMap(s=>{if(!s.name.trim()||!s.lessons.length)throw Error('Cada módulo necesita nombre y lecciones');return s.lessons.map(l=>compile(l,s.name))})}}
 function saveExistingDraft(id,p){return saveStudioDraft(id,p,{context,owner,readPackage})}
 function home(){e('h2','MOVA Studio',panel);e('p','Mis cursos · Constructor visual',panel);if(draft)b(panel,'Continuar: '+(draft.title||'Nuevo curso'),()=>go('program'));b(panel,'＋ Crear curso',()=>{if(draft&&!confirm('¿Reemplazar el borrador sin guardar?'))return;draft={title:'',language:'es',level:'A1',description:'',sections:[{name:'Módulo 1',lessons:[makeLesson()]}]};go('program')});const advanced=e('details','',panel);e('summary','Importar curso JSON',advanced);courseImportUI(advanced);const list=e('div','',panel),run=++epoch,uid=owner;(async()=>{const q=await context.client.from('courses').select('id,title,language,level,total_days,published').order('created_at');if(run!==epoch||uid!==owner||screen!=='home'||!list.isConnected)return;if(q.error){e('p',q.error.message,list);return}for(const course of q.data){const card=e('div','',list);card.className='studio-block';e('h3',course.title,card);e('p',course.total_days+' lecciones · '+(course.published?'Publicado':'Borrador'),card);b(card,'Ver curso',()=>context.openCourse(course));if(!course.published&&!legacyCourseIds.has(course.id))b(card,'Editar en Studio',async()=>{if(draft&&!confirm('¿Reemplazar el borrador local?'))return;const user=owner;try{const pkg=await readPackage(course);if(user!==owner||user!==context.currentUser||!list.isConnected)return;draft=fromPackage(pkg,course.id);go('program')}catch(err){if(list.isConnected)e('p',err.message,card)}})}})().catch(err=>{if(list.isConnected)e('p',err.message,list)})}
 function program(){b(panel,'← Mis cursos',()=>go('home'));e('h2','Programa del curso',panel);if(draft.id)b(panel,'Guardar como nuevo curso',()=>{delete draft.id;draw()});const auto=e('p','Los cambios se guardan en este dispositivo automáticamente.',panel);auto.dataset.studioAutosave='1';field(panel,'Nombre del curso',draft.title,v=>draft.title=v);const settings=e('details','',panel);e('summary','Configuración del curso',settings);field(settings,'Idioma',draft.language,v=>draft.language=v);field(settings,'Nivel',draft.level,v=>draft.level=v);field(settings,'Descripción',draft.description,v=>draft.description=v,true);for(const [i,s] of draft.sections.entries()){const card=e('section','',panel);card.className='studio-section';field(card,'Módulo '+(i+1),s.name,v=>s.name=v);for(const [j,l] of s.lessons.entries()){const line=toolbar(card);b(line,(j+1)+'. '+l.title+' →',()=>{activeLesson=l;go('lesson')});b(line,'Eliminar',()=>{if(confirm('¿Eliminar lección?')){s.lessons.splice(j,1);draw()}})}const actions=toolbar(card);b(actions,'＋ Añadir lección',()=>{activeLesson=makeLesson();s.lessons.push(activeLesson);go('lesson')});b(actions,'Eliminar módulo',()=>{if(confirm('¿Eliminar módulo?')){draft.sections.splice(i,1);draw()}})}b(panel,'＋ Añadir módulo',()=>{draft.sections.push({name:'Módulo '+(draft.sections.length+1),lessons:[]});draw()});const status=e('p','',panel);status.setAttribute('role','status');b(panel,'Comprobar curso',()=>{try{const p=packageDraft();const result=window.MovaUniversalEngine.summarize(p);status.textContent='✓ Estructura válida · '+result.lessons+' lecciones · '+result.exercises+' ejercicios · '+result.words+' palabras. Revisa manualmente las traducciones y los audios.'}catch(err){status.textContent='⚠ '+err.message}});const save=b(panel,'Guardar curso como borrador',async()=>{if(saving||owner!==context.currentUser)return;saving=true;save.disabled=true;try{const p=packageDraft();validateCoursePackage(p);const id=draft.id?await saveExistingDraft(draft.id,p):await importUniversalCourse(p);if(owner!==context.currentUser)return;draft=null;go('home');e('p','Borrador guardado: '+id,panel)}catch(err){status.textContent=err.message}finally{saving=false;save.disabled=false}});save.disabled=saving}
 function library(parent,index){const lib=e('div','',parent);lib.className='studio-library';e('h3','Añadir bloque',lib);const search=field(lib,'Buscar plantilla','',v=>{for(const btn of lib.querySelectorAll('[data-template]'))btn.hidden=!btn.dataset.template.toLowerCase().includes(v.toLowerCase())});for(const cat of [...new Set(specs.map(s=>s[0]))]){const d=e('details','',lib);d.open=cat==='Ejercicios'||cat==='Materiales';e('summary',cat,d);const grid=e('div','',d);grid.className='studio-grid';for(const s of specs.filter(s=>s[0]===cat)){const btn=b(grid,'',()=>{const x={kind:s[1],label:s[2],value:'',answer:'',caption:'',options:s[2]==='Verdadero o falso'?'Verdadero\nFalso':'',stimulusKind:s[4],stimulus:''};if(['grammar','vocabulary','nika'].includes(x.kind)&&activeLesson.blocks.some(y=>y.kind===x.kind)){alert('Este bloque ya existe en la lección');return}activeLesson.blocks.splice(index,0,x);editing=x;insert=-1;draw()});btn.dataset.template=s[2];e('span',s[3],btn).className='studio-icon';e('span',s[2],btn)}}search.oninput=()=>{for(const d of lib.querySelectorAll('details')){if(search.value)d.open=true;for(const btn of d.querySelectorAll('[data-template]'))btn.style.setProperty('display',btn.dataset.template.toLowerCase().includes(search.value.toLowerCase())?'flex':'none','important')}}}
 function uploadField(card,kind,onUploaded){const allowed={image:['image/jpeg','image/png','image/webp','image/gif'],video:['video/mp4','video/webm','video/quicktime'],audio:['audio/mpeg','audio/mp4','audio/wav','audio/webm','audio/ogg'],pdf:['application/pdf']}[kind];if(!allowed)return;const input=e('input','',card);input.type='file';input.accept=allowed.join(',');const info=e('p','Archivo desde tu dispositivo · máximo 50 MB',card);input.onchange=async()=>{const file=input.files?.[0],uid=owner;if(!file||!uid||uid!==context.currentUser)return;if(!allowed.includes(file.type)||file.size>52428800){info.textContent='Formato no admitido o archivo superior a 50 MB.';return}input.disabled=true;info.textContent='Subiendo archivo…';try{const path=uid+'/'+crypto.randomUUID();const q=await context.client.storage.from('mova-studio-media').upload(path,file,{contentType:file.type,upsert:false,cacheControl:'300'});if(q.error)throw q.error;if(uid!==context.currentUser||!card.isConnected)return;onUploaded(mediaPrefix+path);persistDraft();info.textContent='✓ Archivo guardado';}catch(err){if(card.isConnected)info.textContent=err.message||'No se pudo subir el archivo'}finally{input.disabled=false}}}
 function editBlock(card,x){const k=x.kind;field(card,mediaKinds.includes(k)?'URL HTTPS':pairKinds.includes(k)?'Pares (palabra | traducción, una por línea)':k==='nika'?'Instrucciones NIKA':k==='grammar'?'Texto':'Instrucción',x.value,v=>x.value=v,true);if(mediaKinds.includes(k)){uploadField(card,k,url=>{x.value=url;const input=card.querySelector('textarea');if(input)input.value=url});field(card,'Descripción',x.caption,v=>x.caption=v);}else if(k==='nika')field(card,'Primera pregunta',x.answer,v=>x.answer=v,true);else if(!pairKinds.includes(k)&&k!=='grammar'){field(card,'Respuesta correcta',x.answer,v=>x.answer=v);if(k==='choice')field(card,'Opciones (una por línea)',x.options,v=>x.options=v,true);if(x.stimulusKind){const input=field(card,x.stimulusKind==='text'?'Lectura':x.stimulusKind==='tts'?'Texto del dictado':'URL HTTPS',x.stimulus,v=>x.stimulus=v,true);uploadField(card,x.stimulusKind,url=>{x.stimulus=url;input.value=url})}}b(card,'Listo',()=>{editing=null;draw()})}
 function previewBlock(card,x){const k=x.kind;if(mediaKinds.includes(k)&&/^https:\/\//i.test(x.value)){if(k==='pdf'){const a=e('a',x.caption||'Abrir PDF',card);attachMedia(a,x.value,'href');a.target='_blank';a.rel='noopener noreferrer'}else{const n=e(k==='image'?'img':k,'',card);attachMedia(n,x.value);n.style.maxWidth='100%';if(k==='image')n.alt=x.caption||'Imagen';else n.controls=true}return}if(preview&&['memory','matching','flashcards'].includes(k)){try{const ps=pairs(x.value);if(ps.length<2)throw Error('Añade al menos dos pares');const core=window.MovaLessonCore,stage=e('div','',card),feedback=e('p','',card);if(k==='memory'){window.MovaSpecialExercises.memory(stage,{cards:core.shuffleItems(ps.flatMap((p,id)=>p.map(text=>({id,text})))),total:ps.length,isCurrent:()=>stage.isConnected,onFinish:()=>feedback.textContent='✓ Completado'});return}if(k==='flashcards'){let i=0;function render(){stage.replaceChildren();e('p',(i+1)+' / '+ps.length,stage);e('h3',ps[i][0],stage);b(stage,'🔊 Escuchar',()=>window.movaTTS?.(ps[i][0],{lang:window.MovaUniversalEngine.locale(draft.language)}));const answer=e('p','',stage);const next=b(stage,'Siguiente',()=>{if(++i===ps.length){stage.replaceChildren();feedback.textContent='✓ Completado'}else render()});next.disabled=true;b(stage,'Mostrar respuesta',()=>{answer.textContent=ps[i][1];next.disabled=false})}render();return}let selected=null,done=0;const left=e('div','',stage),right=e('div','',stage);stage.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';const buttons=ps.map((p,i)=>b(left,p[0],()=>{selected=i;buttons.forEach((n,j)=>n.style.outline=j===i?'2px solid #168f91':'')}));for(const i of core.shuffleItems(ps.map((_,j)=>j))){const btn=b(right,ps[i][1],()=>{if(selected!==i){feedback.textContent='Intenta otra vez';return}buttons[i].disabled=btn.disabled=true;selected=null;feedback.textContent=++done===ps.length?'✓ Completado':done+' / '+ps.length})}return}catch(err){e('p',err.message,card);return}}if(pairKinds.includes(k)){try{const ps=pairs(x.value);for(const p of ps){const line=e('div',p[0]+' — '+p[1],card);line.className='studio-preview'}}catch(err){e('p',err.message,card)}return}const p=e('p',x.value||'Añadir contenido',card);p.className='studio-preview';if(k==='speech'){if(x.stimulusKind==='tts')b(card,'🔊 Escuchar',()=>window.movaTTS?.(x.stimulus,{lang:window.MovaUniversalEngine.locale(draft.language)}));if(preview){const f=e('p','',card);renderSpeech(card,{expected:x.answer,locale:window.MovaUniversalEngine.locale(draft.language),onAnswer:v=>f.textContent=window.MovaLessonCore.evaluateAnswer(v,x.answer)?'✓ Correcto':'Intenta otra vez'})}return}if(k==='choice'||k==='write'||k==='order'){if(x.stimulusKind==='text')e('p',x.stimulus,card);if(x.stimulusKind==='tts')b(card,'🔊 Escuchar',()=>window.movaTTS?.(x.stimulus,{lang:window.MovaUniversalEngine.locale(draft.language)}));if(['audio','image'].includes(x.stimulusKind)&&/^https:\/\//i.test(x.stimulus)){const n=e(x.stimulusKind==='image'?'img':'audio','',card);attachMedia(n,x.stimulus);n.style.maxWidth='100%';if(x.stimulusKind==='audio')n.controls=true;else n.alt='Material'}const feedback=e('p','',card);window.MovaLessonCore.renderPracticeInput({parent:card,kind:k,options:x.options.split('\n').filter(Boolean),words:x.answer.trim().split(/\s+/),shuffle:window.MovaLessonCore.shuffleItems,onAnswer:v=>feedback.textContent=window.MovaLessonCore.evaluateAnswer(v,x.answer)?'✓ Correcto':'Intenta otra vez'})}}
 function lesson(){b(panel,'← Programa del curso',()=>go('program'));field(panel,'Título de la lección',activeLesson.title,v=>activeLesson.title=v);const bar=toolbar(panel);b(bar,preview?'Editar':'Vista previa',()=>{preview=!preview;editing=null;insert=-1;draw()});e('p',preview?'Vista previa local · no guarda respuestas':'Añade bloques en el orden que verá el alumno.',panel);const blocks=activeLesson.blocks;for(let i=0;i<=blocks.length;i++){if(!preview){const add=b(panel,'＋ Añadir bloque aquí',()=>{insert=insert===i?-1:i;draw()});add.className='studio-insert';if(insert===i)library(panel,i)}if(i===blocks.length)break;const x=blocks[i],card=e('article','',panel);card.className='studio-block';if(!preview){const actions=toolbar(card);e('strong',(i+1)+'. '+x.label,actions);b(actions,'Editar',()=>{editing=editing===x?null:x;draw()});const up=b(actions,'↑',()=>{[blocks[i-1],blocks[i]]=[blocks[i],blocks[i-1]];draw()});up.disabled=i===0;const down=b(actions,'↓',()=>{[blocks[i],blocks[i+1]]=[blocks[i+1],blocks[i]];draw()});down.disabled=i===blocks.length-1;b(actions,'Eliminar',()=>{if(confirm('¿Eliminar bloque?')){blocks.splice(i,1);editing=null;insert=-1;draw()}})}if(editing===x&&!preview)editBlock(card,x);else previewBlock(card,x)}b(panel,'Volver al programa',()=>go('program'))}
 function draw(){epoch++;panel.replaceChildren();if(!owner)return;persistDraft();if(screen==='home'||!draft)home();else if(screen==='lesson'&&activeLesson)lesson();else program();for(const btn of panel.querySelectorAll('button:not([data-template])')){const label=btn.textContent.trim();if(label==='Guardar curso como borrador'||label==='＋ Crear curso')btn.classList.add('studio-primary');if(label.startsWith('Eliminar'))btn.classList.add('studio-danger');if(/^\d+\. .*→$/.test(label))btn.classList.add('studio-lesson-link')}}
 function sync(){const uid=window.movaCourseOwner?context.currentUser:null;button.style.display=uid?'':'none';if(uid!==owner){owner=uid;draft=uid?restoreDraft():null;activeLesson=null;screen='home';draw();if(!uid)panel.classList.remove('active')}}
 button.addEventListener('click',()=>{if(!window.movaCourseOwner||!context.currentUser)return;sync();document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v===panel));document.querySelectorAll('.nav-link').forEach(v=>v.classList.toggle('active',v===button));const heading=document.getElementById('page-title');if(heading)heading.textContent='MOVA Studio';document.querySelector('.sidebar')?.classList.remove('open');document.getElementById('mova-menu-backdrop')?.setAttribute('hidden','');draw()});
 window.addEventListener('mova-course-access',sync);window.addEventListener('mova-nika-account-change',sync);sync()
}
installStudio();


const home=document.getElementById('home-view'),legacyHead=home.querySelector(':scope > .section-head'),legacyCard=home.querySelector(':scope > .continue-card');
const continuation=document.createElement('section');continuation.id='mova-started-courses';home.append(continuation);
let homeRun=0,homeContinue=null;
const ruId='f2ed520b-e3e5-4401-b695-0e5ac4495eb8',esId=context.spanishCourseId;
function opened(){try{return JSON.parse(localStorage.getItem('mova-opened-courses:'+context.currentUser)||'{}')||{}}catch{return {}}}
function remember(id){if(!context.currentUser||window.movaCourseOwner||!id)return;const map=opened();map[id]=Date.now();localStorage.setItem('mova-opened-courses:'+context.currentUser,JSON.stringify(map))}
window.movaRememberCourse=remember;
async function refreshHome(){const uid=context.currentUser,run=++homeRun,lang=window.movaCourseLanguage,owner=window.movaCourseOwner||window.movaStaffRole==='owner';const current=()=>run===homeRun&&uid===context.currentUser&&lang===window.movaCourseLanguage&&!window.movaCourseOwner&&window.movaStaffRole!=='owner';
if(legacyHead)legacyHead.style.setProperty('display','none','important');if(legacyCard)legacyCard.style.setProperty('display','none','important');if(!uid||owner||!lang){continuation.replaceChildren();continuation.hidden=true;return;}
const {e,b}=window.MovaLessonCore,store=window.MovaLearningStore.create(context.client),marks=opened();
const q=await context.client.from('courses').select('id,title,language,level,total_days,published').eq('published',true);if(!current())return;
if(q.error){if(!continuation.childElementCount){continuation.hidden=false;e('p','No se pudieron cargar tus cursos.',continuation);}return}
const items=[];const activity=new Set();const recordActivity=rows=>{for(const row of rows){const d=new Date(row.updated_at);if(Number.isFinite(d.getTime()))activity.add(d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate())}};let progressError=false;
for(const course of q.data||[]){if(!current())return;try{
let percent=0,next=1,label='',started=!!marks[course.id],open;
if(course.id===ruId){const core=window.MovaLessonCore,totals=core.russianTotals;const [blocks,drafts]=await Promise.all([store.readAll('blocks',{userId:uid,columns:'day_number,block_number',isCurrent:current}),store.readAll('drafts',{userId:uid,columns:'day_number,field_key,updated_at',isCurrent:current})]);if(!current())return;if(blocks.error||drafts.error)throw Error('No se pudo consultar el progreso ruso');recordActivity(drafts.data);const sets=totals.map((n,i)=>new Set(core.readCompleted(localStorage.getItem(core.russianProgressKey(i+1)),n)));for(const row of blocks.data){const d=row.day_number-1;if(sets[d]&&row.block_number>=0&&row.block_number<totals[d])sets[d].add(row.block_number)}const count=sets.reduce((a,s)=>a+s.size,0);percent=context.progressService.percent(count,totals.reduce((a,n)=>a+n,0));const first=sets.findIndex((s,i)=>s.size<totals[i]);next=first<0?30:first+1;started=started||count>0||drafts.data.length>0||!!localStorage.getItem('mova-last-day');open=()=>context.openCourse(course,{day:next,remember})}
else{const result=await store.readAll('answers',{userId:uid,courseId:course.id,columns:'day,task,correct,updated_at',isCurrent:current});if(!current())return;if(result.error)throw result.error;const artifacts=await store.readAll('artifacts',{userId:uid,courseId:course.id,columns:'day,kind,item,updated_at',isCurrent:current});if(!current())return;if(artifacts.error)throw artifacts.error;recordActivity(result.data);recordActivity(artifacts.data);started=started||result.data.length>0||artifacts.data.length>0;if(!started)continue;
const lessons=await context.client.from('mova_language_lessons').select('day,content').eq('course_id',course.id).order('day');if(!current())return;if(lessons.error)throw lessons.error;
const answers=new Map(result.data.map(x=>[x.day+':'+x.task,x]));
if(course.id===esId){
 const p=spanishProgress(answers,lessons.data);
 percent=context.progressService.percent(p.done,p.total);
 next=p.next;
 open=()=>context.openCourse(course)
}
else{window.MovaUniversalEngine.validateRows(course,lessons.data);const p=window.MovaUniversalEngine.progress(lessons.data,answers);percent=context.progressService.percent(p.done,p.total);next=p.next;open=()=>context.openCourse(course)}
label=lessons.data.find(r=>r.day===next)?.content?.title||'';}
if(started)items.push({course,percent,next,label,open,stamp:marks[course.id]||0});
}catch(err){progressError=true;console.warn('MOVA continue',err.message)}}
if(!current())return;if(!progressError){const total=items.reduce((n,x)=>n+Number(x.course.total_days||0),0);const percent=total?Math.round(items.reduce((n,x)=>n+x.percent*Number(x.course.total_days||0),0)/total):0;const date=new Date();const key=()=>date.getFullYear()+'-'+(date.getMonth()+1)+'-'+date.getDate();if(!activity.has(key()))date.setDate(date.getDate()-1);let streak=0;while(activity.has(key())){streak++;date.setDate(date.getDate()-1)}document.getElementById('stat-progress').textContent=percent+'%';document.getElementById('stat-streak').textContent=String(streak);const bar=document.getElementById('home-progress');if(bar)bar.style.width=percent+'%';}const fragment=document.createDocumentFragment();const head=e('div','',fragment);head.className='section-head';const title=e('div','',head);e('p','CONTINÚA APRENDIENDO',title).className='eyebrow';e('h2','Mis cursos iniciados',title);b(head,'Ver todos los cursos',()=>show('courses')).className='text-button';
if(progressError){e('p','No se pudo consultar todo el progreso. Intenta actualizar.',fragment);b(fragment,'Actualizar',safeRefresh)}else if(!items.length)e('p','Abre un curso para comenzar a aprender.',fragment);
homeContinue=selectLatestStartedCourse(items)?.open||null;
window.movaContinueLearning=createContinueLearningHandler({getLatest:()=>homeContinue,refresh:refreshHome,showCourses:()=>show('courses')});
for(const item of items){const card=e('article','',fragment);card.className='continue-card';card.style.marginBottom='12px';e('div',String(item.next).padStart(2,'0'),card).className='lesson-index';const body=e('div','',card);e('h3',item.course.title,body);e('p',(item.percent===100?'Curso completado':'Lección '+item.next+(item.label?' · '+item.label:''))+' · '+item.percent+'%',body);const track=e('div','',body);e('i','',track).style.width=item.percent+'%';const btn=b(card,'→',item.open);btn.className='round';btn.setAttribute('aria-label','Continuar '+item.course.title)}
continuation.replaceChildren(fragment);continuation.hidden=false;
}
const safeRefresh=()=>refreshHome().catch(err=>console.warn('MOVA home',err.message));
window.addEventListener('mova-progress-synced',safeRefresh);window.addEventListener('mova-course-access',safeRefresh);window.addEventListener('mova-nika-account-change',safeRefresh);
new MutationObserver(()=>{if(home.classList.contains('active'))safeRefresh()}).observe(home,{attributes:true,attributeFilter:['class']});

const legacyCatalogRender=renderCourses;
let catalogLanguage=null,catalogAccount=null;
const languageNames={ru:'Ruso','es-mx':'Español de México','es-es':'Español de España',en:'Inglés',it:'Italiano',fr:'Francés',de:'Alemán',pt:'Portugués',ja:'Japonés',zh:'Chino',ko:'Coreano'};
const languageSymbols={ru:'РУ',es:'ES',en:'EN',it:'IT',fr:'FR',de:'DE',pt:'PT',ja:'日本',zh:'中文',ko:'한국'};
renderCourses=function(){const uid=context.currentUser,run=++catalogEpoch,grid=document.getElementById('course-grid');if(!grid)return;if(catalogAccount!==uid){catalogAccount=uid;catalogLanguage=null}const owner=!!window.movaCourseOwner;const {e,b}=window.MovaLessonCore;grid.replaceChildren();if(!uid){e('p','Inicia sesión para explorar los idiomas.',grid);return}e('p','Cargando biblioteca…',grid);(async()=>{const q=await context.client.from('courses').select('id,title,description,language,level,total_days,published').order('created_at');if(uid!==context.currentUser||run!==catalogEpoch)return;grid.replaceChildren();if(q.error){e('p','No se pudo cargar la biblioteca.',grid);b(grid,'Reintentar',renderCourses);return}const available=q.data.filter(c=>!['b5f34f88-c7b0-44cc-a2b4-1e42b0ef58eb','f8bbea86-bd73-4ff3-91bf-5b48a79bdda8','f61e9c3a-b477-468d-97b2-74e8ef05fe88'].includes(c.id)&&(owner||c.published));const stats=document.getElementById('stat-progress')?.closest('article')?.nextElementSibling;if(stats){const published=q.data.filter(c=>c.published);stats.querySelector('strong').textContent=String(published.length);stats.querySelector('span').textContent='cursos disponibles · '+published.reduce((sum,c)=>sum+(Number(c.total_days)||0),0)+' lecciones';}const groups=new Map();for(const course of available){const key=catalogGroup(course);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(course)}if(!catalogLanguage||!groups.has(catalogLanguage)){catalogLanguage=null;const intro=e('div','',grid);intro.className='mova-language-intro';e('h3','¿Qué idioma quieres aprender?',intro);e('p','Elige un idioma para explorar sus cursos.',intro);for(const [lang,courses] of groups){const card=e('article','',grid);card.className='course-card mova-language-card';catalogCover(card,lang);e('h3',languageNames[lang]||lang,card);e('p',courses.filter(x=>x.published).length+' cursos publicados',card);b(card,'Explorar →',()=>{catalogLanguage=lang;renderCourses()})}if(!groups.size)e('p','Todavía no hay cursos disponibles.',grid);return}const head=e('div','',grid);head.className='mova-language-intro';b(head,'← Todos los idiomas',()=>{catalogLanguage=null;renderCourses()});e('h3',languageNames[catalogLanguage]||catalogLanguage,head);for(const course of groups.get(catalogLanguage)){if(!owner&&!course.published)continue;if(legacyCourseIds.has(course.id)){const card=e('article','',grid);card.className='course-card';catalogCover(card,catalogGroup(course),course.title);e('h3',course.title,card);e('p',course.level+' · '+course.total_days+' lecciones',card);const error=e('p','',card);b(card,'Abrir curso →',async()=>{try{await context.openCourse(course,{owner,remember})}catch(err){error.textContent=err.message||'No se pudo abrir el curso'}});continue}const card=e('article','',grid);card.className='course-card';catalogCover(card,catalogGroup(course),course.title);e('h3',course.title,card);e('p',course.level+' · '+course.total_days+' lecciones'+(course.published?'':' · Borrador'),card);b(card,'Abrir curso →',()=>context.openCourse(course));if(window.movaCourseOwner){b(card,'Exportar JSON',async()=>{try{downloadPackage(await readPackage(course),'mova-'+course.id)}catch(err){e('p',err.message,card)}});if(!course.published)b(card,'Editar borrador',async()=>{try{const pkg=await readPackage(course);const form=e('div','',card),ta=e('textarea','',form);ta.rows=12;ta.style.cssText='width:100%;box-sizing:border-box;font-family:monospace';ta.value=JSON.stringify(pkg,null,2);const msg=e('p','Solo se permite editar contenido sin cambiar número de lecciones ni identidad de ejercicios.',form);const save=b(form,'Guardar cambios',async()=>{save.disabled=true;try{const raw=JSON.parse(ta.value),p=validateCoursePackage(raw);if(p.language!==course.language||p.lessons.length!==pkg.lessons.length||p.lessons.some((l,i)=>l.exercises.length!==pkg.lessons[i].exercises.length))throw Error('No cambies el idioma ni la cantidad de lecciones o ejercicios.');const uid=context.currentUser;const rows=p.lessons.map((content,i)=>({course_id:course.id,day:i+1,content:{...content,format:window.MovaUniversalEngine.FORMAT}}));const result=await context.client.from('mova_language_lessons').upsert(rows,{onConflict:'course_id,day'});if(result.error)throw result.error;if(uid!==context.currentUser)throw Error('Sesión cerrada');const updated=await context.client.from('courses').update({title:p.title,description:p.description||'',level:p.level||'A1'}).eq('id',course.id).eq('published',false).select('id');if(updated.error||updated.data?.length!==1)throw Error(updated.error?.message||'No se guardó el borrador');await readPackage({...course,title:p.title});renderCourses()}catch(err){msg.textContent=err.message;save.disabled=false}});b(form,'Cancelar',()=>form.remove())}catch(err){e('p',err.message,card)}})}if(window.movaCourseOwner&&!course.published)b(card,'Publicar',async()=>{const l=await context.client.from('mova_language_lessons').select('day,content').eq('course_id',course.id);try{if(l.error)throw l.error;window.MovaUniversalEngine.validateRows(course,[...l.data].sort((a,b)=>a.day-b.day))}catch(err){e('p',err.message||'Importa todas las lecciones antes de publicar.',card);return}const result=await context.client.from('courses').update({published:true}).eq('id',course.id);if(result.error)e('p',result.error.message,card);else renderCourses()})}})().catch(err=>{if(uid!==context.currentUser||run!==catalogEpoch)return;console.warn('MOVA catalog',err.message);grid.replaceChildren();e('p','No se pudo mostrar el catálogo.',grid);b(grid,'Reintentar',renderCourses)})};


 return {openUniversalCourse,importUniversalCourse};
}
