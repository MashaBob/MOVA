import {mountQuest3D} from './mova-quest-3d.mjs?v=27';
/* Shared first-person lesson simulation. Existing lesson checkpoint remains authoritative. */
const labels={ru:{hotel:'Администратор',cafe:'Официант',airport:'Сотрудник аэропорта',station:'Кассир',city:'Прохожий',shop:'Продавец',pharmacy:'Фармацевт',friends:'Друг',cinema:'Кассир',restaurant:'Официант'},es:{hotel:'Recepcionista',cafe:'Mesero',airport:'Agente de aeropuerto',station:'Taquillero',city:'Transeúnte',shop:'Vendedor',pharmacy:'Farmacéutico',friends:'Amigo',cinema:'Taquillero',restaurant:'Mesero'}};
export function mountLessonWorld(parent,{lang,kind,question,translation,options,correct,onCorrect,isCurrent=()=>parent.isConnected}){
 const ru=lang==='ru',e=(tag,t,p)=>{const n=document.createElement(tag);n.textContent=t||'';p.append(n);return n},b=(p,t,f)=>{const n=e('button',t,p);n.type='button';n.onclick=f;return n};
 const root=e('section','',parent);root.className='mova-life-world';
 const title=labels[lang][kind]||labels[lang].city;const host=e('div','',root);host.className='quest3d-host';const panel=e('div','',root);panel.className='mova-life-dialog';
 const current=()=>root.isConnected&&isCurrent();let opened=false,busy=false,sound=true,dispose=null;
 const toggle=b(root,ru?'🔊 Sonido':'🔊 Звук',()=>{sound=!sound;toggle.textContent=sound?(ru?'🔊 Sonido':'🔊 Звук'):(ru?'🔇 Sonido':'🔇 Звук')});
 function talk(){if(!current()||opened)return;opened=true;panel.replaceChildren();e('h3',title,panel);e('p',question,panel);b(panel,ru?'🔊 Escuchar':'🔊 Прослушать',()=>window.movaTTS?.(question,{lang:ru?'ru-RU':'es-MX'}));const d=e('details','',panel);e('summary',ru?'🌐 Ver traducción':'🌐 Показать перевод',d);e('p',translation,d);const feedback=e('p','',panel);
 const answers=e('div','',panel);for(const [i,v] of options.entries()){const btn=b(answers,v,()=>submit(i));btn.style.cssText='display:block;width:100%;text-align:left;margin:6px 0'}
 const form=e('form','',panel),input=e('input','',form);input.placeholder=ru?'Escribe tu respuesta en ruso':'Напиши ответ по-испански';input.autocomplete='off';const send=e('button',ru?'Enviar':'Отправить',form);send.type='submit';const normal=s=>s.toLowerCase().normalize('NFC').replace(/[.,!?¡¿]/g,'').replace(/ё/g,'е').trim().replace(/\s+/g,' ');form.onsubmit=ev=>{ev.preventDefault();if(normal(input.value)===normal(options[correct]))submit(correct);else feedback.textContent=ru?'Revisa la frase o elige una opción.':'Проверь фразу или выбери вариант.'};
 async function submit(i){if(busy||!current())return;if(i!==correct){feedback.textContent=ru?'Inténtalo otra vez':'Попробуй ещё раз';return}busy=true;feedback.textContent=ru?'✓ Correcto':'✓ Правильно';answers.querySelectorAll('button').forEach(x=>x.disabled=true);send.disabled=true;try{await onCorrect(i)}catch(err){busy=false;send.disabled=false;answers.querySelectorAll('button').forEach(x=>x.disabled=false);feedback.textContent=ru?'No se pudo guardar. Intenta de nuevo.':'Не удалось сохранить. Попробуй снова.'}}
 }
 e('p',ru?'Acércate al personaje y tócalo para conversar.':'Подойди к персонажу и нажми на него, чтобы начать разговор.',panel);
 const objects=[['npc',title,question],['sign',ru?'Información':'Информация',''],['note',ru?'Documento':'Документ',''],['door',ru?'Salida':'Выход','']];
 const observer=new MutationObserver(()=>{if(!current()){observer.disconnect();dispose?.()}});observer.observe(document.body,{childList:true,subtree:true});
 mountQuest3D(host,{room:0,lang,kind:'life-'+kind,objects,onInspect:o=>{if(o[0]==='npc')talk();else if(o[0]==='sign'||o[0]==='note')talk()},isCurrent:current,sound:()=>sound}).then(fn=>{dispose=fn;if(!current())fn()}).catch(()=>{if(current()){host.replaceChildren();e('p',ru?'Vista 3D no disponible.':'3D недоступно.',host);b(host,title,talk)}});
 b(panel,ru?'Hablar con '+title:'Поговорить: '+title,talk);
 return {dispose:()=>{observer.disconnect();dispose?.();root.remove()}};
}

export function mountVoiceWorld(parent,{lang,kind,isCurrent=()=>parent.isConnected,onTalk=()=>{}}){
 const ru=lang==='ru',make=(tag,t,p)=>{const n=document.createElement(tag);n.textContent=t||'';p.append(n);return n};
 const root=make('section','',parent);root.className='mova-life-world';const host=make('div','',root);host.className='quest3d-host';const role=labels[lang]?.[kind]||labels[lang].city;const hint=make('p',ru?'Acércate al personaje y toca para conversar.':'Подойди к персонажу и нажми на него, чтобы начать разговор.',root);const talk=make('button',ru?'🎙 Conversar: '+role:'🎙 Поговорить: '+role,root);talk.type='button';const soundBtn=make('button',ru?'🔊 Ambiente':'🔊 Атмосфера',root);soundBtn.type='button';let sound=true,dispose=null,closed=false;const current=()=>!closed&&root.isConnected&&isCurrent();
 function activate(){if(!current())return; sound=false;soundBtn.textContent=ru?'🔇 Ambiente':'🔇 Атмосфера';hint.textContent=ru?'Usa el micrófono para responder al personaje.':'Используй микрофон, чтобы ответить персонажу.';onTalk()}
 talk.onclick=activate;soundBtn.onclick=()=>{sound=!sound;soundBtn.textContent=(sound?'🔊 ':'🔇 ')+(ru?'Ambiente':'Атмосфера')};
 const objects=[['npc',role,'','npc']];const obs=new MutationObserver(()=>{if(!current())cleanup()});obs.observe(document.body,{childList:true,subtree:true});
 function cleanup(){if(closed)return;closed=true;obs.disconnect();dispose?.()}
 mountQuest3D(host,{room:0,lang,kind:'life-'+kind,objects,onInspect:activate,isCurrent:current,sound:()=>sound}).then(fn=>{dispose=fn;if(!current())fn()}).catch(()=>{if(current()){host.replaceChildren();make('p',ru?'Vista 3D no disponible; puedes conversar.':'3D недоступно; разговор можно продолжить.',host)}});
 return {dispose:cleanup};
}
window.MovaLessonWorld={mount:mountLessonWorld,mountVoice:mountVoiceWorld};
