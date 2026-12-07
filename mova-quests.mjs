/* Seasonal quests, independent of lesson progress. First edition: Spanish A1–A2. */
const rooms=[
 {name:'Salón',icon:'🎄',scene:'El árbol está decorado, pero falta la estrella. Encuentra la primera llave.',tasks:[
 ['La estrella está ___ del árbol.','наверху ёлки',['encima','debajo','dentro'],0,'Encima = сверху.'],
 ['En el salón ___ un árbol de Navidad.','Выбери глагол существования.',['hay','son','están'],0,'Hay indica existencia.'],
 ['¿Qué ponemos debajo del árbol?','Что кладут под ёлку?',['Los regalos','Las ventanas','Los zapatos de cocina'],0,'Los regalos = подарки.'],
 ['Ordena: luces / las / encendemos.','Составь предложение.',['Encendemos las luces.','Las encendemos luces.','Luces las encendemos.'],0,'Sujeto implícito + verbo + complemento.']]},
 {name:'Cocina',icon:'🍪',scene:'La receta de la fiesta está incompleta. Ayuda a preparar la cena.',tasks:[
 ['Para beber chocolate caliente necesito…','Что нужно для напитка?',['una taza','una almohada','una llave'],0,'Una taza = чашка.'],
 ['Nosotros ___ galletas.','Preparar, presente.',['preparamos','preparan','preparo'],0,'Nosotros: preparamos.'],
 ['¿Cuántas uvas se comen tradicionalmente en España a medianoche?','Испанская новогодняя традиция.',['Doce','Siete','Veinte'],0,'Doce uvas, una por campanada.'],
 ['El agua está fría; el chocolate está…','Антоним fría.',['caliente','pequeño','vacío'],0,'Caliente = горячий.']]},
 {name:'Biblioteca',icon:'📚',scene:'Hay una carta secreta entre los libros. Descifra sus palabras.',tasks:[
 ['Querida Ana: te deseo un ___ año nuevo.','Пожелание.',['feliz','triste','vieja'],0,'¡Feliz Año Nuevo!'],
 ['Ayer ___ una carta.','Escribir, indefinido, yo.',['escribí','escribe','escribiré'],0,'Ayer escribí.'],
 ['Mañana ___ a mis amigos.','Ir a + infinitivo, yo.',['voy a visitar','va visitar','voy visito'],0,'Voy a visitar = собираюсь посетить.'],
 ['¿Qué significa «medianoche»?','Выбери перевод.',['Полночь','Полдень','Утро'],0,'Medianoche = полночь.']]},
 {name:'Jardín',icon:'⛄',scene:'Las huellas en la nieve conducen a una pista. Sigue las indicaciones.',tasks:[
 ['Gira a la izquierda.','Куда повернуть?',['Налево','Направо','Прямо'],0,'Izquierda = лево.'],
 ['Hace mucho frío. ¿Qué necesitas?','Что надеть?',['Un abrigo','Un bañador','Un ventilador'],0,'Un abrigo = пальто.'],
 ['El muñeco de nieve tiene una zanahoria en la…','Часть тела.',['nariz','rodilla','espalda'],0,'La nariz = нос.'],
 ['Los guantes ___ en el banco.','Местоположение, plural.',['están','son','hay'],0,'Estar indica ubicación.']]},
 {name:'Taller',icon:'🎁',scene:'Los regalos tienen etiquetas mezcladas. Organiza el taller.',tasks:[
 ['Este regalo es ___ mi hermana.','Для кого?',['para','desde','sobre'],0,'Para indica destinatario.'],
 ['Hay dos cajas rojas y tres verdes. ¿Cuántas cajas hay?','Посчитай.',['Cinco','Cuatro','Seis'],0,'Dos + tres = cinco.'],
 ['La caja grande y las cajas…','Согласование.',['grandes','grande','grandos'],0,'Plural: grandes.'],
 ['¿Me puedes ayudar?','Вежливый ответ.',['Claro, con gusto.','No soy una caja.','Mañana es azul.'],0,'Con gusto = с удовольствием.']]},
 {name:'Final',icon:'🔑',scene:'¡Has encontrado las cinco llaves! Abre el cofre y completa la última misión.',tasks:[
 ['Son las doce de la noche. Es…','Время.',['medianoche','mediodía','la mañana'],0,'Son las doce de la noche.'],
 ['¿Qué decimos al empezar el año?','Поздравление.',['¡Feliz Año Nuevo!','¡Buen provecho!','¡Hasta ayer!'],0,'¡Feliz Año Nuevo!'],
 ['Espero que tengas un año maravilloso.','Что выражает фраза?',['Un deseo','Una dirección','Un precio'],0,'Un deseo = пожелание.'],
 ['Elige la despedida adecuada.','До скорой встречи!',['¡Hasta pronto!','¡Cuánto cuesta!','¡Dónde está!'],0,'Hasta pronto = до скорого.']]}
];
const quests=[{id:'navidad-2026-es',title:'El misterio de la Navidad',subtitle:'Новогоднее приключение · Español A1–A2',icon:'🎄',rooms}];
export function installQuests(context){
 const view=document.getElementById('quests-view'),root=document.getElementById('quests-content');if(!view||!root)return;
 let uid=null,quest=null,room=-1,step=0,done=[],feedback='',wrong=false;
 const node=(tag,label,parent,cls)=>{const el=document.createElement(tag);if(label)el.textContent=label;if(cls)el.className=cls;parent.append(el);return el};
 const btn=(parent,label,fn,cls='quest-button')=>{const b=node('button',label,parent,cls);b.type='button';b.onclick=fn;return b};
 const key=()=> 'mova-quest-v1:'+uid+':'+quest.id;
 function load(){try{const n=JSON.parse(localStorage.getItem(key())||'[]');return Array.from({length:quest.rooms.length},(_,i)=>n[i]===true)}catch{return quest.rooms.map(()=>false)}}
 function save(){try{localStorage.setItem(key(),JSON.stringify(done))}catch{feedback='No se pudo guardar el progreso en este dispositivo.'}}
 function active(){return uid&&context.currentUser===uid}
 function catalog(){quest=null;room=-1;render()}
 function open(q){quest=q;done=load();room=-1;feedback='';render()}
 function enter(i){if(!active()||i>0&&!done[i-1])return;room=i;step=0;feedback='';wrong=false;render()}
 function render(){
  root.replaceChildren();if(!active()){node('p','Inicia sesión para jugar.',root);return}
  if(!quest){const grid=node('div','',root,'quest-grid');for(const q of quests){const card=node('article','',grid,'quest-tile');node('span',q.icon,card,'quest-icon');node('h3',q.title,card);node('p',q.subtitle,card);btn(card,'Entrar a la aventura →',()=>open(q));}node('p','Próximamente: Pascua · Verano · Halloween',root,'quest-note');return}
  btn(root,'← Todas las misiones',catalog,'quest-back');const hero=node('div','',root,'quest-hero');node('h2',quest.icon+' '+quest.title,hero);node('p','Encuentra las llaves y salva la fiesta.',hero);node('p',done.filter(Boolean).length+' / '+quest.rooms.length+' habitaciones completadas',hero);const progress=node('progress','',hero);progress.max=quest.rooms.length;progress.value=done.filter(Boolean).length;
  if(room<0){const map=node('div','',root,'quest-map');quest.rooms.forEach((r,i)=>{const locked=i>0&&!done[i-1];const b=btn(map,r.icon+' '+r.name+' · '+(done[i]?'✓':locked?'🔒':'🔑'),()=>enter(i),'quest-room');b.disabled=locked});if(done.every(Boolean)){node('h3','🏆 ¡Misión cumplida!',root);node('p','Has salvado la Navidad. ¡Feliz Año Nuevo!',root)}node('p','El progreso de esta aventura se guarda en este dispositivo.',root,'quest-note');return}
  const r=quest.rooms[room];btn(root,'← Mapa de habitaciones',()=>{room=-1;render()},'quest-back');const panel=node('article','',root,'quest-scene');node('h3',r.icon+' '+r.name,panel);node('p',r.scene,panel);node('p','Reto '+(step+1)+' / '+r.tasks.length,panel,'quest-note');
  const task=r.tasks[step];node('h3',task[0],panel);node('p',task[1],panel,'quest-note');const choices=task[2].map((label,i)=>({label,i}));const rotation=(room+step)%choices.length;const arranged=choices.slice(rotation).concat(choices.slice(0,rotation));const options=node('div','',panel,'quest-options');
  for(const o of arranged){btn(options,o.label,()=>{if(!active())return;if(o.i!==task[3]){feedback='Inténtalo otra vez. '+task[4];wrong=true;render();return}feedback='¡Correcto! '+task[4];wrong=false;const controls=options.querySelectorAll('button');controls.forEach(b=>b.disabled=true);message.textContent=feedback;message.className='quest-feedback';btn(panel,step+1===r.tasks.length?'Recoger llave 🔑':'Siguiente reto →',()=>{if(!active())return;if(++step>=r.tasks.length){done[room]=true;save();room=-1}feedback='';render()})})}
  const message=node('p',feedback,panel,wrong?'quest-feedback wrong':'quest-feedback');message.setAttribute('aria-live','polite');
 }
 function refresh(){uid=context.currentUser;quest=null;room=-1;render()}
 new MutationObserver(()=>{if(view.classList.contains('active')&&uid!==context.currentUser)refresh()}).observe(view,{attributes:true,attributeFilter:['class']});window.addEventListener('mova-nika-account-change',refresh);refresh();
}
