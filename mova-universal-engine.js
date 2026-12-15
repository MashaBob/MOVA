/* Stable versioned contract for imported courses. Existing lesson/task indexes are immutable. */
(()=>{
'use strict';
const FORMAT='mova-universal-v1';
const str=(v,max=10000)=>typeof v==='string'&&!!v.trim()&&v.length<=max;
const fail=(msg)=>{throw Error(msg)};
function validate(raw){
 if(!raw||!str(raw.title,160)||!str(raw.language,12)||!Array.isArray(raw.lessons)||raw.lessons.length<1||raw.lessons.length>120)fail('Título, idioma y 1–120 lecciones requeridos');
 if(raw.format!==undefined&&raw.format!==FORMAT)fail('Formato de curso no compatible');
 for(const [i,l] of raw.lessons.entries()){
  if(!l||!str(l.title,160)||!Array.isArray(l.exercises)||!l.exercises.length||l.exercises.length>200)fail('Lección '+(i+1)+': título y ejercicios requeridos');
  if(l.format!==undefined&&l.format!==FORMAT)fail('Formato de lección no compatible');
  if(l.section!==undefined&&!str(l.section,160))fail('Nombre de sección inválido');
  if(l.media!==undefined&&(!Array.isArray(l.media)||l.media.length>100||l.media.some(m=>!m||!['image','video','audio','pdf'].includes(m.kind)||!str(m.url,2048)||!/^https:\/\//i.test(m.url)||typeof m.caption!=='string'||m.caption.length>1000)))fail('Material multimedia inválido: usa URL HTTPS');
  if(l.grammar!==undefined&&!str(l.grammar))fail('Gramática inválida');
  if(l.vocabulary!==undefined&&(!Array.isArray(l.vocabulary)||l.vocabulary.some(v=>!Array.isArray(v)||!str(v[0])||!str(v[1]))))fail('Vocabulario inválido');
  if(l.dialogues!==undefined&&(!Array.isArray(l.dialogues)||l.dialogues.some(d=>!Array.isArray(d)||!d.length||d.some(v=>!Array.isArray(v)||!str(v[0])||!str(v[1])))))fail('Diálogos inválidos');
  if(l.nika!==undefined&&(!l.nika||!str(l.nika.instructions)||!str(l.nika.firstPrompt)))fail('Instrucciones NIKA inválidas');
  if(l.layout!==undefined){const expected=[...(l.grammar?['grammar:0']:[]),...(l.vocabulary?.length?['vocabulary:0']:[]),...(l.dialogues||[]).map((_,i)=>'dialogues:'+i),...(l.media||[]).map((_,i)=>'media:'+i),...l.exercises.map((_,i)=>'exercises:'+i),...(l.nika?['nika:0']:[])];if(!Array.isArray(l.layout)||l.layout.length!==expected.length||new Set(l.layout).size!==expected.length||l.layout.some(k=>!expected.includes(k)))fail('Orden de bloques inválido');}
  for(const x of l.exercises){
   if(!x||!['write','choice','order','memory','matching','flashcards','speech','dictation','recording','free-writing','dialogue-mission','maze','letters','gap','listen-letters','image-choice','word-search','correction'].includes(x.kind)||!str(x.prompt)||!str(x.answer))fail('Ejercicio inválido en lección '+(i+1));
   if(['letters','listen-letters'].includes(x.kind)&&(!/^[\p{L}\p{M}]+$/u.test(x.answer)||Array.from(x.answer).length>32))fail('Palabra inválida para ordenar letras');
   if(x.kind==='listen-letters'&&(!x.stimulus||!['tts','audio'].includes(x.stimulus.kind)))fail('Se requiere audio');
   if(x.kind==='image-choice'&&(!Array.isArray(x.images)||x.images.length<2||x.images.length>12||x.images.some(p=>!p||!str(p.label,500)||!str(p.url,2048)||!/^https:\/\//i.test(p.url))||new Set(x.images.map(p=>p.label)).size!==x.images.length||!x.images.some(p=>p.label===x.answer)))fail('Opciones visuales inválidas');
   if(x.kind==='word-search'&&(x.answer!=='completed'||!Array.isArray(x.words)||x.words.length<2||x.words.length>8||x.words.some(w=>typeof w!=='string'||!/^\p{L}{3,9}$/u.test(w))||new Set(x.words.map(w=>w.toLowerCase())).size!==x.words.length))fail('Sopa de letras inválida');
   if(x.cardImages!==undefined&&(x.kind!=='flashcards'||!Array.isArray(x.cardImages)||x.cardImages.length!==x.pairs?.length||x.cardImages.some(url=>url!==null&&(!str(url,2048)||!/^https:\/\//i.test(url)))))fail('Imágenes de tarjetas inválidas');
   if(x.kind==='gap'&&!x.prompt.includes('___'))fail('Completa el espacio marcado con ___');
   if(x.kind==='dictation'&&(!x.stimulus||!['tts','audio'].includes(x.stimulus.kind)))fail('El dictado requiere audio');
   if(x.kind==='recording'&&(x.answer!=='completed'||!Array.isArray(x.prompts)||!x.prompts.length||x.prompts.length>30||x.prompts.some(p=>!str(p))))fail('Grabación inválida');
   if(x.kind==='free-writing'&&x.answer!=='completed')fail('Respuesta libre inválida');
   if(x.kind==='dialogue-mission'&&(x.answer!=='completed'||!Array.isArray(x.steps)||!x.steps.length||x.steps.length>30||x.steps.some(s=>!s||!str(s.prompt)||!str(s.answer)||!Array.isArray(s.options)||s.options.some(o=>!str(o))||new Set(s.options).size<2||!s.options.includes(s.answer))))fail('Misión de diálogo inválida');
   if(x.kind==='maze'){const g=x.grid;if(x.answer!=='completed'||!Array.isArray(g)||g.length<2||g.length>20||!Array.isArray(g[0])||g[0].length<2||g[0].length>20||g.some(r=>!Array.isArray(r)||r.length!==g[0].length||r.some(c=>!['wall','path','start','finish'].includes(c)))||g.flat().filter(c=>c==='start').length!==1||g.flat().filter(c=>c==='finish').length!==1)fail('Laberinto inválido');const start=g.flat().indexOf('start'),w=g[0].length,seen=new Set([start]),queue=[start];while(queue.length){const p=queue.shift(),r=Math.floor(p/w),c=p%w;for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const y=r+dr,z=c+dc,k=y*w+z;if(y>=0&&y<g.length&&z>=0&&z<w&&g[y][z]!=='wall'&&!seen.has(k)){seen.add(k);queue.push(k)}}}if(!seen.has(g.flat().indexOf('finish')))fail('Laberinto sin salida');}
   if(x.explanation!==undefined&&!str(x.explanation,4000))fail('Explicación inválida');
   if(x.stimulus!==undefined&&(!x.stimulus||!['tts','text','audio','image'].includes(x.stimulus.kind)||!str(x.stimulus.value)||(['audio','image'].includes(x.stimulus.kind)&&(!/^https:\/\//i.test(x.stimulus.value)||x.stimulus.value.length>2048))))fail('Material del ejercicio inválido');
   if(['memory','matching','flashcards'].includes(x.kind)&&(x.answer!=='completed'||!Array.isArray(x.pairs)||x.pairs.length<2||x.pairs.length>30||x.pairs.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!str(v,500)))||(x.kind==='memory'?new Set(x.pairs.flat()).size!==x.pairs.length*2:x.kind==='matching'&&(new Set(x.pairs.map(p=>p[0])).size!==x.pairs.length||new Set(x.pairs.map(p=>p[1])).size!==x.pairs.length))))fail('La actividad requiere 2–30 pares válidos; evita duplicados en juegos de pares');
   if(x.kind==='choice'&&(!Array.isArray(x.options)||x.options.some(v=>!str(v))||new Set(x.options).size<2||!x.options.includes(x.answer)))fail('Opciones inválidas');
   if(x.kind==='order'&&(!Array.isArray(x.words)||x.words.some(v=>!str(v))||x.words.join(' ')!==x.answer))fail('Orden de palabras inválido');
  }
 }
 return raw;
}
// Strict authoring gate for new adult courses; existing course IDs remain readable.
const SECTION_ORDER=Object.freeze(['intro','grammar','flashcards','games','dialogues','audio','practice','nika','results','homework']);
function validateNewCourse(raw){
 validate(raw);
 for(const [i,l] of raw.lessons.entries()){
  const need=(ok,name)=>{if(!ok)fail('Lección '+(i+1)+': falta '+name)};
  need(str(l.objective,2000),'objetivo');
  need(l.media?.some(m=>m.kind==='image'),'imagen');
  need(str(l.grammar),'gramática');
  need(l.vocabulary?.length>=2,'vocabulario');
  need(l.dialogues?.length>=1,'diálogos');
  need(l.exercises.some(x=>x.kind==='flashcards'),'tarjetas');
  need(l.exercises.some(x=>['memory','matching','word-search','maze'].includes(x.kind)),'juegos');
  need(l.exercises.some(x=>['tts','audio'].includes(x.stimulus?.kind)),'comprensión auditiva');
  need(new Set(l.exercises.filter(x=>!['flashcards','memory','matching','word-search','maze'].includes(x.kind)).map(x=>x.kind)).size>=3,'práctica variada');
  need(l.nika&&l.exercises.some(x=>x.kind==='dialogue-mission'),'misión conversacional y alternativa escrita');
  need(str(l.homework,10000),'tarea');
 }
 return raw;
}
function validateRows(course,rows){
 if(!Array.isArray(rows)||rows.length!==course.total_days||rows.some((r,i)=>r.day!==i+1||r.content?.format!==FORMAT))fail('Curso incompleto o numeración de lecciones inválida');
 validate({title:course.title,language:course.language,lessons:rows.map(x=>x.content)});
 return rows;
}
// Keep the original numeric index for existing imported courses.
function taskIdentity(day,index){
 if(!Number.isInteger(day)||day<1||!Number.isSafeInteger(index)||index<0)fail('Identidad de ejercicio inválida');
 return day+':'+index;
}
function progress(rows,answers){
 let done=0,total=0,next=null;
 for(const row of rows){let count=0;const size=row.content.exercises.length;for(let i=0;i<size;i++)if(answers.get(taskIdentity(row.day,i))?.correct===true)count++;done+=count;total+=size;if(count<size&&next===null)next=row.day}
 return {done,total,percent:total?Math.round(done*100/total):0,next:next??rows.at(-1)?.day??1,finished:total>0&&done===total};
}
function canOpen(day,rows,answers,preview=false){return Number.isInteger(day)&&rows.some(r=>r.day===day)}
function locale(language){return language==='es'?'es-MX':language==='ru'?'ru-RU':language}
function summarize(raw){const p=validate(raw);return {lessons:p.lessons.length,exercises:p.lessons.reduce((n,l)=>n+l.exercises.length,0),words:p.lessons.reduce((n,l)=>n+(l.vocabulary?.length||0),0),dialogues:p.lessons.reduce((n,l)=>n+(l.dialogues?.length||0),0)}}
window.MovaUniversalEngine=Object.freeze({FORMAT,SECTION_ORDER,validateNewCourse,validate,validateRows,taskIdentity,progress,canOpen,locale,summarize});
})();