(()=> {
 const root=document.getElementById('mova-guardian-panel');
 if(!root||!window.MovaBackend)return;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=s=>{try{return new Date(s).toLocaleString()}catch{return s}};
 async function load(){
  const status=root.querySelector('[data-guardian-status]');
  const list=root.querySelector('[data-guardian-alerts]');
  status.textContent='Comprobando acceso de propietario…';
  try{
   const session=await window.MovaBackend.getSession();
   if(!session){status.textContent='Inicia sesión con tu cuenta de propietaria.';list.innerHTML='';return;}
   const res=await fetch(window.MovaBackend.base+'/functions/v1/mova-guardian-dashboard',{headers:{apikey:window.MovaBackend.key,Authorization:'Bearer '+session.access_token}});
   const data=await res.json();
   if(!res.ok)throw new Error(res.status===403?'Esta cuenta no tiene permisos de propietaria.':(data.error||'No se pudo cargar Guardian'));
   root.querySelector('[data-guardian-attempts]').textContent=data.attempts_24h;
   root.querySelector('[data-guardian-failures]').textContent=data.failures_24h;
   root.querySelector('[data-guardian-updated]').textContent='Actualizado: '+date(data.generated_at);
   if(!data.alerts.length){list.innerHTML='<p class="guardian-empty">No hay alertas registradas todavía.</p>';}
   else list.innerHTML=data.alerts.map(a=>'<article class="guardian-alert"><div><b>'+esc(a.alert_type==='email_burst'?'Varios fallos de una cuenta':'Pico global de fallos')+'</b><small>'+esc(date(a.first_seen_at))+'</small></div><strong>'+esc(a.failure_count)+' intentos</strong><p>'+(a.email?'Cuenta: '+esc(a.email):'Actividad acumulada en la plataforma')+'</p><small>Estado: '+esc(a.status)+'</small></article>').join('');
   status.textContent='Protección conectada. Datos cargados desde Supabase.';
  }catch(e){status.textContent=e.message||'Error al consultar MOVA Guardian';}
 }
 root.querySelector('[data-guardian-refresh]').addEventListener('click',load);
 const panel=document.getElementById('admin-view');
 if(panel){new MutationObserver(()=>{if(panel.classList.contains('active'))load()}).observe(panel,{attributes:true,attributeFilter:['class']});}
 window.addEventListener('mova-course-access',()=>{if(panel?.classList.contains('active'))load()});
 load();
})();