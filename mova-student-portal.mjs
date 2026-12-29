import { teacherCourseProgressForStudent, startTeacherProgressPolling, RUSSIAN_LEGACY_COURSE_ID, SPANISH_LEGACY_COURSE_ID } from './mova-teacher-progress.mjs?v=1';
/** Роли, просмотр ученического кабинета и проверка прогресса. */
export function installStudentPortal(context){
let staffRun=0;async function refreshStaffRole(){const run=++staffRun,uid=context.currentUser;window.movaStaffRole=null;document.body.classList.remove('mova-owner','mova-teacher');document.getElementById('mova-profile-role').textContent='Estudiante';if(!uid)return;const {data}=await context.client.from('mova_staff').select('role').eq('user_id',uid).maybeSingle();if(run!==staffRun||uid!==context.currentUser)return;if(['owner','teacher'].includes(data?.role)){window.movaStaffRole=data.role;document.body.classList.add('mova-'+data.role);if(data.role==='owner'){document.getElementById('mova-profile-role').textContent='Fundadora de MOVA';document.getElementById('mova-profile-plan').textContent='Owner · Acceso completo';const eyebrow=document.querySelector('#home-view>.section-head .eyebrow');if(eyebrow)eyebrow.textContent='CONTINUAR PRUEBA';context.refreshAdmin()}}}window.addEventListener('mova-nika-account-change',refreshStaffRole);/* Teacher Hub: refresh on entry, account change or explicit Actualizar only. Avoid destroying the active CRM DOM and scroll position every 15 seconds. */
let portalRun=0;
const openLegacyRussian=async function(student,name,preferred){const language=await context.client.from('mova_course_access').select('language').eq('user_id',student).maybeSingle();if((preferred||language.data?.language)==='es'){return context.openSpanish(student,name);} 
 const uid=context.currentUser,run=++portalRun;const valid=()=>run===portalRun&&uid===context.currentUser&&window.movaStaffRole==='owner';
 if(!valid())return;
 document.getElementById('mova-student-portal')?.remove();
 const panel=document.createElement('dialog');panel.id='mova-student-portal';panel.style.cssText='width:100%;max-width:none;height:100%;max-height:none;margin:0;padding:0;border:0;background:#eaf6f8;color:#073e58';
 const bar=document.createElement('header');bar.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:14px;background:#073e58;color:white';
 const close=document.createElement('button');close.textContent='← Volver a mis alumnos';close.onclick=()=>panel.close();bar.append(close);
 const title=document.createElement('strong');title.textContent='Vista pedagógica · '+name;bar.append(title);panel.append(bar);
 const status=document.createElement('p');status.textContent='Cargando portal del alumno…';panel.append(status);document.body.append(panel);panel.showModal();
 const cleanup=()=>{if(run===portalRun)portalRun++;panel.remove();window.removeEventListener('mova-nika-account-change',cleanup)};panel.addEventListener('close',cleanup,{once:true});window.addEventListener('mova-nika-account-change',cleanup);
 try{
 const read=async(table,cols)=>{let rows=[];for(let offset=0;;offset+=500){const q=await context.client.from(table).select(cols).eq('user_id',student).order('day_number').order(table==='mova_completed_blocks'?'block_number':'field_key').range(offset,offset+499);if(q.error)throw q.error;rows.push(...q.data);if(q.data.length<500)return rows;if(!valid())throw Error('Sesión cerrada')}};
 const [blocks,drafts,source]=await Promise.all([read('mova_completed_blocks','day_number,block_number'),read('mova_exercise_drafts','day_number,field_key,value'),fetch(location.origin+'/index.html',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Portal no disponible');return r.text()})]);if(!valid())return;
 const optional=q=>Promise.race([Promise.resolve(q).catch(()=>({data:null,error:true})),new Promise(resolve=>setTimeout(()=>resolve({data:null,error:true}),3500))]);const [wallet,membership,access,catalog]=await Promise.all([context.client.from('mova_nika_wallets').select('plan,period_end,allowance_seconds,used_seconds,extra_seconds').eq('user_id',student).maybeSingle(),context.client.from('mova_student_memberships').select('active,access_type,subscription_until').eq('user_id',student).maybeSingle(),context.client.from('mova_course_access').select('language').eq('user_id',student),context.client.from('courses').select('id,total_days,language').eq('published',true)].map(optional));if(!valid())return;
 const snapshot={name,blocks,drafts,wallet:wallet.data||null,membership:membership.data||null,catalog:catalog.error||access.error?null:(catalog.data||[]).filter(c=>(access.data||[]).some(a=>a.language===c.language))};
 const doc=new DOMParser().parseFromString(source,'text/html');
 const allowed=/^(?:(?:mova-backend|mova-tts|app-v41|mova30-content|mova-lesson-core|mova-lesson-ui|mova-special-exercises|mova-russian-editor|mova-russian-render-dispatch|mova-russian-lesson-setup|mova-universal-engine|mova-course-keyboard|mova-day(?:[1-9]|[12][0-9]|30)(?:-expanded)?)|content\/ru\/day(?:[1-9]|[12][0-9]|30))\.js$/;
 for(const s of [...doc.querySelectorAll('script')]){const src=s.getAttribute('src')||'';if(!allowed.test(src.split('?')[0]))s.remove()}
 for(const n of doc.querySelectorAll('iframe, #mova-public, #mova-account-dialog, .nika-float, #nika-panel, #nika-launch'))n.remove();
 const base=doc.createElement('base');base.href=location.origin+'/';doc.head.prepend(base);
 const csp=doc.createElement('meta');csp.httpEquiv='Content-Security-Policy';csp.content="default-src 'none'; script-src 'unsafe-inline' "+location.origin+"; style-src 'unsafe-inline' "+location.origin+" https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src "+location.origin+" data:; media-src "+location.origin+" blob:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri "+location.origin;doc.head.prepend(csp);
 const boot=doc.createElement('script');boot.textContent='('+function(s){
 const data=new Map();for(let d=1;d<=30;d++){const key=d===5?'mova-day5-nominative-v4':'mova-day'+d+'-done'+(d>=8?'-v6':d>=6?'-v3':'');data.set(key,JSON.stringify(s.blocks.filter(x=>x.day_number===d).map(x=>x.block_number)))}
 const memory={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),clear:()=>data.clear(),key:i=>[...data.keys()][i]||null,get length(){return data.size}};
 Object.defineProperty(window,'localStorage',{value:memory});Object.defineProperty(window,'sessionStorage',{value:memory});
 window.movaGameRead=k=>s.drafts.find(x=>x.day_number===activeDay&&x.field_key===k)?.value;
 window.MovaNikaVoice=Object.freeze({mount:({status})=>{if(status)status.textContent='Vista pedagógica · conversación de solo lectura';}});window.movaGameSave=()=>{};window.movaReviewMode=true;window.movaCourseAllowed=true;window.movaCourseLanguage='ru';window.movaGreeting='Hola, '+s.name;
 window.addEventListener('DOMContentLoaded',()=>{document.body.classList.add('mova-authenticated');const role=document.getElementById('mova-profile-role');if(role)role.textContent=s.name;const plan=document.getElementById('mova-profile-plan');if(plan)plan.textContent='Vista del alumno · Solo lectura';
 const w=s.wallet,m=s.membership;const planName={demo:'Demo',basic:'Basic',plus:'Standard',premium:'Premium'}[w?.plan]||(m?.access_type==='demo'?'Demo':'Plan no disponible');if(plan)plan.textContent=planName+' · Vista del alumno · Solo lectura';const end=Date.parse(w?.plan==='demo'?(m?.subscription_until||w?.period_end):(m?.subscription_until||w?.period_end));const demo=document.getElementById('mova-demo-days');if(demo){const tick=()=>{const n=Math.max(0,Math.ceil((end-Date.now())/60000));demo.textContent=Number.isFinite(end)?Math.floor(n/1440)+'d '+Math.floor(n%1440/60)+'h '+n%60+'m':'—';if(demo.nextElementSibling)demo.nextElementSibling.textContent=planName==='Demo'?'Tiempo restante de Demo':'Tiempo restante de suscripción';};tick();setInterval(tick,30000);}const stat=document.getElementById('stat-progress')?.closest('article')?.nextElementSibling;if(stat&&s.catalog){stat.querySelector('strong').textContent=String(s.catalog.length);stat.querySelector('span').textContent='cursos publicados del idioma · '+s.catalog.reduce((n,c)=>n+(Number(c.total_days)||0),0)+' lecciones';}const card=demo?.closest('article');if(card){const detail=document.createElement('p');detail.textContent=planName+' · '+(Number.isFinite(end)?'Hasta '+new Date(end).toLocaleDateString('es-MX'):'Fecha no disponible')+(w?' · NIKA: '+Math.floor((end<=Date.now()?0:Math.max(0,w.allowance_seconds-w.used_seconds))/60)+' min disponibles':' · Saldo NIKA no disponible');card.append(detail);}
 const allowedViews=['home','courses','student-progress'];for(const n of document.querySelectorAll('.nav-link'))if(!allowedViews.includes(n.dataset.view))n.remove();for(const n of document.querySelectorAll('.top-actions,#mova-menu-backdrop,#mova-plan-open,#mova-plans'))n.remove();
 const nav=document.getElementById('main-nav');const toggle=document.getElementById('mobile-menu');if(toggle)toggle.onclick=()=>document.querySelector('.sidebar')?.classList.toggle('open');
 const p=movaCourseProgress(k=>memory.getItem(k));const progress=document.getElementById('student-progress-data');if(progress)progress.textContent=p.percent+'% · '+p.counts.filter((n,i)=>n>=p.totals[i]).length+'/30 lecciones completadas';
 const fields=()=>[...document.querySelectorAll('#lesson-content textarea,#lesson-content input:not([type]),#lesson-content input[type=text],#lesson-content input[type=number],#lesson-content input[type=search]')];const restore=()=>{for(const [i,f] of fields().entries()){const section=f.closest('.lesson-block,section');let key='field-'+i;if(section){let h=2166136261;for(const c of section.querySelector('h3,h2,h4')?.textContent||'')h=Math.imul(h^c.charCodeAt(0),16777619);key='field-v2-'+(h>>>0).toString(36)+'-'+fields().filter(x=>x.closest('.lesson-block,section')===section).indexOf(f)}const row=s.drafts.find(x=>x.day_number===activeDay&&x.field_key===key);if(row)f.value=row.value;f.readOnly=true;}};
 const restoreChecked=()=>{const root=document.getElementById('lesson-content');for(const section of root.querySelectorAll('.lesson-block,section')){let h=2166136261;for(const ch of section.querySelector('h3,h2,h4')?.textContent||'')h=Math.imul(h^ch.charCodeAt(0),16777619);const hash=(h>>>0).toString(36);const ps=[...section.querySelectorAll('p')];for(const row of s.drafts.filter(x=>x.day_number===activeDay&&x.field_key.startsWith('answer-'+hash+'-'))){const m=row.field_key.match(/^answer-[a-z0-9]+-(\d+)-(\d+)$/);if(!m)continue;const f=ps[Number(m[1])];if(!f||f.closest('.lesson-block,section')!==section)continue;let v;try{v=JSON.parse(row.value).value}catch{continue}if(typeof v!=='string')continue;const parent=f.parentElement;let input=null;const local=[...parent.querySelectorAll('input:not([type]),input[type=text],textarea')];if(parent!==section&&local.length===1)input=local[0];else{for(let n=f.nextElementSibling;n&&n.tagName!=='P';n=n.nextElementSibling){if(n.matches('input:not([type]),input[type=text],textarea')){input=n;break}}}if(input&&!input.value)input.value=v;const label='Respuesta del alumno: '+v;if(f.dataset.movaStudentAnswer!==row.field_key){f.dataset.movaStudentAnswer=row.field_key;f.style.cssText+=';color:#075a70;background:#d9eff3;padding:8px;border-radius:8px';f.textContent=label;}else if(!f.textContent.includes(label)){f.textContent=label;}const candidates=parent!==section?[...parent.querySelectorAll('button.mova-answer-card')]:[];for(const b of candidates)if(b.textContent.trim()===v.trim()){b.style.outline='2px solid #087fae';b.setAttribute('aria-pressed','true')}}}};
const restoreAll=()=>{restore();restoreChecked()};const original=renderLesson;renderLesson=function(){original();restoreAll();window.dispatchEvent(new Event('mova-game-restore'))};new MutationObserver(restoreAll).observe(document.getElementById('lesson-content'),{childList:true,subtree:true});
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(/guardar|comprobar|verificar|grabar|enviar|finalizar|marcar|comprar|suscri|pagar|cerrar sesión/i.test(b.textContent)){e.preventDefault();e.stopImmediatePropagation()}},true);
 const openReviewDay=(day)=>{activeCourse=0;activeDay=Math.max(1,Math.min(30,Number(day)||1));show('lesson');try{renderLesson();restoreAll();}catch(err){const root=document.getElementById('lesson-content');const p=document.createElement('p');p.textContent='No se pudo mostrar la lección: '+err.message;root.prepend(p);}window.scrollTo(0,0);};
 document.addEventListener('click',event=>{if(!event.target.closest('.continue-card,[data-go="courses"].primary'))return;event.preventDefault();event.stopImmediatePropagation();openReviewDay(s.drafts.find(x=>x.day_number===1&&x.field_key==='resume-day')?.value||window.movaNextDay?.()||1);},true);
 show('home');movaRefreshProgress();
 });
 }.toString()+')('+JSON.stringify(snapshot).replace(/</g,'\\u003c')+');';doc.head.append(boot);
 const frame=document.createElement('iframe');frame.title='Portal del alumno';frame.setAttribute('sandbox','allow-scripts');frame.style.cssText='display:block;width:100%;height:calc(100% - 90px);border:0';frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;status.remove();panel.append(frame);
 }catch(e){if(valid())status.textContent='No se pudo abrir el portal. '+(e.message||'Intenta nuevamente.')}
};
window.movaOpenStudentPortal=async function(student,name,preferred){
 const uid=context.currentUser;if(!uid||window.movaStaffRole!=='owner')return;
 const access=await context.client.from('mova_course_access').select('language').eq('user_id',student).maybeSingle();
 if(uid!==context.currentUser||window.movaStaffRole!=='owner')return;
 const lang=preferred||access.data?.language;if(!['ru','es'].includes(lang)){alert('No se pudo determinar el idioma del alumno');return;}
 document.getElementById('mova-pedagogical-panel')?.remove();
 const panel=document.createElement('section');panel.id='mova-pedagogical-panel';panel.className='view active';document.getElementById('lesson-view').parentElement.append(panel);document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v===panel));
 const add=(tag,t,parent=panel)=>{const n=document.createElement(tag);n.textContent=t;parent.append(n);return n;};
 const valid=()=>panel.isConnected&&panel.classList.contains('active')&&uid===context.currentUser&&window.movaStaffRole==='owner';
 const back=add('button','← Mis alumnos');back.onclick=()=>show('admin');
 add('h2','Vista pedagógica · '+name);add('p',lang==='ru'?'Aprende ruso':'Aprende español');
 const account=add('p','Consultando suscripción…'),status=add('p','Consultando progreso…'),open=add('button','Abrir lección del alumno');const picker=add('select','');picker.setAttribute('aria-label','Curso del alumno');open.disabled=true;
 const [catalog,activity]=await Promise.all([context.client.from('courses').select('*').eq('published',true).eq('language',lang),context.client.from('mova_language_artifacts').select('course_id,updated_at').eq('user_id',student).eq('kind','resume').order('updated_at',{ascending:false}).limit(100)]);
 if(!valid())return;
 const courses=catalog.data||[];if(catalog.error||!courses.length){status.textContent='No se pudo cargar el catálogo del alumno';return;}
 for(const course of courses){const option=add('option',course.title,picker);option.value=course.id;}
 const recent=(activity.data||[]).find(row=>courses.some(course=>course.id===row.course_id));if(recent)picker.value=recent.course_id;else picker.selectedIndex=-1;
 open.disabled=!picker.value;picker.onchange=()=>{open.disabled=!picker.value;};
 open.onclick=()=>{const course=courses.find(c=>c.id===picker.value);if(!valid()||!course)return;if(course.id==='cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb')return context.openSpanish(student,name);if(course.id==='f2ed520b-e3e5-4401-b695-0e5ac4495eb8')return openLegacyRussian(student,name,'ru');return context.openUniversalCourse(course,student);};
 const details=add('div','');let selected=null,seq=0;
 const course=lang==='ru'?'f2ed520b-e3e5-4401-b695-0e5ac4495eb8':null;
 async function refresh(){const run=++seq;const [m,w,d,b]=await Promise.all([context.client.from('mova_student_memberships').select('access_type,subscription_until,active').eq('user_id',student).maybeSingle(),context.client.from('mova_nika_wallets').select('plan,period_end,allowance_seconds,used_seconds').eq('user_id',student).maybeSingle(),lang==='ru'?context.client.from('mova_exercise_drafts').select('day_number,field_key,value,updated_at').eq('user_id',student).order('updated_at',{ascending:false}).limit(500):Promise.resolve({data:[]}),lang==='ru'?context.client.from('mova_completed_blocks').select('day_number,block_number').eq('user_id',student).limit(1000):Promise.resolve({data:[]})]);if(!valid()||run!==seq)return;
 const end=Date.parse(m.data?.subscription_until||w.data?.period_end);account.textContent=(w.data?.plan||m.data?.access_type||'Plan no disponible')+' · '+(Number.isFinite(end)?'Hasta '+new Date(end).toLocaleString('es-MX')+' · '+Math.max(0,Math.ceil((end-Date.now())/3600000))+' h restantes':'Fecha no disponible')+' · NIKA: '+(w.data?Math.floor(Math.max(0,w.data.allowance_seconds-w.data.used_seconds)/60)+' min':'No disponible');
 if(lang==='es'){status.textContent='Abre la lección para observar respuestas y progreso en directo.';return;}
 if(d.error||b.error){status.textContent='No se pudo consultar el progreso';return;}
 const rows=d.data||[],day=Number(rows.find(x=>x.field_key==='resume-day')?.value)||rows[0]?.day_number||1;status.textContent='Día actual: '+day+' · Bloques completados: '+(b.data||[]).length;
 details.replaceChildren();const nav=add('select','',details);for(let i=1;i<=30;i++){const opt=add('option','Día '+i,nav);opt.value=i;}nav.value=selected||day;nav.onchange=()=>{selected=Number(nav.value);refresh();};const current=Number(nav.value);add('h3','Respuestas guardadas · Día '+current,details);for(const row of rows.filter(x=>x.day_number===current&&!x.field_key.startsWith('resume-'))){const p=add('p',row.field_key+': '+row.value,details);p.style.overflowWrap='anywhere';}
 }
 const channel=context.client.channel('mova-pedagogical-'+student+'-'+Date.now());for(const table of ['mova_exercise_drafts','mova_completed_blocks','mova_student_memberships','mova_nika_wallets'])channel.on('postgres_changes',{event:'*',schema:'public',table,filter:'user_id=eq.'+student},()=>refresh());channel.subscribe();const timer=setInterval(()=>{if(valid())refresh()},15000);const cleanup=()=>{clearInterval(timer);context.client.removeChannel(channel);observer.disconnect();panel.remove();window.removeEventListener('mova-nika-account-change',cleanup);};const observer=new MutationObserver(()=>{if(!valid())cleanup()});observer.observe(panel,{attributes:true,attributeFilter:['class']});window.addEventListener('mova-nika-account-change',cleanup);refresh();
};
let ownerProgressRun=0,ownerProgressTimer=null;
async function ownerProgress(target=null,student=null){
if(ownerProgressTimer){ownerProgressTimer();ownerProgressTimer=null;}
const root=target instanceof HTMLElement?target:document.getElementById('owner-progress-data'),uid=context.currentUser,run=++ownerProgressRun;
root.textContent='Consultando…';
const valid=()=>run===ownerProgressRun&&uid===context.currentUser&&window.movaStaffRole==='owner';
if(!valid()){root.textContent='Acceso reservado';return;}
const [a,profiles,languages,coursesQuery,enrollmentsQuery,lessonsQuery]=await Promise.all([
 context.client.from('mova_crm_accounts').select('user_id,email'),
 context.client.from('profiles').select('id,full_name'),
 context.client.from('mova_course_access').select('user_id,language'),
 context.client.from('courses').select('id,title,language,level,total_days,published').eq('published',true),
 context.client.from('mova_enrollments').select('user_id,course_id'),
 context.client.from('mova_language_lessons').select('course_id,day,content').order('course_id').order('day').range(0,999)
]);
if(!valid())return;root.replaceChildren();if(a.error){root.textContent='No se pudieron cargar los alumnos';return;}
const courseCatalog=coursesQuery.error?[]:(coursesQuery.data||[]);
const enrollmentRows=enrollmentsQuery.error?[]:(enrollmentsQuery.data||[]);
const lessonCatalog=lessonsQuery.error?[]:(lessonsQuery.data||[]);
const catalogWarning=coursesQuery.error||lessonsQuery.error;
const el=(tag,t,p)=>{const x=document.createElement(tag);x.textContent=t||'';p.append(x);return x};
const search=el('input','',root);search.hidden=!!student;search.placeholder='Buscar alumno';search.style.cssText='width:100%;padding:12px;margin:12px 0;border-radius:12px';
const filter=el('select','',root);filter.hidden=!!student;for(const [v,t] of [['','Todos los alumnos'],['ru','Aprenden ruso'],['es','Aprenden español']]){const o=el('option',t,filter);o.value=v;}const list=el('div','',root);
const refreshers=[];
const readAllAnswers=async userId=>{
 const rows=[];
 for(let offset=0;;offset+=500){
  const q=await context.client.from('mova_language_answers').select('user_id,course_id,day,task,correct').eq('user_id',userId).order('course_id').order('day').order('task').range(offset,offset+499);
  if(q.error)return {data:null,error:q.error};
  rows.push(...q.data);if(q.data.length<500)return {data:rows,error:null};
 }
};
for(const u of a.data.filter(x=>![uid,'ca96ec25-cec1-46a8-81c0-079b16bfe5a4','4005b095-3761-4ad4-bbea-257d69dd23d1'].includes(x.user_id)&&(!student||x.user_id===student))){
 const name=profiles.data?.find(p=>p.id===u.user_id)?.full_name||u.email;
 const language=languages.data?.find(p=>p.user_id===u.user_id)?.language||'';
 const card=el('article','',list);card.className='op-card';card.dataset.search=(name+' '+u.email).toLowerCase();card.dataset.language=language;
 if(!student){el('h3',name,card);el('p',u.email,card);}
 const status=el('p','Consultando progreso…',card),meter=el('progress','',card);meter.max=100;meter.value=0;meter.hidden=true;meter.setAttribute('aria-label','Progreso ruso');
 const esLabel=el('p','Progreso español',card),esMeter=el('progress','',card);esLabel.hidden=true;esMeter.hidden=true;esMeter.max=100;esMeter.value=0;esMeter.setAttribute('aria-label','Progreso español');
 const otherHost=el('div','',card);otherHost.className='op-course-progress';
 const otherMeters=new Map();
 const portal=el('button','Abrir portal del alumno',card);portal.type='button';portal.hidden=!!student;portal.onclick=()=>window.movaOpenStudentPortal(u.user_id,name);
 const btn=el('button','Ver revisiones y respuestas',card),detail=el('div','',card);detail.hidden=true;
 let progress=null,busy=false;
 const refreshProgress=async()=>{
  if(busy||!valid()||!card.isConnected)return progress;busy=true;
  try{
   const [blocksQuery,sectionsQuery,answersQuery]=await Promise.all([
    context.client.from('mova_completed_blocks').select('user_id,day_number,block_number').eq('user_id',u.user_id).range(0,999),
    context.client.from('mova_section_progress').select('user_id,course_id,day,section_key').eq('user_id',u.user_id).range(0,999),
    readAllAnswers(u.user_id)
   ]);
   if(!valid()||!card.isConnected)return progress;
   if(blocksQuery.error||sectionsQuery.error||answersQuery.error){status.textContent='Progreso no disponible';return progress;}
   const results=teacherCourseProgressForStudent({
    student:{user_id:u.user_id,language},
    courses:courseCatalog,enrollments:enrollmentRows,answers:answersQuery.data||[],
    blocks:blocksQuery.data||[],sections:sectionsQuery.data||[],lessons:lessonCatalog,
    russianProgress:rows=>typeof movaCourseProgress==='function'?movaCourseProgress(k=>{const d=k.includes('nominative')?5:Number(k.match(/day(\d+)/)?.[1]);return JSON.stringify(rows.filter(x=>x.day_number===d).map(x=>x.block_number))}):null,
    universalProgress:(rows,answers)=>window.MovaUniversalEngine?.progress(rows,answers)||null
   });
   const ru=results.find(x=>x.courseId===RUSSIAN_LEGACY_COURSE_ID),es=results.find(x=>x.courseId===SPANISH_LEGACY_COURSE_ID);
   progress=ru?.progress||null;
   meter.hidden=!ru;meter.value=ru?.percent||0;
   esLabel.hidden=!es;esMeter.hidden=!es;esMeter.value=es?.percent||0;
   if(es)esLabel.textContent=es.title+' · '+es.percent+'% · '+es.done+'/'+es.total+' ejercicios';
   status.textContent=results.length
    ?results.map(x=>x.title+': '+x.percent+'%').join(' · ')+(catalogWarning?' · Cursos adicionales parcialmente disponibles':'')
    :'Sin actividad registrada'+(catalogWarning?' · Catálogo de cursos no disponible':'');
   const other=results.filter(x=>x.courseId!==RUSSIAN_LEGACY_COURSE_ID&&x.courseId!==SPANISH_LEGACY_COURSE_ID);
   for(const item of other){
    let entry=otherMeters.get(item.courseId);
    if(!entry){const wrap=el('div','',otherHost);wrap.className='op-course-progress-item';const label=el('p','',wrap),bar=el('progress','',wrap);bar.max=100;bar.value=0;bar.setAttribute('aria-label','Progreso '+item.title);entry={wrap,label,bar};otherMeters.set(item.courseId,entry);}
    entry.wrap.hidden=false;entry.label.textContent=item.title+' · '+item.percent+'% · '+item.done+'/'+item.total+' ejercicios · Secciones '+item.sectionsViewed;entry.bar.value=item.percent;
   }
   for(const [id,entry] of otherMeters)if(!other.some(item=>item.courseId===id))entry.wrap.hidden=true;
   return progress;
  }catch{if(valid())status.textContent='No se pudo consultar el progreso';return progress;}
  finally{busy=false;}
 };
 refreshers.push(refreshProgress);
 btn.onclick=async()=>{detail.hidden=!detail.hidden;if(detail.hidden)return;detail.textContent='Consultando…';const [p,q,sectionQuery]=await Promise.all([Promise.resolve(progress),window.MovaLearningStore.create(context.client).select('drafts','day_number,field_key,value,updated_at').eq('user_id',u.user_id).order('day_number').limit(1000),context.client.from('mova_section_progress').select('course_id,day,section_key,viewed_at').eq('user_id',u.user_id).order('day')]);if(!valid())return;detail.replaceChildren();if(q.error)el('p','Error al cargar respuestas',detail);if(sectionQuery.error)el('p','No se pudo cargar el progreso por secciones.',detail);else{const sectionNames={ru:['Inicio','Palabras','Diálogos','Práctica','Resultados'],es:['Inicio','Palabras','Diálogos','Práctica','Juegos','Audio']};const wrap=el('div','',detail);wrap.style.cssText='padding:10px;border:1px solid #b9e7ee;border-radius:12px;margin:8px 0';el('h4','Progreso por secciones',wrap);for(const [code,id] of [['ru',RUSSIAN_LEGACY_COURSE_ID],['es',SPANISH_LEGACY_COURSE_ID]]){const rows=(sectionQuery.data||[]).filter(x=>x.course_id===id);if(!rows.length)continue;const byDay=new Map();for(const row of rows){if(!byDay.has(row.day))byDay.set(row.day,[]);byDay.get(row.day).push(row.section_key)}const sec=el('details','',wrap);el('summary',(code==='ru'?'Русский':'Español')+' · '+rows.length+' разделов · '+byDay.size+' дней',sec);for(const [day,keys] of byDay){const names=keys.map(k=>sectionNames[code][Number(k)]||('Раздел '+(Number(k)+1))).join(', ');el('p','День '+day+': '+names,sec)}}}for(let d=1;d<=30;d++){const dayRows=(q.data||[]).filter(x=>x.day_number===d),answers=dayRows.filter(x=>!x.field_key.startsWith('context-'));const day=el('details','',detail);const n=p?.counts[d-1],total=p?.totals[d-1];el('summary','Día '+d+' · '+(p?(n>=total?'Completado':n||answers.length?'En progreso':'Sin iniciar')+' · '+n+'/'+total:'Progreso no disponible')+' · '+answers.length+' respuestas',day);for(const x of answers){let context=null;try{context=JSON.parse(dayRows.find(y=>y.field_key==='context-'+x.field_key)?.value||'null')}catch{}el('small',context?.title||'Respuesta guardada · '+x.field_key,day);if(context?.prompt)el('p',context.prompt,day);let value=x.value;try{const parsed=JSON.parse(value);if(parsed&&typeof parsed.value==='string')value=parsed.value}catch{}const answer=el('p',value,day);answer.style.whiteSpace='pre-wrap';}if(!answers.length)el('p','Sin respuestas guardadas',day);
 day.addEventListener('toggle',async()=>{if(!day.open||day.dataset.reviewLoaded||!valid())return;day.dataset.reviewLoaded='1';const box=el('div','',day);box.style.cssText='padding:12px;border:1px solid #a9d8df;border-radius:12px;margin:12px 0';el('h4','Revisión de la lección',box);const msg=el('p','Cargando revisión…',box);const [review,voice]=await Promise.all([window.MovaLearningStore.create(context.client).select('legacyReviews','*').eq('user_id',u.user_id).eq('day_number',d).maybeSingle(),context.client.storage.from('mova-voice').list(u.user_id+'/'+d,{limit:100})]);if(!valid()||!box.isConnected)return;
 if(review.error){msg.textContent='No se pudo cargar la revisión.';}else{msg.textContent='';const state=el('select','',box);state.setAttribute('aria-label','Estado de revisión');for(const [v,t] of [['pending','Pendiente'],['reviewed','Revisado'],['revision','Necesita correcciones']]){const o=el('option',t,state);o.value=v}state.value=review.data?.status||'pending';const score=el('input','',box);score.type='number';score.min='0';score.max='100';score.placeholder='Calificación /100';score.setAttribute('aria-label','Calificación');score.value=review.data?.score??'';const feedback=el('textarea','',box);feedback.placeholder='Comentarios para el alumno';feedback.setAttribute('aria-label','Comentarios');feedback.value=review.data?.feedback||'';for(const f of [state,score,feedback])f.style.cssText='display:block;width:100%;box-sizing:border-box;margin:8px 0';const save=el('button','Guardar revisión',box);save.type='button';save.onclick=async()=>{if(!valid())return;const n=score.value===''?null:Number(score.value);if(n!==null&&(!Number.isInteger(n)||n<0||n>100)){msg.textContent='Calificación entre 0 y 100.';return}save.disabled=true;try{const result=await window.MovaLearningStore.create(context.client).save('legacyReviews',{user_id:u.user_id,day_number:d,status:state.value,score:n,feedback:feedback.value,updated_at:new Date().toISOString()});if(valid())msg.textContent=result.error?'No se pudo guardar.':'Revisión guardada.';}catch(e){if(valid())msg.textContent='Error de conexión.';}finally{save.disabled=false}}}
 el('h4','Respuestas de voz',box);if(voice.error)el('p','No se pudieron cargar las grabaciones.',box);else{const files=(voice.data||[]).filter(f=>f.id);if(!files.length)el('p','Sin grabaciones guardadas.',box);for(const f of files){const row=el('div','',box);el('small',f.name,row);const play=el('button','Escuchar',row);play.type='button';play.onclick=async()=>{if(!valid())return;play.disabled=true;const q=await context.client.storage.from('mova-voice').createSignedUrl(u.user_id+'/'+d+'/'+f.name,60);if(!valid()||!row.isConnected)return;if(q.error){play.textContent='Reintentar';play.disabled=false;return}const audio=el('audio','',row);audio.controls=true;audio.style.maxWidth='100%';audio.src=q.data.signedUrl;play.remove()}}}});}
 };
}
const applyFilter=()=>{for(const c of list.children)c.hidden=!c.dataset.search.includes(search.value.toLowerCase())||!!filter.value&&c.dataset.language!==filter.value;};search.oninput=applyFilter;filter.onchange=applyFilter;
await Promise.all(refreshers.map(refresh=>refresh()));
if(valid()&&root.isConnected&&refreshers.length){
 ownerProgressTimer=startTeacherProgressPolling({
  refresh:()=>Promise.all(refreshers.map(refresh=>refresh())),
  isCurrent:()=>valid()&&root.isConnected,
  isVisible:()=>root.getClientRects().length>0,
  intervalMs:5000
 });
}
}
window.movaRenderStudentProgress=(target,student)=>ownerProgress(target,student);document.getElementById('owner-progress-refresh').onclick=()=>ownerProgress();new MutationObserver(()=>{if(document.getElementById('owner-progress-view').classList.contains('active'))ownerProgress()}).observe(document.getElementById('owner-progress-view'),{attributes:true,attributeFilter:['class']});async function studentProgress(){const el=document.getElementById('student-progress-data');if(!context.currentUser){el.textContent='Inicia sesión.';return}if(window.movaCourseLanguage==='es'&&!window.movaCourseOwner){const uid=context.currentUser,counts=[17,17,17,17,25,30,28,28,26,30,30,30,30,30,30,30,30,30,68,30,30,38,34,34,34,34,56,20,16,38];let records=[];for(let offset=0;;offset+=500){const q=await window.MovaLearningStore.create(context.client).select('answers','day,task,correct').eq('user_id',uid).eq('course_id','cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb').order('day').order('task').range(offset,offset+499);if(uid!==context.currentUser)return;if(q.error){el.textContent='No se pudo cargar el progreso.';return}records.push(...q.data);if(q.data.length<500)break}const keys=new Set(records.filter(x=>x.correct).map(x=>x.day+':'+x.task));const total=counts.reduce((a,n,i)=>a+n*(i===29?1:6),0);let correct=0,finished=0;const progress=counts.map((n,i)=>{let done=0;for(let b=0;b<n;b++){let good=0;for(let j=0;j<(i===29?1:6);j++){if(keys.has((i+1)+':'+(j===0?b:1000+b*6+j))){good++;correct++}}if(good===(i===29?1:6))done++}if(done===n)finished++;return done});if(uid!==context.currentUser)return;el.textContent='Español en 30 días · '+finished+'/30 lecciones · '+Math.round(correct/total*100)+'%';const list=document.createElement('div');el.append(list);const q=await window.MovaLearningStore.create(context.client).select('reviews','day,score,feedback,oral_pass').eq('user_id',uid).eq('course_id','cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb');if(uid!==context.currentUser)return;for(let i=0;i<30;i++){const row=document.createElement('p');const rev=q.data?.find(x=>x.day===i+1);row.textContent='Día '+(i+1)+' · '+progress[i]+'/'+counts[i]+(rev?' · '+(rev.score??'—')+'/100 · '+rev.feedback:'');list.append(row)}return}if(typeof movaCourseProgress!=='function'){el.textContent='Progreso no disponible.';return}const p=movaCourseProgress(k=>localStorage.getItem(k));const completed=p.counts.filter((n,i)=>n>=p.totals[i]).length;el.textContent='Ruso desde cero · '+completed+' de 30 lecciones completadas · '+(30-completed)+' pendientes · '+p.percent+'% de ejercicios completados.';const uid=context.currentUser;const q=await window.MovaLearningStore.create(context.client).select('legacyReviews','day_number,status,score,feedback').eq('user_id',uid).order('day_number');if(uid!==context.currentUser||q.error||!document.getElementById('student-progress-view').classList.contains('active'))return;const previous=el.querySelector('.mova-student-reviews');previous?.remove();const panel=document.createElement('div');panel.className='mova-student-reviews';el.append(panel);for(const r of q.data||[]){const p=document.createElement('p');p.textContent='Día '+r.day_number+' · '+({pending:'Pendiente',reviewed:'Revisado',revision:'Necesita correcciones'}[r.status]||r.status)+(r.score===null?'':' · '+r.score+'/100')+(r.feedback?' — '+r.feedback:'');panel.append(p);}}
new MutationObserver(studentProgress).observe(document.getElementById('student-progress-view'),{attributes:true,attributeFilter:['class']});

return {refreshStaffRole,ownerProgress,studentProgress};
}
