(()=> {
 const root=document.getElementById('mova-health-panel');
 if(!root||!window.MovaBackend)return;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=s=>{try{return new Date(s).toLocaleString()}catch{return s}};
 async function load(){
  const status=root.querySelector('[data-health-status]');
  const list=root.querySelector('[data-health-checks]');
  status.textContent='Comprobando servicios…';
  try{
   const session=await window.MovaBackend.getSession();
   if(!session){status.textContent='Inicia sesión como propietaria.';list.innerHTML='';return;}
   const res=await fetch(window.MovaBackend.base+'/functions/v1/mova-health-monitor',{headers:{apikey:window.MovaBackend.key,Authorization:'Bearer '+session.access_token}});
   const data=await res.json();
   if(!res.ok)throw new Error(res.status===403?'Solo la propietaria puede consultar este panel.':(data.error||'No se pudo consultar MOVA Health'));
   root.querySelector('[data-health-summary]').textContent=data.summary.healthy+' / '+data.summary.checks+' comprobaciones correctas';
   root.querySelector('[data-health-updated]').textContent='Última comprobación: '+date(data.generated_at);
   list.innerHTML=data.checks.map(c=>'<article class="guardian-alert"><div><b>'+esc(c.label)+'</b><strong class="'+(c.ok?'guardian-ok':'guardian-fail')+'">'+(c.ok?'Correcto':'Revisar')+'</strong></div><small>Registros: '+esc(c.count)+'</small>'+(c.error?'<p>'+esc(c.error)+'</p>':'')+'</article>').join('');
   status.textContent=data.overall==='operational'?'Servicios de base de datos operativos.':'Hay servicios que necesitan revisión.';
   status.dataset.state=data.overall;
  }catch(e){status.textContent=e.message||'Error al consultar MOVA Health';}
 }
 root.querySelector('[data-health-refresh]').addEventListener('click',load);
 const panel=document.getElementById('admin-view');
 if(panel){new MutationObserver(()=>{if(panel.classList.contains('active'))load()}).observe(panel,{attributes:true,attributeFilter:['class']});}
 window.addEventListener('mova-course-access',()=>{if(panel?.classList.contains('active'))load()});
 load();
})();