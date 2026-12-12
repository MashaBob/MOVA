export function installCourseAccess(context){
 let generation=0,timer;
 const notice=()=>{let el=document.getElementById('mova-renewal-notice');if(!el){el=document.createElement('section');el.id='mova-renewal-notice';el.setAttribute('role','alert');el.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);width:min(90vw,560px);z-index:1000;padding:16px;background:#fff3e8;color:#762b12;border:1px solid #e5a06d;border-radius:16px;box-shadow:0 4px 18px #0002';const p=document.createElement('p');p.textContent='Tu acceso ha vencido. Tu progreso está guardado. Activa tu suscripción para continuar.';const b=document.createElement('button');b.textContent='Activar mi suscripción';b.onclick=()=>document.getElementById('mova-subscription-nav')?.click();el.append(p,b);document.body.append(el);}return el;};
 async function refresh(){
 const run=++generation,uid=context.currentUser;clearTimeout(timer);
 if(!uid){window.movaCourseAllowed=false;document.getElementById('mova-renewal-notice')?.remove();return false;}
 const [staff,m,w]=await Promise.all([context.client.from('mova_staff').select('role').eq('user_id',uid).maybeSingle(),context.client.from('mova_student_memberships').select('active,access_type,subscription_until').eq('user_id',uid).maybeSingle(),context.client.from('mova_nika_wallets').select('period_end').eq('user_id',uid).maybeSingle()]);
 if(run!==generation||uid!==context.currentUser)return false;
 const privileged=['owner','teacher'].includes(staff.data?.role);
 const end=Date.parse(m.data?.subscription_until||w.data?.period_end);
 const allowed=privileged||(!m.error&&!w.error&&m.data?.active===true&&Number.isFinite(end)&&end>Date.now());
 window.movaCourseAllowed=allowed;
 if(allowed){document.getElementById('mova-renewal-notice')?.remove();if(!privileged)timer=setTimeout(refresh,Math.min(2147483647,Math.max(1000,end-Date.now()+100)));}
 else {notice();if(document.getElementById('lesson-view')?.classList.contains('active'))show('subscription');}
 return allowed;
 }
 window.movaCheckCourseAccess=refresh;
 window.addEventListener('mova-nika-account-change',()=>{window.movaCourseAllowed=false;refresh().catch(()=>{});});
 window.addEventListener('focus',()=>refresh().catch(()=>{}));
 return {refresh};
}
