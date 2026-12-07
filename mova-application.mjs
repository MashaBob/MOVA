import {installLocale} from './mova-interface-locale.mjs?v=1';
import './mova-lesson-world.mjs?v=20';
import {installQuests} from './mova-quests.mjs?v=31';
import {installNikaTutor} from './mova-nika-tutor.mjs?v=1';
import {installAssessment} from './mova-assessment.mjs?v=1';
/** Точка входа приложения: авторизация и подключение модулей. */
import {installAdmin} from './mova-admin.mjs?v=2';
import {installBilling} from './mova-billing.mjs?v=3';
import {installStudentPortal} from './mova-student-portal.mjs?v=6';
import {installLearningSync} from './mova-learning-sync.mjs?v=6';
import {installSpanishCourse} from './mova-spanish-course.mjs?v=21';
import {installUniversalCourses} from './mova-universal-courses.mjs?v=22';

const button=document.getElementById('mova-account-button'),dialog=document.getElementById('mova-account-dialog'),form=document.getElementById('mova-account-form'),status=document.getElementById('mova-account-status'),logout=document.getElementById('mova-account-logout');
let client,currentUser=null;
const context={get client(){return client},get currentUser(){return currentUser},get openSpanish(){return openSpanish},get refreshAdmin(){return refreshAdmin}};
const interfaceLocale=installLocale(context);
const {syncMovaBlocks,connectDrafts}=installLearningSync(context);
installNikaTutor(context);
const certificateCourses={'Español en 30 días':'cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb','Ruso en 30 días':'f2ed520b-e3e5-4401-b695-0e5ac4495eb8'};
window.movaCertificates={async issue({course,score,accountId}){if(!client||!accountId||currentUser!==accountId||window.movaCertificateIdentity?.id!==accountId)throw Error('Sesión cerrada');const courseId=certificateCourses[course];if(!courseId)throw Error('Curso inválido');const find=()=>client.from('mova_certificates').select('*').eq('user_id',accountId).eq('course_id',courseId).maybeSingle();const previous=await find();if(previous.error)throw previous.error;if(currentUser!==accountId)throw Error('Sesión cerrada');if(previous.data)return previous.data;const inserted=await client.from('mova_certificates').insert({user_id:accountId,course_id:courseId,student_name:window.movaCertificateIdentity.name,score}).select('*').single();if(currentUser!==accountId)throw Error('Sesión cerrada');if(inserted.error){if(inserted.error.code==='23505'){const existing=await find();if(existing.error||!existing.data)throw existing.error||Error('Certificado no encontrado');return existing.data}throw inserted.error}return inserted.data}};
function updateRoleLabels(){const owner=!!window.movaCourseOwner;const set=(selector,value)=>{const el=document.querySelector(selector);if(el)el.textContent=value};set('[data-view="assessment"]',owner?'✓ Tareas y evaluaciones de alumnos':'✓ Mis tareas y evaluaciones');set('[data-view="student-certificates"]',owner?'◇ Certificados de alumnos':'◇ Mis certificados');set('#student-certificates-view h2',owner?'Certificados de alumnos':'Mis certificados');set('#student-certificates-view > p',owner?'Consulta y descarga los certificados emitidos a tus alumnos.':'Tus constancias permanecen disponibles aunque termine tu suscripción.');set('#assessment-view > p',owner?'Revisa las tareas de tus alumnos, sus evaluaciones e historial de calificaciones.':'Tareas, revisiones e historial de calificaciones.');}
window.addEventListener('mova-course-access',updateRoleLabels);
updateRoleLabels();
async function showCertificates(){const list=document.getElementById('student-certificates-data'),uid=currentUser;if(!list)return;list.replaceChildren();if(!uid||!client){list.textContent='Inicia sesión.';return}list.textContent='Cargando certificados…';let q=client.from('mova_certificates').select('*').order('issued_at',{ascending:false});if(!window.movaCourseOwner)q=q.eq('user_id',uid);const result=await q;if(currentUser!==uid)return;list.replaceChildren();if(result.error){list.textContent='No se pudieron cargar los certificados.';return}if(!result.data.length){list.textContent=window.movaCourseOwner?'Todavía no se han emitido certificados de alumnos.':'Todavía no hay certificados. Se guardarán aquí al finalizar un curso.';return}const {e,b}=window.MovaLessonCore;for(const record of result.data){const card=e('article','',list);card.className='course-card';const name=Object.keys(certificateCourses).find(k=>certificateCourses[k]===record.course_id)||'MOVA';e('h3',name,card);e('p',record.student_name,card);e('p',record.score+'% · '+new Date(record.issued_at).toLocaleDateString('es-MX'),card);e('small','MOVA · '+record.id,card);e('p','Constancia de curso · autoevaluación',card);b(card,'Descargar PDF',()=>{if(currentUser===uid)window.MovaLessonCore.downloadCertificate(record)})}}
const certificatesPanel=document.getElementById('student-certificates-view');if(certificatesPanel){new MutationObserver(()=>{if(certificatesPanel.classList.contains('active'))showCertificates()}).observe(certificatesPanel,{attributes:true,attributeFilter:['class']});document.getElementById('student-certificates-refresh').onclick=showCertificates;window.addEventListener('mova-course-access',()=>{if(certificatesPanel.classList.contains('active'))showCertificates()});}

const {refreshAdmin}=installAdmin(context);
const {refreshWallet}=installBilling(context);
const {refreshStaffRole,ownerProgress,studentProgress}=installStudentPortal(context);
installAssessment(context);
installQuests(context);
// Preferred language is not an authorization boundary.
window.movaChooseLanguage=async function(language){const uid=currentUser;if(!uid||!['ru','es'].includes(language))throw Error('Idioma no disponible');const q=await client.from('mova_course_access').update({language}).eq('user_id',uid).select('language').single();if(q.error)throw q.error;if(uid!==currentUser)return;await loadCourseAccess(uid);};
document.getElementById('student-language-save').onclick=async()=>{const msg=document.getElementById('student-profile-status');try{await window.movaChooseLanguage(document.getElementById('student-language').value);msg.textContent='Idioma guardado. Puedes cambiarlo cuando quieras.'}catch(e){msg.textContent=e.message||'No se pudo guardar'}};
const nameLabel=document.getElementById('mova-name-label');function openAccount(mode){nameLabel.hidden=mode!=='signup';const lang=document.getElementById('mova-language-label');lang.hidden=mode!=='signup';lang.querySelector('select').required=mode==='signup';nameLabel.querySelector('input').required=mode==='signup'&&!currentUser;form.querySelector('[value=login]').hidden=mode==='signup';form.querySelector('[value=signup]').hidden=mode==='login';dialog.showModal()}button.onclick=()=>openAccount('login');const portal=document.getElementById('living-portal');window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==portal.contentWindow||e.data?.type!=='mova-portal')return;if(!currentUser&&['signup','login'].includes(e.data.mode))openAccount(e.data.mode)});dialog.addEventListener('close',()=>portal.contentWindow?.postMessage('mova-reset',location.origin));
document.getElementById('mova-account-close').onclick=()=>dialog.close();
const {openSpanish,ES_COURSE}=installSpanishCourse(context);
const {openUniversalCourse,importUniversalCourse}=installUniversalCourses(Object.create(context,{spanishCourseId:{value:ES_COURSE}}));

async function loadCourseAccess(uid){if(!uid||uid!==currentUser)return;const [a,b]=await Promise.all([client.from('mova_course_access').select('language').eq('user_id',uid).maybeSingle(),client.from('mova_staff').select('role').eq('user_id',uid).maybeSingle()]);if(uid!==currentUser)return;window.movaCourseLanguage=a.error?null:a.data?.language||null;window.movaCourseOwner=b.data?.role==='owner';window.dispatchEvent(new Event('mova-course-access'));const lang=document.getElementById('student-language');if(lang){lang.value=window.movaCourseLanguage||'';lang.disabled=false;}const save=document.getElementById('student-language-save');if(save)save.hidden=false;}

// Separate CFO workspace; never grants course or owner privileges.
let financeAllowed=false, financeDefaultUser=null;
const financeSwitch=document.createElement('button');
financeSwitch.type='button';financeSwitch.hidden=true;financeSwitch.textContent='Modo financiero';
document.getElementById('role-switch').after(financeSwitch);
const financePortal=document.createElement('dialog');
financePortal.style.cssText='position:fixed;inset:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;border:0;padding:0;overflow:auto;background:linear-gradient(135deg,#faffff,#eafaff);color:var(--ink);font:15px DM Sans,sans-serif';
const financeSections=['Inicio financiero','Ingresos y gastos','Flujo de caja','Analytics','Mercado cripto','Portafolio','Gestión de riesgos','Informes','Mi perfil'];
financePortal.innerHTML='<style>.finance-shell{display:grid;grid-template-columns:255px minmax(0,1fr);min-height:100dvh}.finance-nav{background:linear-gradient(180deg,#043454,#005979);color:#eafcff;padding:28px 18px;display:flex;flex-direction:column;gap:4px}.finance-nav button{border:0;background:transparent;color:#c3edf3;text-align:left;padding:12px;border-radius:7px;cursor:pointer;font:600 14px DM Sans,sans-serif}.finance-nav button[aria-current=true],.finance-nav button:hover{color:white;background:#ffffff20}.finance-main{min-width:0}.finance-main [data-finance-content]{padding:48px clamp(24px,5vw,70px);display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:15px}.finance-main article{background:white;padding:22px;border:1px solid #c8eaf0;border-radius:12px;min-height:120px}.finance-main article h3{font:700 22px Playfair Display,serif}.finance-main article p{color:var(--muted)}@media(max-width:850px){.finance-shell{grid-template-columns:1fr}.finance-nav{flex-direction:row;overflow:auto}.finance-nav button{white-space:nowrap}.finance-main [data-finance-content]{padding:24px 20px}}</style><div class="finance-shell"><nav class="finance-nav"><div class="logo"><span class="globe">◉</span>MOVA</div><p class="school">FINANCE &amp; CAPITAL</p><p>Director financiero · CFO</p>'+financeSections.map((x,i)=>'<button type="button" data-finance-section="'+i+'">'+x+'</button>').join('')+'<button type="button" data-finance-back>← Modo alumno</button></nav><main class="finance-main"><header class="topbar"><div><p>FINANCE &amp; CAPITAL</p><h1 data-finance-title>Inicio financiero</h1></div><div class="top-actions"><button type="button" data-finance-top-back>Modo alumno</button></div></header><div data-finance-content></div></main></div>';
function renderFinanceSection(i){financePortal.querySelector('[data-finance-title]').textContent=financeSections[i];financePortal.querySelectorAll('[data-finance-section]').forEach((b,j)=>b.setAttribute('aria-current',String(i===j)));const target=financePortal.querySelector('[data-finance-content]');target.replaceChildren();const names=i===0?financeSections.slice(1,8):[financeSections[i]];for(const name of names){const article=document.createElement('article');article.className='course-card';const h=document.createElement('h3');h.textContent=name;const p=document.createElement('p');p.textContent='Datos pendientes de conexión';article.append(h,p);target.append(article);}}
async function financeLedger(target,editable=false){const uid=currentUser;target.replaceChildren();const h=document.createElement('h3');h.textContent='Registro financiero y actividad';target.append(h);const report=document.createElement('div');target.append(report);async function refresh(){const [a,b,c]=await Promise.all([client.from('mova_finance_entries').select('*').order('created_at',{ascending:false}),client.from('mova_finance_expenses').select('amount,currency'),client.rpc('mova_finance_summary')]);if(uid!==currentUser||!target.isConnected)return;report.replaceChildren();if(a.error||b.error||c.error){report.textContent='No se pudo cargar el registro completo.';return;}const totals=new Map();function add(currency,kind,amount){const t=totals.get(currency)||{income:0,expense:0};t[kind]+=Number(amount);totals.set(currency,t);}for(const x of a.data)add(x.currency,x.kind,x.amount);for(const x of b.data)add(x.currency,'expense',x.amount);for(const x of c.data)add(x.currency,'income',x.revenue);for(const [currency,t] of totals){const p=document.createElement('p');p.textContent=currency+' · Ingresos '+t.income.toFixed(2)+' · Gastos '+t.expense.toFixed(2)+' · Saldo registrado '+(t.income-t.expense).toFixed(2);report.append(p);}for(const x of a.data){const p=document.createElement('p');p.textContent=x.paid_on+' · '+x.kind+' · '+x.description+' · '+x.currency+' '+x.amount+' · Autor: '+(x.actor==='78aec186-2b96-4023-9552-dd029bf9f000'?'Daniel (CFO)':x.actor)+' · '+new Date(x.created_at).toLocaleString('es-MX');report.append(p);}}if(editable){const f=document.createElement('form');f.innerHTML='<p>Registrar movimiento manual (no duplicar pagos ya registrados)</p><select name="kind"><option value="income">Ingreso</option><option value="expense">Gasto</option></select><input name="description" required maxlength="300" placeholder="Concepto"><input name="amount" type="number" min="0.01" step="0.01" required placeholder="Importe"><select name="currency"><option>USD</option><option>MXN</option><option>EUR</option><option>RUB</option></select><input name="paid_on" type="date" required><button type="submit">Registrar</button><p role="status"></p>';target.append(f);f.onsubmit=async e=>{e.preventDefault();if(uid!==currentUser)return;const button=f.querySelector('button'),status=f.querySelector('[role=status]');button.disabled=true;try{const d=Object.fromEntries(new FormData(f));d.amount=Number(d.amount);const q=await client.from('mova_finance_entries').insert(d);if(q.error)throw q.error;f.reset();status.textContent='Registrado';await refresh();}catch{status.textContent='No se pudo registrar el movimiento.';}finally{button.disabled=false;}};}await refresh();}
async function loadFinanceExpenses(target){const uid=currentUser;target.textContent='Cargando gastos…';try{const q=await client.from('mova_finance_expenses').select('description,category,amount,currency,paid_on,verification').order('created_at');if(uid!==currentUser||!target.isConnected)return;target.replaceChildren();if(q.error)throw q.error;const h=document.createElement('h3');h.textContent='Gastos registrados';target.append(h);const totals=new Map();for(const row of q.data||[]){totals.set(row.currency,(totals.get(row.currency)||0)+Number(row.amount));const p=document.createElement('p');p.textContent=row.description+' · '+row.currency+' '+Number(row.amount).toFixed(2)+' · '+(row.paid_on||'Fecha pendiente')+' · '+(row.verification==='pending_receipt'?'Comprobante pendiente':'Importe informado');target.append(p);}for(const [currency,total] of totals){const p=document.createElement('strong');p.textContent='Total: '+currency+' '+total.toFixed(2);target.append(p);}if(!totals.size)target.append('No hay gastos registrados.');}catch(e){if(uid===currentUser&&target.isConnected)target.textContent='No se pudieron cargar los gastos.';}}
window.addEventListener('mova-course-access',()=>{const target=document.getElementById('owner-finance-expenses');if(!target)return;target.replaceChildren();if(window.movaCourseOwner&&currentUser){const expenses=document.createElement('div'),ledger=document.createElement('div');target.append(expenses,ledger);loadFinanceExpenses(expenses);financeLedger(ledger,true);}});
async function loadFinanceSummary(target){const uid=currentUser;target.textContent='Cargando ingresos registrados…';const q=await client.rpc('mova_finance_summary');if(uid!==currentUser||!target.isConnected)return;target.replaceChildren();if(q.error){target.textContent='No se pudo consultar la información financiera.';return;}const rows=q.data||[];const h=document.createElement('h3');h.textContent='Ingresos registrados por mes';target.append(h);if(!rows.length){const p=document.createElement('p');p.textContent='Todavía no hay pagos registrados. El beneficio neto aún no está conectado.';target.append(p);return;}for(const row of rows){const p=document.createElement('p');p.textContent=row.month+' · '+row.currency+' '+Number(row.revenue).toLocaleString('es-MX',{minimumFractionDigits:2})+' · '+row.payments+' pagos';target.append(p);}}
financePortal.querySelectorAll('[data-finance-section]').forEach((b,i)=>b.onclick=()=>{renderFinanceSection(i);if(i===0||i===1||i===3){const a=document.createElement('article');financePortal.querySelector('[data-finance-content]').prepend(a);loadFinanceSummary(a);const expenses=document.createElement("article");financePortal.querySelector("[data-finance-content]").prepend(expenses);loadFinanceExpenses(expenses);const ledger=document.createElement('article');financePortal.querySelector('[data-finance-content]').prepend(ledger);financeLedger(ledger,i===1);}});renderFinanceSection(0);
financePortal.addEventListener('cancel',e=>e.preventDefault());
document.body.append(financePortal);
financePortal.querySelectorAll('[data-finance-back],[data-finance-top-back]').forEach(b=>b.onclick=()=>financePortal.close());
financeSwitch.onclick=async()=>{const uid=currentUser;const result=await client.auth.getUser();if(uid&&uid===currentUser&&result.data?.user?.id===uid&&result.data.user.app_metadata?.mova_finance_role==='cfo'){financePortal.showModal();financePortal.querySelector('[data-finance-section="0"]').click()}else{financeSwitch.hidden=true;financeAllowed=false;}};
function refreshFinanceRole(user){financeAllowed=!!user&&user.app_metadata?.mova_finance_role==='cfo';financeSwitch.hidden=!financeAllowed;financeSwitch.textContent='Volver al portal financiero';if(!financeAllowed){financeDefaultUser=null;if(financePortal.open)financePortal.close();return;}if(financeDefaultUser!==user.id){financeDefaultUser=user.id;setTimeout(()=>{if(currentUser===user.id&&financeAllowed&&!financePortal.open)financeSwitch.click()},0);}}

function render(session){const user=session?.user;refreshFinanceRole(user);const email=user?.email;const id=user?.id||null;const changed=currentUser!==id;currentUser=id;if(changed){window.movaCourseLanguage=null;window.movaCourseOwner=false;window.dispatchEvent(new Event('mova-course-access'));if(id)setTimeout(()=>loadCourseAccess(id),0);}document.getElementById('student-profile-email').textContent=email||'';document.getElementById('student-language').value=window.movaCourseLanguage||user?.user_metadata?.learning_language||'';document.getElementById('student-profile-status').textContent='';window.movaSetUser(id);interfaceLocale.session(session);if(changed)window.dispatchEvent(new Event('mova-nika-account-change'));if(id&&changed)setTimeout(syncMovaBlocks,0);if(changed)setTimeout(connectDrafts,0);document.body.classList.toggle('mova-authenticated',!!id);button.textContent=email?'Mi cuenta · Sesión activa':'Iniciar sesión';form.hidden=!!email;logout.hidden=!email;status.textContent=email?'Sesión iniciada: '+email:'';const name=String(user?.user_metadata?.name||user?.user_metadata?.full_name||email?.split('@')[0]||'').trim();window.movaCertificateIdentity=id?{id,name:String(user?.user_metadata?.full_name||user?.user_metadata?.name||'').trim()}:null;window.movaGreeting=name?'Hola, '+name:'Hola';const profile=document.querySelector('.profile b');if(profile)profile.textContent=name||'Estudiante';const avatar=document.querySelector('.profile .avatar');if(avatar)avatar.textContent=name.charAt(0).toUpperCase()||'M';if(changed){Object.assign(saved,{progress:0,streak:0});if(id){try{Object.assign(saved,JSON.parse(localStorage.getItem('mova-state')||'{}'))}catch{}save();}show('home');document.getElementById('lesson-content').innerHTML='';}if(id&&document.getElementById('home-view').classList.contains('active'))document.getElementById('page-title').textContent=window.movaGreeting;if(id&&dialog.open)dialog.close();if(!id){window.movaTTSStop?.();document.querySelector('.sidebar')?.classList.remove('open');document.getElementById('mova-menu-backdrop')?.setAttribute('hidden','');}}
let authSubscriptionInstalled=false, authConnectPending;
function authMessage(error){
 const code=error?.code;
 if(code==='invalid_credentials')return 'Correo o contraseña incorrectos.';
 if(code==='refresh_token_not_found'||code==='refresh_token_already_used')return 'Tu sesión ha caducado. Inicia sesión de nuevo.';
 if(error?.status===429)return 'Demasiados intentos. Espera un momento.';
 if(error?.status>=500||error?.name==='AuthRetryableFetchError'||error instanceof TypeError)return 'Conexión temporalmente no disponible. Intenta de nuevo.';
 return 'No se pudo completar la solicitud. Intenta de nuevo.';
}
function connectAuth(){
 if(authConnectPending)return authConnectPending;
 authConnectPending=(async()=>{
  client=await window.MovaBackend.getClient();
  if(!authSubscriptionInstalled){
   client.auth.onAuthStateChange((event,session)=>{
    const id=session?.user?.id||null;
    if(id===currentUser&&['TOKEN_REFRESHED','SIGNED_IN','INITIAL_SESSION'].includes(event)){refreshFinanceRole(session?.user);return;}
    render(session);
   });
   authSubscriptionInstalled=true;
  }
  const {data,error}=await client.auth.getSession();
  if(error)throw error;
  render(data.session);
 })().finally(()=>{authConnectPending=null});
 return authConnectPending;
}
async function recordMovaAuthAttempt({email,successful,error,session}) {
 try {
  const response=await fetch(window.MovaBackend.base+'/functions/v1/mova-auth-monitor',{
   method:'POST',
   headers:{
    'Content-Type':'application/json',
    apikey:window.MovaBackend.key,
    ...(successful&&session?.access_token?{Authorization:'Bearer '+session.access_token}:{})
   },
   body:JSON.stringify({
    email,
    successful,
    error_code:successful?null:(error?.code||error?.name||'AUTH_FAILED'),
    failure_reason:successful?null:(error?.message||'Authentication failed')
   }),
   keepalive:true
  });
  if(!response.ok) console.warn('MOVA auth event was not recorded:',response.status);
 } catch(logError) {
  console.warn('MOVA auth monitor is temporarily unavailable',logError);
 }
}
function showAuthFailure(error){
 status.textContent=authMessage(error);
 const portalStatus=document.getElementById('portal-status');
 if(portalStatus)portalStatus.textContent=status.textContent;
}
connectAuth().catch(showAuthFailure);
window.addEventListener('online',()=>{connectAuth().catch(showAuthFailure)});
form.addEventListener('submit',async e=>{e.preventDefault();if(!client){try{await connectAuth()}catch(err){showAuthFailure(err);return;}}const mode=e.submitter?.value;const fields=new FormData(form);const email=String(fields.get('email')).trim(),password=String(fields.get('password'));const buttons=form.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);status.textContent='Conectando…';try{const result=mode==='signup'?await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname,data:{name:String(fields.get('name')||'').trim(),learning_language:String(fields.get('learning_language')||'')}}}):await client.auth.signInWithPassword({email,password});if(result.error)throw result.error;if(result.data.session)await recordMovaAuthAttempt({email,successful:true,session:result.data.session});if(result.data.session){render(result.data.session);form.reset();}else{status.textContent='Revisa tu correo para confirmar tu cuenta.';form.reset();}}catch(err){if(mode==='login')await recordMovaAuthAttempt({email,successful:false,error:err});status.textContent=authMessage(err);}finally{buttons.forEach(b=>b.disabled=false);}});
logout.onclick=async()=>{if(!client)return;logout.disabled=true;try{const {error}=await client.auth.signOut();if(error)throw error;render(null);dialog.close();location.reload();}catch(err){status.textContent=authMessage(err)}finally{logout.disabled=false}};
