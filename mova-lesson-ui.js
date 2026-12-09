/** Общая навигация урока и режим просмотра. Не изменяет права аккаунта. */
(()=>{
'use strict';
let editing=true;
const bars=new Set();
function refresh(){
 document.body.classList.toggle('mova-edit-mode',window.movaCourseOwner===true&&editing);
 for(const bar of bars){if(!bar.isConnected){bars.delete(bar);continue}const b=bar.querySelector('.mova-mode-toggle');if(b){b.hidden=!window.movaCourseOwner;b.textContent=editing?'Modo profesor · ✎':'Modo alumno';b.setAttribute('aria-pressed',String(editing));}const note=bar.querySelector('.mova-mode-description');if(note)note.textContent=editing?'':'Vista sin controles de edición';}
 if(!editing)document.querySelectorAll('details.mova-inline-edit[open],details.mova-editor-history[open]').forEach(x=>x.open=false);
}
function attach(nav,day,{review=false,language='ru'}={}){
 if(!nav||nav.closest('.mova-lesson-toolbar'))return;
 const bar=document.createElement('div');bar.className='mova-lesson-toolbar';bar.dataset.language=language;
 const top=document.createElement('div');top.className='mova-lesson-toolbar-top';
 const label=document.createElement('strong');label.textContent=(language==='es'?'Урок ':'Día ')+day+' / 30';top.append(label);
 const section=document.createElement('span');section.className='mova-current-section';section.setAttribute('aria-live','polite');top.append(section);
 if(!review&&window.movaCourseOwner){const toggle=document.createElement('button');toggle.type='button';toggle.className='mova-mode-toggle';toggle.onclick=()=>{editing=!editing;refresh()};top.append(toggle)}
 nav.before(bar);bar.append(top,nav);nav.classList.add('mova-lesson-tabs');for(const b of nav.querySelectorAll(':scope > button')){b.style.minHeight='48px';b.style.padding='12px 18px';b.style.fontSize='15px';b.style.borderRadius='12px';b.style.border='1px solid #72c9cf';b.style.position='relative';b.style.fontWeight='600';b.style.boxShadow='0 2px 6px #12394b12';b.style.paddingTop='17px'}bars.add(bar);
 function read(){const buttons=[...nav.querySelectorAll(':scope > button')];const active=buttons.find(b=>b.getAttribute('aria-current')==='step'||b.style.background==='rgb(8, 127, 174)'||b.style.background==='rgb(8, 127, 156)');section.textContent=active?.textContent.replace(/^\s*\d+\s*·\s*/,'')||'';if(active){const left=active.offsetLeft-nav.offsetLeft;if(left<nav.scrollLeft||left+active.offsetWidth>nav.scrollLeft+nav.clientWidth)nav.scrollLeft=Math.max(0,left-12)}}
 const observer=new MutationObserver(()=>{if(!bar.isConnected){observer.disconnect();bars.delete(bar);return}read()});observer.observe(nav,{subtree:true,childList:true,attributes:true,attributeFilter:['style','aria-current']});read();refresh();
}
function setSectionProgress(nav,values){
 const buttons=[...nav.querySelectorAll(':scope > button')];
 buttons.forEach((b,i)=>{
  const value=values[i];if(!Number.isFinite(value))return;
  const p=Math.max(0,Math.min(100,Math.round(value)));
  let line=b.querySelector('.mova-section-progress');
  if(!line){line=document.createElement('span');line.className='mova-section-progress';line.setAttribute('aria-hidden','true');line.style.cssText='position:absolute;top:5px;left:10px;right:10px;height:4px;border-radius:8px;pointer-events:none';b.append(line);}
  line.style.background='linear-gradient(to right,'+(p===100?'#22a66b':'#20b9b5')+' '+p+'%, #dce5e8 '+p+'%)';
  b.title=p+'%';const label=b.textContent.replace(/^✓ /,'');if(p===100&&!b.textContent.startsWith('✓ '))b.prepend(document.createTextNode('✓ '));else if(p!==100&&b.textContent.startsWith('✓ ')&&b.firstChild?.nodeType===3)b.firstChild.textContent=b.firstChild.textContent.replace(/^✓ /,'');b.setAttribute('aria-label',label+' · '+p+'%');
 });
}
function markEditor(box,label){box.classList.add('mova-inline-edit');box.dataset.russianEditor='1';const summary=box.querySelector(':scope > summary');if(summary){summary.setAttribute('aria-label',label);summary.title=label;summary.textContent='✎';const hidden=document.createElement('span');hidden.className='mova-edit-label';hidden.textContent=' '+label;summary.append(hidden)}}
window.addEventListener('mova-course-access',refresh);window.addEventListener('mova-nika-account-change',()=>{editing=true;refresh()});
function dialoguePager(parent,{count,getIndex,setIndex,redraw,onExercises,language='ru'}){
 const es=language==='es',make=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el};
 const area=make('div','mova-dialogue-pager'),status=make('p','mova-dialogue-status');status.setAttribute('aria-live','polite');area.append(status);
 const controls=make('div','mova-dialogue-controls');area.append(controls);
 function button(label,parent,action){const b=make('button');b.type='button';b.textContent=label;b.onclick=action;parent.append(b);return b}
 const prev=button(es?'← Предыдущий':'← Anterior',controls,()=>move(-1)),next=button(es?'Следующий диалог →':'Siguiente diálogo →',controls,()=>move(1));
 function update(){const i=getIndex();status.textContent=es?'Диалог '+(i+1)+' из '+count:'Página '+(i+1)+' de '+count+' · Diálogo';prev.disabled=i<=0;next.disabled=i>=count-1}
 function move(delta){const i=getIndex()+delta;if(i<0||i>=count)return;setIndex(i);redraw();update();window.MovaLessonCore.scrollToExercise(parent)}
 const exit=make('div','mova-dialogue-exit');button(es?'Перейти к упражнениям →':'Ir a ejercicios →',exit,onExercises);area.append(exit);parent.append(area);update();return {update};
}
window.MovaLessonUI=Object.freeze({attach,markEditor,refresh,dialoguePager,setSectionProgress});
})();
