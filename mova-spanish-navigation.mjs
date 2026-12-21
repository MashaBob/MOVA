export function createSpanishNavigation({pages,menu,button,day,review,getSelectedPage,setSelectedPage,isPracticeReady,startPractice,onPage=()=>{},userId="student",client=null,studentId=userId,canWrite=true,courseId="cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb",isCurrent=()=>menu.isConnected!==false}) {
 const core=window.MovaLessonCore;
 const key="mova-section-progress:"+studentId+":es:"+day;
 const progress=core.createSectionProgress(()=>pages.map((_,i)=>i));
 try{const saved=JSON.parse(localStorage.getItem(key)||"{}");progress.merge(Object.keys(saved||{}).filter(k=>saved[k]===true));}catch{}
 const meter=core.createSectionMeter();
 menu.before(meter.root);
 const titles=["01 · Inicio","02 · Palabras","03 · Diálogos","04 · Práctica","05 · Juegos","06 · Audio","07 · Tarea","08 · Resultados","09 · Misión conversacional"];
 function update(){meter.update(progress);[...menu.querySelectorAll("button")].forEach((btn,i)=>core.renderSectionButton(btn,{label:titles[i]||("0"+(i+1)+" · Sección"),viewed:progress.has(i),active:i===getSelectedPage()}));}
 function page(n) {
  if(!isCurrent()||!Number.isInteger(n)||n<0||n>=pages.length)return;
  setSelectedPage(n);
  if(canWrite){
   progress.mark(n);
   try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(progress.values().map(k=>[k,true]))))}catch{}
  }
  core.bindPageNavigation(pages,menu.querySelectorAll("button"),n);
  if(n===3&&isPracticeReady())startPractice();
  update();onPage();
  if(canWrite&&client){
   Promise.resolve(core.saveSectionView(client,{userId:studentId,courseId,day,key:n})).then(({error})=>{if(error&&isCurrent())meter.label.textContent="No se pudo sincronizar; el progreso local sigue guardado.";}).catch(()=>{if(isCurrent())meter.label.textContent="No se pudo sincronizar; el progreso local sigue guardado.";});
  }
 }
 titles.slice(0,pages.length).forEach((t,i)=>button(menu,t,()=>page(i)));
 page(day===30&&getSelectedPage()===0?3:Math.min(getSelectedPage(),pages.length-1));
 update();onPage();
 if(client){Promise.resolve(core.readSectionViews(client,{userId:studentId,courseId,day})).then(({data,error})=>{if(error||!isCurrent())return;progress.merge((data||[]).map(row=>row.section_key));update();onPage();}).catch(error=>console.warn('MOVA section progress restore',error?.message||error));}
 window.MovaLessonUI?.attach(menu,day,{review,language:"es"});
 return page;
}
