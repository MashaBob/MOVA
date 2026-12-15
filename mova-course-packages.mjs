/** Course package validation, draft import and export. */
export function createCoursePackages(context){
function validateCoursePackage(raw){return window.MovaUniversalEngine.validateNewCourse(raw)}
async function importUniversalCourse(raw){
 if(!window.movaCourseOwner||!context.currentUser)throw Error('Solo organizadora');
 const p=validateCoursePackage(raw),uid=context.currentUser,id=crypto.randomUUID();
 const course={id,title:p.title,description:String(p.description||''),language:p.language,level:String(p.level||'A1'),total_days:p.lessons.length,published:false};
 const created=await context.client.from('courses').insert(course);if(created.error)throw created.error;
 if(uid!==context.currentUser)throw Error('Sesión cerrada');
 const rows=p.lessons.map((content,i)=>({course_id:id,day:i+1,content:{...content,format:'mova-universal-v1'}}));
 const result=await context.client.from('mova_language_lessons').insert(rows);if(result.error)throw Error('Curso creado como borrador; lecciones no guardadas: '+result.error.message);
 if(uid!==context.currentUser)throw Error('Sesión cerrada');
 const verify=await context.client.from('mova_language_lessons').select('day').eq('course_id',id);
 if(verify.error||verify.data.length!==rows.length)throw Error('No se pudo verificar la importación; el curso sigue como borrador');
 return id;
}
/** Редактор пакета: предварительная проверка без записи, импорт и экспорт черновиков. */
const template=()=>({format:window.MovaUniversalEngine.FORMAT,title:'Mi curso',language:'es',level:'A1',description:'',lessons:[{title:'Saludos',objective:'Aprender a saludar y despedirse.',homework:'Escribe un diálogo de cuatro frases.',media:[{kind:'image',url:'https://heymova.com/REEMPLAZAR-IMAGEN.jpg',caption:'Sustituye por una imagen real del tema'}],nika:{instructions:'Practica saludos y despedidas.',firstPrompt:'¡Hola! ¿Cómo estás?'},grammar:'Hola es un saludo.',vocabulary:[['Hola','Привет'],['Adiós','Пока']],dialogues:[[['Hola','Привет'],['Buenos días','Доброе утро']]],exercises:[{kind:'flashcards',prompt:'Tarjetas',answer:'completed',pairs:[['Hola','Привет'],['Adiós','Пока']]},{kind:'matching',prompt:'Une las parejas',answer:'completed',pairs:[['Hola','Привет'],['Adiós','Пока']]},{kind:'dictation',prompt:'Escucha y escribe',answer:'Hola',stimulus:{kind:'tts',value:'Hola'}},{kind:'dialogue-mission',prompt:'Saluda',answer:'completed',steps:[{prompt:'¡Hola!',options:['¡Hola!','Gracias'],answer:'¡Hola!'}]},{kind:'choice',prompt:'Elige la traducción de Hola',answer:'Привет',options:['Привет','Пока']},{kind:'write',prompt:'Escribe Hola',answer:'Hola'}]}]});
function downloadPackage(p,name='mova-course'){const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name.replace(/[^a-zA-Z0-9_-]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function readPackage(course){const q=await context.client.from('mova_language_lessons').select('day,content').eq('course_id',course.id).order('day');if(q.error)throw q.error;window.MovaUniversalEngine.validateRows(course,q.data);return {format:window.MovaUniversalEngine.FORMAT,title:course.title,language:course.language,level:course.level,description:course.description||'',lessons:q.data.map(r=>r.content)}}
return { validateCoursePackage, importUniversalCourse, template, downloadPackage, readPackage };
}
