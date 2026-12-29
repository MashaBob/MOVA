// Preview navigation for the Spain Spanish B1 pilot. Internal lesson numbers remain storage identities.
export const B1_MODULES=Object.freeze([
 {id:'identidad-experiencias',title:'Identidad y experiencias',description:'Biografía, personalidad, hábitos, infancia, experiencias, recuerdos y narración.',days:[1,2,3,4,5,6,7,8,9,10]},
 {id:'vida-cotidiana',title:'Vida cotidiana y decisiones',description:'Vivienda, vecindario, empleo, estudios, salud, farmacia, cocina, restaurante y consumo.',days:[11,12,13,14,20,21,22,23,24]},
 {id:'planes-deseos',title:'Planes, hipótesis y deseos',description:'Repaso de pasados, proyectos, probabilidad, hipótesis, consejos, relaciones, deseos y emociones.',days:[15,16,17,18,19,25,26,27,28,29,30]},
 {id:'comunicacion-pensamiento',title:'Comunicación y pensamiento crítico',description:'Opiniones, debate, redes, tecnología, ecología, noticias, rumores, teléfono y evaluación intermedia.',days:[31,32,33,34,35,40,41,42,43,44,45]},
 {id:'relaciones-cultura',title:'Relaciones y vida social',description:'Eventos, acuerdos, conflictos, relaciones, bienestar, cine, arte, humor y tradiciones.',days:[36,37,38,46,47,48,49,50,51]},
 {id:'espana-contexto',title:'España en contexto',description:'Incidencias de viaje, regiones, expresiones coloquiales y uso de vosotros en España.',days:[39,52,53,54]},
 {id:'comunicacion-formal-dele',title:'Comunicación formal y DELE B1',description:'Correspondencia, reclamaciones y preparación integrada de lectura, escritura, escucha y expresión oral.',days:[55,56,57,58,59,60]}
]);
export function isSpainB1Preview(course,rows){
 return course?.language==='es'&&/españa.*b1|b1.*españa/i.test(String(course.title||''))&&Array.isArray(rows)&&rows.length===60;
}
export function groupB1PreviewLessons(rows){
 if(!Array.isArray(rows)||rows.length!==60||rows.some((row,index)=>row.day!==index+1))throw new Error('El piloto B1 requiere las 60 identidades internas originales.');
 const seen=new Set();
 return B1_MODULES.map(module=>{
  const lessons=module.days.map(day=>rows.find(row=>row.day===day));
  if(lessons.some(row=>!row)||module.days.some(day=>seen.has(day)))throw new Error('Mapa temático B1 incompleto o duplicado.');
  module.days.forEach(day=>seen.add(day));
  return {...module,lessons};
 }).concat(seen.size===60?[]:(()=>{throw new Error('El mapa temático B1 no cubre las 60 lecciones.')})());
}
