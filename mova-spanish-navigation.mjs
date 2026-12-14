export function createSpanishNavigation({pages,menu,button,day,review,getSelectedPage,setSelectedPage,isPracticeReady,startPractice,onPage=()=>{},userId="student",client=null,studentId=userId,canWrite=true,courseId="cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb"}) {
 const key="mova-section-progress:"+studentId+":es:"+day;
 let viewed={};try{viewed=JSON.parse(localStorage.getItem(key)||"{}")||{}}catch{}
 const wrap=document.createElement("div");wrap.style.cssText="width:100%;padding:12px 14px;margin:8px 0 12px;border:1px solid #b9e7ee;border-radius:14px;background:#f5fcfd";
 const label=document.createElement("p");label.style.cssText="font-size:13px;font-weight:700;margin:0 0 8px;color:#087fae";wrap.append(label);
 const track=document.createElement("div");track.style.cssText="height:8px;border-radius:20px;background:#d9eff2;overflow:hidden";wrap.append(track);
 const fill=document.createElement("i");fill.style.cssText="display:block;height:100%;width:0;background:linear-gradient(90deg,#087fae,#27c5ce);border-radius:20px;transition:width .25s";track.append(fill);
 menu.before(wrap);
 const titles=["01 · Inicio","02 · Palabras","03 · Diálogos","04 · Práctica","05 · Juegos","06 · Audio","07 · Tarea","08 · Resultados","09 · Misión conversacional"];
 function update(){const total=pages.length,count=pages.filter((_,i)=>viewed[i]).length;label.textContent="Progreso de secciones · "+count+"/"+total+" vistas";fill.style.width=(total?count/total*100:0)+"%";[...menu.querySelectorAll("button")].forEach((b,i)=>{b.textContent=(viewed[i]?"✓ ":"○ ")+(titles[i]||("0"+(i+1)+" · Sección"));b.style.border= viewed[i]?"1px solid #73cdb1":"1px solid #c9e8ef";if(viewed[i]&&i!==getSelectedPage())b.style.background="#e2f8f2";});}
 function page(n) {
  setSelectedPage(n);if(canWrite){viewed[n]=true;try{localStorage.setItem(key,JSON.stringify(viewed))}catch{}}
  window.MovaLessonCore.bindPageNavigation(pages,menu.querySelectorAll("button"),n);
  if(n === 3 && isPracticeReady()) startPractice();
  update();onPage();
  if(canWrite&&client){client.from("mova_section_progress").upsert({user_id:studentId,course_id:courseId,day,section_key:String(n),viewed_at:new Date().toISOString()},{onConflict:"user_id,course_id,day,section_key"}).then(({error})=>{if(error)label.textContent="No se pudo sincronizar; el progreso local sigue guardado.";});}
 }
 titles.slice(0,pages.length).forEach((t,i)=>button(menu,(viewed[i]?"✓ ":"○ ")+t,()=>page(i)));
 page(day === 30 && getSelectedPage() === 0 ? 3 : Math.min(getSelectedPage(),pages.length-1));
 update();
 if(client){client.from("mova_section_progress").select("section_key").eq("user_id",studentId).eq("course_id",courseId).eq("day",day).then(({data,error})=>{if(error)return;for(const row of data||[])viewed[Number(row.section_key)]=true;update();});}
 window.MovaLessonUI?.attach(menu,day,{review,language:"es"});
 return page;
}
