(()=>{'use strict';
const answerSubmitBindings=new WeakMap();
function bindAnswerSubmit(input,action){
 if(answerSubmitBindings.has(input)){answerSubmitBindings.set(input,action);return}
 answerSubmitBindings.set(input,action);
 input.addEventListener('keydown',event=>{if(event.key!=='Enter'||event.isComposing||event.repeat||event.defaultPrevented||input.isConnected===false||input.readOnly||input.disabled)return;event.preventDefault();answerSubmitBindings.get(input)?.()})
}
function e(tag,t,p){const n=document.createElement(tag);n.textContent=t||'';p?.append(n);return n}function b(p,t,f){const n=e('button',t,p);n.type='button';n.onclick=f;if(/^(Comprobar|Проверить|Verificar)$/i.test(t)){n.classList.add('mova-primary-action');const input=n.previousElementSibling;if(input?.tagName==='INPUT'&&!input.readOnly){bindAnswerSubmit(input,()=>n.click())}}return n}function answerCard(p,v,fn,correct){const n=b(p,v,()=>{p.querySelectorAll('.mova-answer-card').forEach(x=>delete x.dataset.state);n.dataset.state=correct()?'correct':'wrong';fn()});n.className='mova-answer-card';return n}function section(p,t){const n=e('section','',p);n.className='lesson-block';e('h3',t,n);return n}function audio(p,t){b(p,'🔊 Escuchar',()=>{const text=Array.isArray(t)?t.join('\n'):String(t??'').trim();if(!text)return;return window.movaTTS(text,/[А-Яа-яЁё]/.test(text)?{lang:'ru-RU',voice:'nova'}:{})})}const norm=t=>t.toLowerCase().replace(/[.,!?]/g,'').trim().replace(/\s+/g,' ');const russianTotals=Object.freeze([17,17,25,25,25,30,28,40,26,30,30,30,30,30,30,30,30,30,68,30,30,38,34,34,34,34,56,20,16,5]);function russianProgressKey(d){return d===5?'mova-day5-nominative-v4':'mova-day'+d+'-done'+(d>=8?'-v6':d>=6?'-v3':'')}function readCompleted(raw,count){try{const a=typeof raw==='string'?JSON.parse(raw):raw;return Array.isArray(a)?[...new Set(a.filter(n=>Number.isInteger(n)&&n>=0&&n<count))]:[]}catch{return []}}function mergeCompleted(count,...sources){return [...new Set(sources.flatMap(a=>readCompleted(a,count)))]}function persistCompleted({done,count,storageKey,storage=localStorage}){const merged=mergeCompleted(count,[...done],storage.getItem(storageKey));for(const n of merged)done.add(n);storage.setItem(storageKey,JSON.stringify(merged));return merged}function russianCourseProgress(read){const totals=[...russianTotals],counts=totals.map((n,i)=>readCompleted(read(russianProgressKey(i+1)),n).length);return {totals,counts,percent:Math.floor(100*counts.reduce((a,b)=>a+b,0)/totals.reduce((a,b)=>a+b,0))}}function createLessonState({navButtons,progress,done,tasks,stage,storageKey}){
 const day=Number(String(storageKey).match(/day(\d+)/)?.[1])||1;
 const courseId='f2ed520b-e3e5-4401-b695-0e5ac4495eb8';
 const sectionKey='mova-section-progress:ru:'+day;
 const sectionProgress=createSectionProgress(()=>navButtons.map((_,i)=>i));let syncPromise=null;let syncClient=null;let syncUser=null;
 let meter=null;
 function mountSectionMeter(){const nav=navButtons[0]?.parentElement;if(!nav||meter)return;meter=createSectionMeter({heading:'Прогресс разделов · ',suffix:''});nav.before(meter.root)}
 function updateSectionMeter(){mountSectionMeter();if(!meter)return;meter.update(sectionProgress);navButtons.forEach((button,i)=>{if(!button)return;const raw=button.dataset.movaSectionLabel||(button.dataset.movaSectionLabel=button.textContent.replace(/^✓ /,''));const names={'Inicio':'Начало урока','Palabras':'Новые слова','Diálogos':'Диалоги','Práctica':'Практика','Juegos':'Игры','Juegos inmersivos':'Игры MOVA World','Audio':'Аудирование','Tarea':'Домашнее задание','Resultados':'Результаты','Misión conversacional':'Разговорная миссия','Misiones con NIKA':'Разговорная миссия','Repaso':'Повторение','Evaluación':'Проверка знаний','Examen':'Экзамен'};const original=raw.replace(/^(\d+\s*·\s*)(.*)$/,(_,prefix,name)=>prefix+(names[name]||name));renderSectionButton(button,{label:original,viewed:sectionProgress.has(i),active:button.getAttribute('aria-current')==='step',pendingPrefix:false})})}
 function applyViewed(keys){sectionProgress.merge(keys);updateSectionMeter();refreshPracticeBadge()}
 function ensureSync(){if(syncPromise)return syncPromise;syncPromise=(async()=>{try{if(window.movaCourseOwner||!window.MovaBackend?.getClient)return;const client=await window.MovaBackend.getClient();const {data,error}=await client.auth.getSession();if(error||!data.session?.user?.id)return;syncClient=client;syncUser=data.session.user.id;const localKey=sectionKey+':'+syncUser;try{applyViewed(JSON.parse(localStorage.getItem(localKey)||'[]'))}catch{}const result=await readSectionViews(client,{userId:syncUser,courseId,day});if(result.error)return;applyViewed((result.data||[]).map(x=>x.section_key));}catch(error){console.warn('MOVA section progress restore',error?.message||error)}})();return syncPromise}
 function saveViewed(i){if(!Number.isInteger(i)||i<0||i>=navButtons.length)return;sectionProgress.mark(i);updateSectionMeter();const persist=async()=>{await ensureSync();if(!syncClient||!syncUser||window.movaCourseOwner||!stage.isConnected)return;const localKey=sectionKey+':'+syncUser;try{localStorage.setItem(localKey,JSON.stringify(sectionProgress.values()))}catch{}const {error}=await saveSectionView(syncClient,{userId:syncUser,courseId,day,key:i});if(error)console.warn('MOVA section progress save',error.message)};persist()}
 function refreshPracticeBadge(){const button=navButtons.find(tab=>/^(?:\d+\s*·\s*)?Práctica$/i.test((tab.dataset.movaSectionLabel||tab.textContent).replace(/^✓ /,'')));if(!button)return;const complete=tasks.length>0&&Array.from({length:tasks.length},(_,i)=>done.has(i)).every(Boolean);const original=button.textContent.replace(/^✓ /,'');if(complete){button.textContent='✓ '+original;button.style.borderColor='#239b70';if(button.getAttribute('aria-current')!=='step'){button.style.background='#d5f5df';button.style.color='#125c32'}}}
 function addMissingSections(){const nav=navButtons[0]?.parentElement;if(!nav||nav.dataset.movaExtraSections)return;nav.dataset.movaExtraSections='1';const data=window.MovaRussianData?.[day];if(!data||day===30)return;const has=re=>navButtons.some(x=>re.test(x.dataset.movaSectionLabel||x.textContent));const append=(name,render)=>{const index=navButtons.length;navButtons.push(b(nav,String(index+1).padStart(2,'0')+' · '+name,()=>{selectPage(index);clear();render(section(stage,name));}));};if(!has(/Audio|Аудирование/i))append('Аудирование',p=>{e('p','Escucha el audio y escribe lo que oyes en ruso. Después comprueba tu respuesta.',p);const clips=(data.dialogs||[]).map(d=>day===1?d[2]:d).filter(Array.isArray).flatMap(lines=>lines.filter(x=>Array.isArray(x)&&typeof x[0]==='string').map(x=>x[0]));const items=[...new Set([...clips,...(data.words||[]).map(w=>w[0])].filter(x=>typeof x==='string'&&/[А-Яа-яЁё]/.test(x)))].slice(0,17);let results={};try{results=JSON.parse(window.movaGameRead?.('listening-exercises-v1')||'{}')||{}}catch{}const meter=e('p','',p);const refresh=()=>meter.textContent=items.filter((_,i)=>results[i]?.correct).length+' / '+items.length+' correctas';refresh();items.forEach((clip,i)=>{const card=section(p,'Ejercicio '+(i+1));audio(card,clip);
 const normalize=x=>norm(x.replace(/ё/g,'е').replace(/[«»—–:;"]/g,' '));
 function save(row){
  if(window.movaCourseOwner||!card.isConnected)return;
  results[i]=row;
  window.movaGameSave?.('listening-exercises-v1',results);
  refresh();
 }
 renderListeningQuestion({
  parent:card,expected:clip,normalize,previous:results[i],readOnly:!!window.movaCourseOwner,
  labels:{placeholder:'Escribe en ruso',success:'✓ Correcto',failure:'Escucha otra vez e inténtalo de nuevo.'},
  onDraft:save,onResult:save
 });
 const details=e('details','',card);e('summary','Ver transcripción',details);e('p',clip,details);});const pairs=[...(data.dialogs||[]).flatMap(d=>day===1?d[2]||[]:d),...(data.words||[])].filter(w=>Array.isArray(w)&&typeof w[0]==='string'&&typeof w[1]==='string'&&/[А-Яа-яЁё]/.test(w[0])&&/[a-záéíóúñ]/i.test(w[1]));const unique=[...new Map(pairs.map(w=>[w[0],w])).values()];const quiz=section(p,'Comprensión auditiva');e('p','Escucha y elige el significado correcto.',quiz);unique.slice(0,8).forEach(([ru,es],i)=>{const options=[...new Set([es,...unique.filter(w=>w[1]!==es).map(w=>w[1])])].slice(0,3);if(options.length<2)return;const card=section(quiz,'Pregunta '+(i+1));audio(card,ru);const key='choice-'+i;
 renderListeningQuestion({
  parent:card,options:options.sort((a,b)=>a.localeCompare(b,'es')),expected:es,
  previous:results[key],readOnly:!!window.movaCourseOwner,
  labels:{success:'✓ Correcto',failure:'Escucha otra vez.'},
  onResult(row){
   if(window.movaCourseOwner||!card.isConnected)return;
   results[key]=row;
   window.movaGameSave?.('listening-exercises-v1',results);
  }
 });
 })});
 if(!has(/Tarea|Домашнее задание/i))append('Домашнее задание',p=>{e('p','Составьте пять предложений с новыми словами урока и прочитайте их вслух.',p);e('p',(data.words||[]).slice(0,5).map(w=>w[0]).join(' · '),p);const input=e('textarea','',p);input.placeholder='Ваши предложения';const key='homework-text';try{input.value=JSON.parse(window.movaGameRead?.(key)||'""')||''}catch{}input.addEventListener('input',()=>{if(!window.movaCourseOwner)window.movaGameSave?.(key,input.value)});if(window.movaCourseOwner)input.readOnly=true;});if(!has(/Misiones con NIKA|Misión conversacional|Разговорная миссия/i))append('Разговорная миссия',p=>{e('p','Разыграйте диалог урока: прослушайте реплики, затем ответьте своими словами.',p);const dialog=data.dialogs?.[0];const lines=day===1?dialog?.[2]:dialog;for(const line of lines||[]){if(Array.isArray(line)&&typeof line[0]==='string')audio(p,line[0]);}});}
 function selectPage(i){addMissingSections();if(!window.movaCourseOwner&&!applyingSection&&navButtons[0]?.isConnected&&window.movaGameRead?.('resume-section')!==JSON.stringify(i))window.movaGameSave?.('resume-section',i);navButtons.forEach((button,j)=>{button.style.background=i===j?'#087fae':'';button.style.color=i===j?'white':'';setNavigationCurrent(button,i===j)});if(navButtons[0]?.parentElement)window.MovaLessonUI?.attach(navButtons[0].parentElement,day);saveViewed(i);if(!syncPromise)ensureSync();refreshPracticeBadge()}
 function update(){persistCompleted({done,count:tasks.length,storageKey});const state=createProgressState({count:tasks.length,isComplete:i=>done.has(i)});progress.textContent=state.completedCount()+' / '+tasks.length+' actividades completadas';refreshPracticeBadge()}
 function mark(i){done.add(i);update()}
 function clear(){window.movaTTSStop?.();stage.innerHTML=''}
 let applyingSection=false;function restoreSection(){if(!stage.isConnected){window.removeEventListener('mova-game-restore',restoreSection);return}if(typeof activeDay==='undefined'||activeDay!==day||activeCourse!==0)return;let i;try{i=JSON.parse(window.movaGameRead?.('resume-section')||'null')}catch{return}if(!Number.isInteger(i)||i<0||i>=navButtons.length||navButtons[i].getAttribute('aria-current')==='step')return;applyingSection=true;try{navButtons[i].click()}finally{applyingSection=false}}window.addEventListener('mova-game-restore',restoreSection);
 if(navButtons.length){ensureSync();updateSectionMeter()}
 return {selectPage,update,mark,clear}
}
// One section-progress contract for legacy Russian, Spanish and data-defined courses.
function createSectionProgress(keys){
 const viewed=new Set();
 const available=()=>Array.from(keys());
 const identity=key=>typeof key==='string'||typeof key==='number'?String(key):null;
 const has=key=>viewed.has(identity(key));
 function mark(key){const id=identity(key);if(id===null||!available().some(k=>identity(k)===id))return false;const changed=!viewed.has(id);viewed.add(id);return changed}
 function merge(values){if(Array.isArray(values))for(const value of values)mark(value)}
 function values(){return available().filter(has)}
 function snapshot(){const total=available().length,count=values().length;return {count,total,percent:total?count/total*100:0}}
 return Object.freeze({mark,merge,has,values,snapshot});
}
function createSectionMeter({tag='div',heading='Progreso de secciones · ',suffix=' vistas'}={}){
 const root=e(tag,'');root.className='mova-section-progress';
 root.style.cssText='width:100%;padding:12px 14px;margin:8px 0 12px;border:1px solid #b9e7ee;border-radius:14px;background:#f5fcfd;box-sizing:border-box';
 const label=e('p','',root);label.style.cssText='font-size:13px;font-weight:700;margin:0 0 8px;color:#087fae';label.setAttribute('aria-live','polite');
 const track=e('div','',root);track.style.cssText='height:8px;border-radius:20px;background:#d9eff2;overflow:hidden';
 const fill=e('i','',track);fill.style.cssText='display:block;height:100%;width:0;background:linear-gradient(90deg,#087fae,#27c5ce);border-radius:20px;transition:width .25s';
 function update(progress){const {count,total,percent}=progress.snapshot();label.textContent=heading+count+'/'+total+suffix;fill.style.width=percent+'%'}
 return {root,label,update};
}
function renderSectionButton(button,{label,viewed=false,active=false,pendingPrefix=true}){
 button.textContent=(viewed?'✓ ':pendingPrefix?'○ ':'')+label;
 setNavigationCurrent(button,active);
 button.style.background=active?'#087f9c':viewed?'#e2f8f2':'';
 button.style.color=active?'white':viewed?'#125c32':'';
 button.style.borderColor=active?'#087f9c':viewed?'#73cdb1':'#c9e8ef';
}
function readSectionViews(client,{userId,courseId,day}){
 return client.from('mova_section_progress').select('section_key').eq('user_id',userId).eq('course_id',courseId).eq('day',day);
}
function saveSectionView(client,{userId,courseId,day,key}){
 return client.from('mova_section_progress').upsert({user_id:userId,course_id:courseId,day,section_key:String(key),viewed_at:new Date().toISOString()},{onConflict:'user_id,course_id,day,section_key'});
}
function renderRoundHeader(parent,activity,total,label,round,roundTotal,language='es'){const t=e('p',activity+' / '+total+' · '+label,parent);t.style.cssText='font-size:16px;font-weight:700;color:inherit;margin:0 0 12px';if(roundTotal>1)e('p',(language==='ru'?'Раунд ':'Ronda ')+round+' / '+roundTotal,parent);return t}function setNavigationCurrent(button,active){button.setAttribute('aria-current',active?'step':'false')}function bindPageNavigation(pages,buttons,index){pages.forEach((p,i)=>p.hidden=i!==index);Array.from(buttons).forEach((b,i)=>{b.style.background=i===index?'#087f9c':'';b.style.color=i===index?'white':'';b.style.fontWeight='700';setNavigationCurrent(b,i===index)})}function roundState({count,rounds,key,read}){const blockDone=i=>Array.from({length:rounds},(_,j)=>key(i,j)).every(k=>read(k)?.correct===true);return {blockDone,...createProgressState({count,isComplete:blockDone})}}
function renderPracticeInput({
 parent,kind,options=[],words=[],previous,readOnly=false,onAnswer,labels={},
 button=b,element=e,shuffle=a=>a,makeChoice=null,configureInput=()=>{},
 advanceOnEnter=true,sortChoices=true,singleWordAsInput=true
}){
 const l={placeholder:'Tu respuesta',check:'Comprobar',reset:'Reiniciar',...labels};
 if(kind==='order'&&words.length===1&&singleWordAsInput)kind='write';
 if(kind==='order'){
  const output=element('p',previous?.answer||'',parent),tiles=element('div','',parent);
  let selected=[];
  const letterMode=labels.letterMode===true||(words.includes(' ')&&words.every(w=>Array.from(w).length===1));
  const join=()=>selected.join(letterMode?'':' ');
  for(const word of shuffle([...words])){
   const tile=button(tiles,word===' '?(labels.space||'Espacio ␣'):word,()=>{
    selected.push(word);
    tile.disabled=true;
    output.textContent=join();
   });
   tile.disabled=readOnly;
  }
  if(!readOnly){
   button(parent,l.reset,()=>{
    selected=[];
    output.textContent='';
    tiles.querySelectorAll('button').forEach(x=>x.disabled=false);
   });
   button(parent,l.check,()=>onAnswer(join(),[...selected]));
  }
  return;
 }
 if(kind==='choice'){
  const values=[...new Set(options)];
  if(sortChoices)values.sort((a,b)=>a.localeCompare(b));
  return values.map(v=>{
   const btn=(makeChoice||button)(parent,v,()=>onAnswer(v));
   btn.disabled=readOnly;
   if(!makeChoice)btn.classList.add('mova-answer-card');
   if(previous?.answer===v){
    btn.style.outline='2px solid #087f9c';
    btn.dataset.state=previous.correct?'correct':'wrong';
   }
   return btn;
  });
 }
 const input=element('input','',parent);
 input.placeholder=l.placeholder;
 input.setAttribute('autocomplete','off');
 input.setAttribute('autocorrect','off');
 input.setAttribute('autocapitalize','off');
 input.setAttribute('spellcheck','false');
 input.value=previous?.answer||'';
 input.readOnly=readOnly;
 input.style.cssText='width:100%;min-height:44px;padding:10px;box-sizing:border-box;font:inherit';
 configureInput(input);
 if(!readOnly){
  const check=button(parent,l.check,()=>onAnswer(input.value));
  check.classList.add('mova-primary-action');
  bindAnswerSubmit(input,()=>{
   const next=advanceOnEnter?parent.querySelector('[data-next-round]'):null;
   if(next&&!next.disabled)next.click();
   else check.click();
  });
 }
 return input;
}
// Dictation and verbatim choices must not inherit practice-only paraphrases.
function matchesAnswer(value,expected,normalize=String){
 const actual=normalize(value);
 return (Array.isArray(expected)?expected:[expected]).some(v=>actual===normalize(v));
}
function renderListeningQuestion({
 parent,options,expected,normalize,labels={},previous,readOnly=false,onDraft,onResult
}){
 const choice=Array.isArray(options);
 const feedback=e('p',previous?.correct?labels.success:'');
 feedback.setAttribute('role','status');
 const controls=renderPracticeInput({
  parent,kind:choice?'choice':'write',options,sortChoices:false,labels,previous,readOnly,advanceOnEnter:false,
  configureInput(input){
   input.type='text';
   // Tablets (including iPad) should accept the attached keyboard without opening a second software keyboard.
   const isTablet=/iPad/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)||(/Android/.test(navigator.userAgent)&&! /Mobile/.test(navigator.userAgent));
   if(isTablet)input.setAttribute('inputmode','none');
   // Keep physical keyboard input inside the answer field; global lesson shortcuts must not intercept letters.
   for(const type of ['keydown','keypress','keyup'])input.addEventListener(type,event=>event.stopPropagation());
   if(!readOnly)input.addEventListener('input',()=>{
    feedback.textContent='';
    onDraft?.({answer:input.value,correct:false});
   });
  },
  onAnswer(answer){
   const correct=matchesAnswer(answer,expected,normalize);
   feedback.textContent=correct?labels.success:labels.failure;
   if(choice)for(const btn of controls){
    btn.style.outline='';
    if(btn.textContent===answer)btn.dataset.state=correct?'correct':'wrong';
    else delete btn.dataset.state;
    btn.disabled=correct;
   }
   onResult?.({answer,correct});
  }
 });
 // Do not summon the mobile software keyboard just because a dictation block was opened.
 // The learner can still tap the field to focus it and type normally.
 if(!choice&&controls?.blur)controls.blur();
 parent.append(feedback);
 return feedback;
}
function scrollToExercise(node){if(!node?.isConnected)return;node.style.scrollMarginTop='max(100px, env(safe-area-inset-top))';requestAnimationFrame(()=>{if(!node.isConnected||node.closest('[hidden]'))return;const header=document.querySelector('.topbar');const offset=header&&['fixed','sticky'].includes(getComputedStyle(header).position)?Math.max(100,header.getBoundingClientRect().bottom+12):100;node.style.scrollMarginTop=offset+'px';node.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'})})}function navigationSnapshot(position,now=()=>new Date().toISOString()){return {...position,saved_at:now()}}function navigationIndex(index,delta,count,{clamp=false}={}){if(!Number.isInteger(index)||!Number.isInteger(delta)||!Number.isInteger(count)||count<=0)return null;const next=index+delta;return clamp?Math.max(0,Math.min(count-1,next)):next>=0&&next<count?next:null}function createGuidedCursor({count,rounds,onChange,onFinish}){let block=0,round=0;function go(i,j=0){block=navigationIndex(i,0,count,{clamp:true})??0;round=navigationIndex(j,0,rounds,{clamp:true})??0;onChange(block,round)}return {go,next(){if(round+1<rounds)go(block,round+1);else if(block+1<count)go(block+1,0);else onFinish()},previous(){if(round>0)go(block,round-1);else if(block>0)go(block-1,rounds-1);else go(0,0)}}}function shuffleItems(items,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}function createGameState({total,initial=0,onProgress=()=>{},onFinish=()=>{}}){let position=Math.min(total,Math.max(0,Number.isInteger(initial)?initial:0));return {get position(){return position},get completed(){return position>=total},advance(){if(position>=total)return false;position++;onProgress(position,total);if(position===total)onFinish(position,total);return true}}}function createSceneState(dialogues,initial={}){const scenes=dialogues.filter(x=>Array.isArray(x)&&x.length>=2);let scene=Math.max(0,Math.min(scenes.length,Number.isInteger(initial.scene)?initial.scene:0)),turn=Math.max(0,Number.isInteger(initial.turn)?initial.turn:0);function normalize(){while(scene<scenes.length&&turn+1>=scenes[scene].length){scene++;turn=0}}normalize();return {scenes,get current(){return scene<scenes.length?{scene,turn,lines:scenes[scene]}:null},get snapshot(){return {scene,turn}},advance(){if(scene>=scenes.length)return false;turn+=2;normalize();return true}}}function evaluateAnswer(value,expected,normalize=norm){const actual=normalize(String(value));const variants=['У меня день рождения в мае','Мой день рождения в мае','В мае у меня день рождения','В мае мой день рождения'].map(normalize);return (Array.isArray(expected)?expected:[expected]).some(answer=>{const target=normalize(String(answer));return actual===target||(variants.includes(target)&&variants.includes(actual))||(['Давай в пятницу','Давайте в пятницу','Встретимся в пятницу','Мы встретимся в пятницу','В пятницу встретимся','В пятницу мы встретимся','Договорились на пятницу'].map(normalize).includes(target)&&['Давай в пятницу','Давайте в пятницу','Встретимся в пятницу','Мы встретимся в пятницу','В пятницу встретимся','В пятницу мы встретимся','Договорились на пятницу'].map(normalize).includes(actual))})}function assessAnswer(value,expected,normalize=norm){return {value:String(value),correct:evaluateAnswer(value,expected,normalize)}}function createAnswerRecord({userId,courseId,day,task,value,correct}){return {user_id:userId,course_id:courseId,day,task,answer:value,correct,updated_at:new Date().toISOString()}}function createAnswerSubmission({normalize=norm,write,readOnly=false,isCurrent=()=>true}){if(typeof write!=='function')throw Error('Missing answer storage adapter');let pending=false;return async function submit(value,expected,context){if(readOnly||pending||!isCurrent())return {status:'ignored'};pending=true;try{const answer=assessAnswer(value,expected,normalize);await write(answer,context);return isCurrent()?{status:'saved',...answer}:{status:'stale'}}catch(error){return {status:'error',error}}finally{pending=false}}}function writeLegacyAnswer({answers,persist,key,index,value,correct}){if(answers){answers[index]={value,correct};persist()}window.movaGameSave?.(key,{value})}
function createProgressState({count,isComplete}){
 function snapshot(){
  let done=0,firstPending=null;
  for(let i=0;i<count;i++){
   if(isComplete(i))done++;
   else if(firstPending===null)firstPending=i;
  }
  const finished=count>0&&done===count;
  const percent=finished?100:count?Math.min(99,Math.round(done*100/count)):0;
  return {done,total:count,firstPending,finished,percent};
 }
 return {snapshot,completedCount:()=>snapshot().done,finished:()=>snapshot().finished,percent:()=>snapshot().percent};
}
function renderLessonResult(node,result,{suffix='',percent=true}={}){
 const {done,total,finished}=result;
 node.textContent=done+' / '+total+(percent?' · '+result.percent+'%':'')+suffix;
 node.setAttribute('role','status');
 node.setAttribute('data-mova-result',finished?'complete':'pending');
 return result;
}
function renderGameResults(parent,artifacts,day,labels){
 parent.replaceChildren();
 const prefix=day+':game:';
 for(const [key,value] of artifacts){
  if(!key.startsWith(prefix))continue;
  const id=key.slice(prefix.length),title=Object.hasOwn(labels,id)?labels[id]:id;
  if(!Number.isFinite(value?.score)||!Number.isFinite(value.total)||value.total<=0)continue;
  e('p',title+' · '+value.score+'/'+value.total,parent);
 }
}
// Cloud drafts are keyed by the original section title and feedback paragraph.
function answerDraftKey(title,paragraph,j){let h=2166136261;for(const c of title)h=Math.imul(h^c.charCodeAt(0),16777619);return 'answer-'+(h>>>0).toString(36)+'-'+paragraph+'-'+j}
function createAnswerChecker({answers,persist,ok,norm,ids,mark,i,success='✓ Correcto',failure='Intenta otra vez.'}){const bindings=new Map(),hintAttempts=new Map();function key(j,f){const section=f.closest('.lesson-block,section');const title=section?.dataset.movaOriginalTitle||section?.querySelector('h3,h2,h4')?.textContent||'';const ps=section?[...section.querySelectorAll('p')]:[];return answerDraftKey(title,ps.indexOf(f),j)}function apply(j,v,a,f,save){const {correct}=assessAnswer(v,a,norm);if(save){writeLegacyAnswer({answers,persist,key:key(j,f),index:j,value:v,correct})}if(!correct)ok.delete(j);if(correct){hintAttempts.delete(j);ok.add(j);f.textContent=success;if(ok.size===ids.length)mark(i)}else {const original=()=>typeof failure==='function'?failure(a):failure;if(!save||typeof activeDay==='undefined'||activeDay===30||typeof activeCourse==='undefined'||activeCourse!==0){f.textContent=save?original():'Intenta otra vez.'}else{const n=(hintAttempts.get(j)||0)+1;hintAttempts.set(j,n);const section=f.closest('.lesson-block,section');const title=section?.querySelector('h3,h2,h4')?.textContent||'';const hints=/escuch|audio|dictado/i.test(title)?['Distingue las sílabas y el acento de la grabación.','Compara los sonidos iniciales y finales.']:/orden|frase|gramática|caso/i.test(title)?['La función de cada palabra determina su forma en la frase.','Comprueba la concordancia, la preposición y la terminación.']:['Identifica el significado que pide la consigna.','Compara la categoría y el contexto de las posibles respuestas.'];f.textContent=n>=3?'Respuesta correcta: '+(Array.isArray(a)?a.join(' / '):a)+'. '+hints[1]:'Pista: '+hints[n-1]}}return correct}function restore(){for(const [j,x] of bindings){if(!x.f.isConnected){bindings.delete(j);continue}try{const row=JSON.parse(window.movaGameRead?.(key(j,x.f))||'null');if(row&&typeof row.value==='string')apply(j,row.value,x.a,x.f,false)}catch{}}}function check(j,v,a,f){bindings.set(j,{a,f});return apply(j,v,a,f,true)}check.bindQuestion=(j,a,f)=>{bindings.set(j,{a,f});queueMicrotask(restore)};window.addEventListener('mova-game-restore',restore);return check}
async function downloadCertificate(record){const ru=record.course_id==='cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb',course=ru?'Español en 30 días':'Ruso en 30 días',score=record.score,name=record.student_name;const canvas=document.createElement('canvas');canvas.width=1684;canvas.height=1190;const ctx=canvas.getContext('2d');if(!ctx)return;ctx.fillStyle='#f4fbfa';ctx.fillRect(0,0,1684,1190);ctx.strokeStyle='#148f94';ctx.lineWidth=5;ctx.strokeRect(45,45,1594,1100);ctx.lineWidth=1;ctx.strokeRect(60,60,1564,1070);ctx.textAlign='center';ctx.fillStyle='#173e49';function line(t,y,size,bold=false){ctx.font=(bold?'bold ':'')+size+'px Arial,sans-serif';while(ctx.measureText(t).width>1450&&size>22){size-=2;ctx.font=(bold?'bold ':'')+size+'px Arial,sans-serif'}ctx.fillText(t,842,y,1450)}line('MOVA',170,80,true);line(ru?'Сертификат об окончании курса':'Certificado de finalización',290,54,true);line(ru?'Награждается':'Otorgado a',380,30);line(name,470,64,true);line(course,580,45);line((ru?'Результат экзамена: ':'Resultado del examen: ')+score+'%',660,35);line(new Date(record.issued_at).toLocaleDateString(ru?'ru-RU':'es-MX'),725,30);line('MOVA · '+record.id,790,22);line(ru?'Автоматическая оценка · не официальная аккредитация':'Autoevaluación del curso · no acreditación oficial',1110,25);try{if(typeof window.qrcode!=='function')throw Error('QR no disponible');const qr=window.qrcode(0,'M');qr.addData('https://heymova.com/verify-certificate.html?id='+encodeURIComponent(record.id));qr.make();const n=qr.getModuleCount(),cell=5,side=(n+8)*cell,x=1425-side/2,y=835;ctx.fillStyle='#fff';ctx.fillRect(x,y,side,side);ctx.fillStyle='#173e49';for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(qr.isDark(row,col))ctx.fillRect(x+(col+4)*cell,y+(row+4)*cell,cell,cell);ctx.font='21px Arial';ctx.fillText(ru?'Проверить подлинность':'Verificar certificado',1425,y+side+24);ctx.save();ctx.translate(120,825);ctx.scale(.82,.82);ctx.translate(-72,-66);ctx.fillStyle='#10264a';ctx.fill(new Path2D('M536,123L526,120L489,123L397,144L393,134L381,125L363,124L340,130L356,97L355,95L334,134L302,156L299,154L303,134L313,112L318,106L347,91L389,76L428,69L437,73L434,80L439,74L438,69L434,67L414,67L369,79L323,100L311,109L282,145L267,160L266,157L270,144L299,80L297,78L213,184L175,192L170,191L173,181L185,161L198,148L211,142L207,142L191,151L181,162L165,194L101,209L78,219L72,224L72,227L85,228L75,225L100,212L161,196L166,197L166,205L171,213L180,214L195,206L217,185L318,164L319,167L309,191L325,163L383,149L391,149L383,167L363,188L325,212L297,221L282,219L279,216L279,209L282,203L300,185L293,189L281,201L277,209L277,217L280,221L288,224L302,223L333,212L366,191L387,169L397,146L473,128L507,123L531,123L533,125L525,131L536,126Z M209,188L187,208L177,212L171,209L169,204L169,196L171,194Z M391,139L392,144L390,146L340,158L326,159L337,136L353,129L362,127L379,128L385,131Z M331,141L320,162L222,183L219,182L243,153L286,94L287,96L267,140L263,162L270,162L300,128L296,143L296,155L299,158L305,157L325,142Z'),'evenodd');ctx.restore();ctx.fillStyle='#173e49';ctx.font='bold 26px Arial';ctx.fillText('María Bobyleva',310,990);ctx.font='21px Arial';ctx.fillText('Fundadora de MOVA Language School',310,1020)}catch(err){alert(ru?'Не удалось создать QR-код. Повторите скачивание.':'No se pudo generar el QR. Intenta descargar de nuevo.');return}const raw=atob(canvas.toDataURL('image/jpeg',0.95).split(',')[1]),jpg=Uint8Array.from(raw,ch=>ch.charCodeAt(0));const enc=new TextEncoder(),parts=[],offsets=[0];let pos=0;const add=v=>{const bytes=typeof v==='string'?enc.encode(v):v;parts.push(bytes);pos+=bytes.length};const obj=(i,body)=>{offsets[i]=pos;add(i+' 0 obj\n'+body+'\nendobj\n')};add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');offsets[4]=pos;add('4 0 obj\n<< /Type /XObject /Subtype /Image /Width 1684 /Height 1190 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n');add(jpg);add('\nendstream\nendobj\n');const stream='q\n842 0 0 595 0 0 cm\n/Im0 Do\nQ\n';obj(5,'<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream');const start=pos;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');const url=URL.createObjectURL(new Blob(parts,{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download='MOVA-'+record.id+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function certificate(parent,{course,score,language='es',accountId,eligible=()=>true}){const ru=language==='ru',identity=window.movaCertificateIdentity;if(!identity?.id||identity.id!==accountId||!eligible())return;const card=section(parent,ru?'Сертификат MOVA':'Certificado MOVA');if(!identity.name){e('p',ru?'Укажите полное имя в профиле.':'Añade tu nombre completo al perfil.',card);return}const status=e('p',ru?'Сохраняем сертификат…':'Guardando certificado…',card);let busy=false;async function load(){if(busy||!card.isConnected||!eligible())return;busy=true;try{const record=await window.movaCertificates.issue({course,score,accountId});if(!card.isConnected||window.movaCertificateIdentity?.id!==accountId)return;status.textContent=record.student_name+' · '+record.score+'%';e('p','MOVA · '+record.id,card);b(card,ru?'Скачать PDF':'Descargar PDF',()=>{if(window.movaCertificateIdentity?.id===accountId)downloadCertificate(record)})}catch(err){if(card.isConnected){status.textContent=ru?'Не удалось сохранить сертификат. Проверьте синхронизацию прогресса.':'No se pudo guardar el certificado. Comprueba la sincronización del progreso.';b(card,ru?'Повторить':'Reintentar',load)}}finally{busy=false}}load()}
window.MovaLessonCore=Object.freeze({certificate,downloadCertificate,e,b,answerCard,section,audio,norm,evaluateAnswer,assessAnswer,createAnswerRecord,createAnswerSubmission,createProgressState,renderLessonResult,renderGameResults,russianTotals,russianProgressKey,readCompleted,mergeCompleted,persistCompleted,russianCourseProgress,renderRoundHeader,createSectionProgress,createSectionMeter,renderSectionButton,readSectionViews,saveSectionView,setNavigationCurrent,bindPageNavigation,roundState,shuffleItems,createGameState,createSceneState,renderPracticeInput,matchesAnswer,renderListeningQuestion,scrollToExercise,navigationSnapshot,navigationIndex,createGuidedCursor,createLessonState,createAnswerChecker,answerDraftKey});})();