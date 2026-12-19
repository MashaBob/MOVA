(()=>{'use strict';
let active=null,epoch=0;
const steps=[
 ['[data-view="home"]','Inicio: aquí encuentras tu resumen y puedes continuar estudiando.','Главная: здесь можно продолжить обучение.'],
 ['[data-view="courses"]','Aquí puedes elegir tu curso y empezar una lección.','Здесь можно выбрать курс и начать урок.'],
 ['[data-view="student-progress"]','Consulta tu progreso y continúa donde te quedaste.','Здесь можно посмотреть прогресс и продолжить обучение.'],
 ['[data-view="subscription"]','Aquí puedes consultar tu suscripción y minutos de NIKA.','Здесь можно посмотреть подписку и минуты Ники.'],
 ['[data-view="student-classes"]','Aquí encontrarás tus clases.','Здесь находятся твои занятия.'],
 ['[data-view="quests"]','Completa misiones para practicar.','Выполняй миссии для практики.'],
 ['[data-view="assessment"]','Consulta tus tareas y evaluaciones.','Здесь домашние задания и оценки.'],
 ['[data-view="student-certificates"]','Aquí encontrarás tus certificados.','Здесь находятся твои сертификаты.'],
 ['[data-view="student-profile"]','Aquí puedes consultar tu perfil.','Здесь находится твой профиль.'],
 ['[data-view="student-help"]','Si necesitas ayuda, entra aquí.','Если нужна помощь, нажми сюда.'],
 ['#nika-launch','Pulsa mi icono para conversar conmigo o pedir una traducción.','Нажми на мой значок, чтобы поговорить со мной или попросить перевод.'],
 ['#mova-account-button','Aquí puedes gestionar tu cuenta. ¡Empecemos!','Здесь можно управлять аккаунтом. Начнём!']
];
function stop(){if(active){active.close();active.remove();active=null;}window.speechSynthesis?.cancel();}
async function start(manual=false){
 const run=++epoch;const session=await window.MovaBackend?.getSession();const user=session?.user;
 if(run!==epoch||!user||(!manual&&window.movaCourseOwner)||active)return;
 const key='mova-welcome-v1:'+user.id;
 if(!manual&&(user.user_metadata?.mova_welcome_v1||Date.now()-Date.parse(user.created_at)>7*86400000))return;
 try{if(!manual&&localStorage.getItem(key))return;}catch{}
 const ru=window.movaCourseLanguage==='es',t=(es,r)=>ru?r:es;
 const dialog=document.createElement('dialog');active=dialog;
 dialog.style.cssText='width:min(90vw,420px);border:1px solid #6ad4d4;border-radius:24px;padding:24px;background:#103f58;color:white;box-shadow:0 12px 50px #0005';
 const avatar=document.createElement('div');avatar.textContent='Н';avatar.style.cssText='background:#d5ffff;color:#12667a;border-radius:50%;width:64px;height:64px;display:grid;place-items:center;font-size:32px;margin:auto';
 const title=document.createElement('h2');title.textContent=t('¡Hola! Soy NIKA','Привет! Я Ника');
 const body=document.createElement('p');body.textContent=t('Te mostraré cómo usar MOVA.','Я покажу тебе, как пользоваться MOVA.');
 const counter=document.createElement('p');let i=-1,highlight=null,opened=false;
 const clear=()=>{if(highlight){highlight.style.outline=highlight.dataset.welcomeOutline||'';delete highlight.dataset.welcomeOutline;highlight=null;}};
 const speak=()=>{if(!window.speechSynthesis)return;const synth=window.speechSynthesis;if(synth.speaking)synth.cancel();synth.resume();const u=new SpeechSynthesisUtterance(body.textContent);u.lang=ru?'ru-RU':'es-MX';const voices=synth.getVoices();const voice=voices.find(v=>v.lang===u.lang)||voices.find(v=>v.lang.startsWith(ru?'ru':'es'));if(voice)u.voice=voice;u.volume=1;u.rate=0.95;window.movaWelcomeUtterance=u;u.onstart=()=>{counter.textContent=(i+1)+' / '+steps.length+' · 🔊';};u.onerror=()=>{counter.textContent=t('Audio no disponible. Pulsa Repetir audio.','Звук недоступен. Нажми Повторить.');};synth.speak(u);};
 const finish=async()=>{clear();stop();try{if(!manual)localStorage.setItem(key,'1');}catch{}try{const client=await window.MovaBackend.getClient();const s=await window.MovaBackend.getSession();if(!manual&&s?.user?.id===user.id)await client.auth.updateUser({data:{mova_welcome_v1:true}});}catch{}};
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:12px;margin:5px;border-radius:12px;border:1px solid #7ce4e4;background:#096e83;color:white';b.onclick=fn;return b;};
 const next=button(t('Empezar con audio','Начать с озвучкой'),()=>{if(i>=0&&!opened&&highlight&&steps[i][0].includes('data-view')){opened=true;highlight.click();next.textContent=i===steps.length-1?t('Terminar','Завершить'):t('Siguiente','Далее');return;}clear();opened=false;i++;if(i>=steps.length){finish();return;}const [sel,es,r]=steps[i];body.textContent=t(es,r);counter.textContent=(i+1)+' / '+steps.length;highlight=[...document.querySelectorAll(sel)].find(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');if(sel.includes('data-view')&&!document.querySelector('.sidebar')?.classList.contains('open')&&document.getElementById('mobile-menu')?.getClientRects().length){document.getElementById('mobile-menu').click();highlight=[...document.querySelectorAll(sel)].find(el=>el.getClientRects().length);}if(highlight){highlight.scrollIntoView({block:'nearest'});highlight.dataset.welcomeOutline=highlight.style.outline;highlight.style.outline='3px solid #32e4d7';}next.textContent=sel.includes('data-view')&&highlight?t('Ver sección','Открыть раздел'):i===steps.length-1?t('Terminar','Завершить'):t('Siguiente','Далее');speak();});
 dialog.append(avatar,title,body,counter,next,button(t('Repetir audio','Повторить'),speak),button(t('Omitir','Пропустить'),finish));
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});dialog.addEventListener('close',clear);
 document.body.append(dialog);dialog.show();dialog.style.position='fixed';dialog.style.inset='auto 12px 12px auto';dialog.style.zIndex='2147483646';dialog.style.margin='0';dialog.style.maxHeight='45dvh';dialog.style.overflow='auto';dialog.style.width='min(90vw,340px)';dialog.style.padding='12px';avatar.style.width='32px';avatar.style.height='32px';avatar.style.fontSize='18px';avatar.style.margin='0';title.style.fontSize='16px';title.style.margin='6px 0';body.style.margin='6px 0';dialog.style.maxHeight='32dvh';
}
window.addEventListener('mova-nika-account-change',()=>{epoch++;stop();});
window.addEventListener('mova-course-access',()=>{if(window.movaCourseLanguage)start().catch(()=>{});});
const replay=document.createElement('button');replay.type='button';replay.textContent='NIKA · Guía / Инструкция';replay.className='nav-link';replay.onclick=()=>start(true).catch(()=>{});document.querySelector('[data-view="student-progress"]')?.after(replay);const preview=replay.cloneNode(true);preview.textContent='▶ Probar bienvenida NIKA';preview.onclick=()=>start(true).catch(()=>{});document.getElementById('owner-home-summary')?.append(preview);
const mode=document.createElement('button');mode.type='button';mode.hidden=true;mode.textContent='Modo alumno';document.getElementById('role-switch')?.after(mode);
const style=document.createElement('style');style.textContent='body.mova-student-preview #owner-home-summary,body.mova-student-preview #owner-preview-nav,body.mova-student-preview [data-view="admin"],body.mova-student-preview [data-view="builder"],body.mova-student-preview [data-view="owner-progress"]{display:none!important}body.mova-student-preview [data-view="courses"],body.mova-student-preview [data-view="student-progress"],body.mova-student-preview [data-view="student-profile"],body.mova-student-preview [data-view="student-help"]{display:flex!important}';document.head.append(style);
const previewItems=['courses','subscription','student-progress','student-classes','quests','assessment','student-certificates','student-profile','student-help'];const originalStyles=new Map();function showStudentItems(){for(const name of previewItems){const el=document.querySelector('.sidebar [data-view="'+name+'"]');if(!el)continue;if(!originalStyles.has(el))originalStyles.set(el,el.getAttribute('style'));el.hidden=false;el.style.setProperty('display','flex','important');} }function resetMode(){for(const [el,value] of originalStyles){if(value===null)el.removeAttribute('style');else el.setAttribute('style',value);}originalStyles.clear();document.body.classList.remove('mova-student-preview');mode.textContent='Modo alumno';}
function syncMode(){mode.hidden=!window.movaCourseOwner;if(mode.hidden)resetMode();}
mode.onclick=()=>{if(!window.movaCourseOwner)return;const on=document.body.classList.toggle('mova-student-preview');mode.textContent=on?'Volver a administración':'Modo alumno';document.querySelector('[data-view="home"]')?.click();if(on){showStudentItems();start(true).catch(()=>{});}else resetMode();};
window.addEventListener('mova-course-access',syncMode);window.addEventListener('mova-nika-account-change',()=>{resetMode();mode.hidden=true;});syncMode();
})();