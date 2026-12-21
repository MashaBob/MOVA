import { createNikaEvaluator, assessAnswer } from './mova-answer-assessment.mjs?v=3';
/** Синхронизация черновиков, прогресса русского курса и голосовых файлов. */
export function installLearningSync(context){
let draftChannel=null,draftEpoch=0,draftSending=false,loadingDrafts=false;
const draftRoot=document.getElementById('lesson-content');
const draftDay=()=>document.getElementById('lesson-view')?.classList.contains('active')&&typeof activeCourse!=='undefined'&&activeCourse===0&&Number.isInteger(activeDay)&&activeDay>=1&&activeDay<=30?activeDay:0;
const draftFields=()=>Array.from(draftRoot.querySelectorAll('textarea,input:not([type]),input[type="text"],input[type="number"],input[type="search"]')).filter(el=>!el.closest('[data-russian-editor]'));

const remoteAssessments=new Map();
window.movaAssessRussianAnswer=async ({value,expected,prompt,item,isCurrent=()=>true})=>{
 const uid=context.currentUser,day=draftDay();if(!uid||!day||window.movaCourseOwner||window.movaReviewMode)return {status:'pending',source:'manual'};
 const evaluator=createNikaEvaluator({base:window.MovaBackend?.base,key:window.MovaBackend?.key,getSession:async()=>(await context.client.auth.getSession()).data.session});
 const grade=await assessAnswer({value,expected:Array.isArray(expected)?expected:[expected],prompt,language:'ru',level:window.movaCourseLevel||'A1',evaluate:evaluator});
 if(context.currentUser!==uid||draftDay()!==day||!isCurrent())return null;
 const payload={value,submitted:true,assessment:grade,saved_at:new Date().toISOString()};
 await context.progressService.saveDraft(uid,russianCourseId,day,item,payload,'assessment');
 remoteAssessments.set(uid+':'+day+':'+item,payload);
 return context.currentUser===uid&&draftDay()===day&&isCurrent()?grade:null;
};
function renderRussianAssessment(field,feedback,payload){
 if(!feedback||!payload?.assessment||payload.value!==field.value)return;
 const grade=payload.assessment;
 const message=(grade.status==='pending'?'◷ Pendiente de revisión':grade.status==='correct'?'✓ Correcto':'✗ Revisa tu respuesta')+(grade.explanation?'\n'+grade.explanation:'')+(grade.correction?'\n'+grade.correction:'');
 if(feedback.textContent!==message)feedback.textContent=message;
 feedback.style.color=grade.status==='correct'?'#16734a':grade.status==='incorrect'?'#a33930':'#8b6b30';
}
function restoreRussianAssessments(){
 const uid=context.currentUser,day=draftDay();if(!uid||!day||window.movaCourseOwner)return;
 draftFields().forEach((field,i)=>{
  const action=field.nextElementSibling;if(!action?.classList.contains('mova-nika-assess-button')||action.disabled)return;
  const item='assessment-'+draftKey(field,i);
  const payload=context.progressService.newest(remoteAssessments.get(uid+':'+day+':'+item),context.progressService.readDraft(uid,russianCourseId,day,item,'assessment'));
  renderRussianAssessment(field,action.nextElementSibling,payload);
 });
}
function attachRussianNikaChecks(){
 if(window.movaCourseOwner||!context.currentUser||!draftDay())return;
 for(const field of draftFields()){
  if(field.dataset.movaManagedAssessment==='1'||field.dataset.movaNikaAssessment==='1'||field.disabled||field.type==='number'||field.type==='search')continue;
  field.dataset.movaNikaAssessment='1';
  const action=document.createElement('button');action.type='button';action.textContent='Проверить с NIKA';action.className='mova-nika-assess-button';action.style.cssText='display:block;margin:8px 0 4px;padding:9px 14px;border:1px solid #58bfc1;border-radius:10px;background:#e8f8f8;color:#14525a;font:inherit;font-weight:600;cursor:pointer';
  const feedback=document.createElement('p');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');feedback.style.cssText='white-space:pre-wrap;margin:4px 0 12px;font-size:14px';
  field.insertAdjacentElement('afterend',action);action.insertAdjacentElement('afterend',feedback);
 }
 restoreRussianAssessments();
}
draftRoot.addEventListener('click',async event=>{
 const action=event.target.closest('.mova-nika-assess-button');if(!action||!draftRoot.contains(action))return;
 const field=action.previousElementSibling;if(!field||!draftRoot.contains(field)||!field.value?.trim())return;
 const uid=context.currentUser,day=draftDay();if(!uid||!day)return;
 const section=field.closest('.lesson-block,section')||field.parentElement;
 const title=section?.querySelector('h3,h2,h4')?.textContent?.trim()||'Ejercicio de ruso';
 const label=field.closest('label')?.textContent||field.previousElementSibling?.textContent||field.getAttribute('aria-label')||field.placeholder||'';
 const prompt=(String(label).trim()||title).slice(0,1200);
 const feedback=action.nextElementSibling,value=field.value,item='assessment-'+draftKey(field,draftFields().indexOf(field));action.disabled=true;feedback.textContent='NIKA проверяет ответ…';
 try{
  const evaluator=createNikaEvaluator({base:window.MovaBackend?.base,key:window.MovaBackend?.key,getSession:async()=>(await context.client.auth.getSession()).data.session});
  const grade=await assessAnswer({value,prompt,language:'ru',level:window.movaCourseLevel||'A1',openEnded:true,evaluate:evaluator});
  if(context.currentUser!==uid)return;
  const savedAt=new Date().toISOString();
  const payload={value,submitted:true,assessment:{status:grade.status,explanation:grade.explanation||'',correction:grade.correction||'',source:grade.source||'nika'},saved_at:savedAt};
  await context.progressService.saveDraft(uid,russianCourseId,day,item,payload,'assessment');
  remoteAssessments.set(uid+':'+day+':'+item,payload);
  if(context.currentUser!==uid)return;
  if(field.isConnected&&draftDay()===day&&field.value===value)renderRussianAssessment(field,feedback,payload);
  else if(field.isConnected)feedback.textContent='';
 }catch(error){if(context.currentUser===uid)feedback.textContent=error.message||'Не удалось связаться с NIKA. Попробуй ещё раз.';}
 finally{if(context.currentUser===uid)action.disabled=false;}
});

const draftStore=d=>'mova-live-drafts-'+(context.currentUser||'signed-out')+'-'+d;
function draftRead(d){try{return JSON.parse(localStorage.getItem(draftStore(d))||'{}')||{}}catch{return {}}}
function draftWrite(d,a){localStorage.setItem(draftStore(d),JSON.stringify(a))}
function draftKey(el,i){const section=el.closest('.lesson-block,section');if(!section)return 'field-'+i;const title=section.dataset.movaOriginalTitle||section.querySelector('h3,h2,h4')?.textContent||'';const fields=draftFields().filter(x=>x.closest('.lesson-block,section')===section);let hash=2166136261;for(const c of title){hash=Math.imul(hash^c.charCodeAt(0),16777619)}return 'field-v2-'+(hash>>>0).toString(36)+'-'+fields.indexOf(el)}
function restoreDrafts(){const d=draftDay();if(!context.currentUser||!d)return;const a=draftRead(d);draftFields().forEach((el,i)=>{const row=a[draftKey(el,i)];if(row&&el.value!==row.value){el.value=row.value}});restoreRussianAssessments()}
window.movaVoiceAccount=()=>context.currentUser;
window.movaVoiceStorage=async(action,day,key,blob,account)=>{if(!context.currentUser||context.currentUser!==account||!Number.isInteger(day)||day<1||day>30||!/^[a-z0-9-]+$/.test(key))throw Error('Sesión no válida');const bucket=context.client.storage.from('mova-voice'),path=account+'/'+day+'/'+key;const result=action==='save'?await bucket.upload(path,blob,{upsert:true,contentType:blob.type||'application/octet-stream'}):await bucket.download(path);if(result.error)throw result.error;return result.data};
window.movaGameRead=(key)=>{const d=draftDay(),legacy=draftRead(d)[key];if(!context.currentUser||!d||window.movaCourseOwner)return legacy?.value;const shared=context.progressService.readDraft(context.currentUser,'f2ed520b-e3e5-4401-b695-0e5ac4495eb8',d,key,'game');if(shared&&shared.saved_at>(legacy?.updated_at||''))return JSON.stringify(shared.value);return legacy?.value;};window.movaGameSave=(key,value)=>{const d=draftDay();if(!context.currentUser||!d)return;if(key.startsWith('resume-')&&loadingDrafts)return;const a=draftRead(d);a[key]={value:JSON.stringify(value),updated_at:new Date().toISOString(),pending:true};draftWrite(d,a);flushDrafts();if(!window.movaCourseOwner){const uid=context.currentUser;context.progressService.saveDraft(uid,'f2ed520b-e3e5-4401-b695-0e5ac4495eb8',d,key,{value,saved_at:a[key].updated_at},'game').catch(e=>console.warn('MOVA game sync',e.message));}};function acceptDraft(row){if(row.user_id!==context.currentUser)return;const d=row.day_number,a=draftRead(d),old=a[row.field_key];if(old&&old.updated_at>=row.updated_at)return;a[row.field_key]={value:row.value,updated_at:row.updated_at,pending:false};draftWrite(d,a);if(d===1&&row.field_key==='resume-day'&&!loadingDrafts)restoreRussianDay();if(d===draftDay()){restoreDrafts();if(row.field_key==='resume-position')restoreRussianPosition();window.dispatchEvent(new Event('mova-game-restore'))}}
draftRoot.addEventListener('input',e=>{const d=draftDay(),i=draftFields().indexOf(e.target);if(!context.currentUser||!d||i<0)return;const assessmentAction=e.target.nextElementSibling;if(assessmentAction?.classList.contains('mova-nika-assess-button')&&assessmentAction.nextElementSibling)assessmentAction.nextElementSibling.textContent='';const a=draftRead(d);const key=draftKey(e.target,i),stamp=new Date().toISOString();a[key]={value:e.target.value,updated_at:stamp,pending:true};const section=e.target.closest('.lesson-block,section');const label=e.target.closest('label');const previous=e.target.previousElementSibling;const exerciseContext={title:section?.querySelector('h3,h2,h4')?.textContent||'',prompt:(label?.textContent||previous?.textContent||e.target.getAttribute('aria-label')||e.target.placeholder||'').trim().slice(0,1000)};a['context-'+key]={value:JSON.stringify(exerciseContext),updated_at:stamp,pending:true};draftWrite(d,a);if(!window.movaCourseOwner){const uid=context.currentUser;context.progressService.saveDraft(uid,'f2ed520b-e3e5-4401-b695-0e5ac4495eb8',d,key,{value:e.target.value,saved_at:stamp}).catch(err=>console.warn('MOVA shared draft',err.message));}flushDrafts()});
let applyingRemoteDay=false;
const russianCourseId='f2ed520b-e3e5-4401-b695-0e5ac4495eb8';
function saveSharedRussian(day,block){if(window.movaCourseOwner)return;const uid=context.currentUser,p=context.progressService.snapshot(day,block);context.progressService.save(uid,russianCourseId,p).catch(e=>console.warn('MOVA shared resume',e.message));}
function restoreRussianDay(){const current=draftDay();if(!current||!context.currentUser||applyingRemoteDay)return;const row=draftRead(1)['resume-day'];const day=Number(row?.value);if(!Number.isInteger(day)||day<1||day>30||day===current)return;applyingRemoteDay=true;try{activeDay=day;renderLesson();restoreDrafts();restoreRussianPosition()}finally{applyingRemoteDay=false}}
function saveRussianDay(){const day=draftDay();if(!day||!context.currentUser||applyingRemoteDay||loadingDrafts)return;const a=draftRead(1);if(a['resume-day']?.value===String(day))return;a['resume-day']={value:String(day),updated_at:new Date().toISOString(),pending:true};draftWrite(1,a);flushDrafts()}
function saveRussianPosition(event){const d=draftDay();if(!d||!context.currentUser||loadingDrafts||applyingRemoteDay)return;saveRussianDay();const block=event.target.closest('[data-block]');if(!block||!draftRoot.contains(block))return;const key=String(block.dataset.block);if(!/^\d+$/.test(key))return;const a=draftRead(d);if(a['resume-position']?.value===key)return;a['resume-position']={value:key,updated_at:new Date().toISOString(),pending:true};draftWrite(d,a);flushDrafts();saveSharedRussian(d,key);}
draftRoot.addEventListener('focusin',saveRussianPosition);
draftRoot.addEventListener('click',event=>{queueMicrotask(()=>{const visible=[...draftRoot.querySelectorAll('[data-block]')].filter(el=>el.getClientRects().length);if(visible.length===1)saveRussianPosition({target:visible[0]});else saveRussianPosition(event);});});
let restoredPositionRoot=null,restoredPositionDay=0;
function restoreRussianPosition(){const d=draftDay();if(!d||!context.currentUser)return;const value=draftRead(d)['resume-position']?.value;if(!/^\d+$/.test(value||''))return;const block=draftRoot.querySelector('[data-block="'+value+'"]');if(!block||!block.getClientRects().length||restoredPositionRoot===block&&restoredPositionDay===d)return;restoredPositionRoot=block;restoredPositionDay=d;block.scrollIntoView({block:'start'});}
const lessonView=document.getElementById('lesson-view');
new MutationObserver(()=>{if(draftDay()&&!loadingDrafts){restoreRussianDay();restoreDrafts();window.dispatchEvent(new Event('mova-game-restore'));restoreRussianPosition();}}).observe(lessonView,{attributes:true,attributeFilter:['class']});
document.getElementById('day-list')?.addEventListener('click',event=>{if(event.target.closest('[data-day]'))queueMicrotask(()=>{saveRussianDay();restoreDrafts();restoreRussianPosition();});});
new MutationObserver(()=>{restoreDrafts();restoreRussianPosition();attachRussianNikaChecks()}).observe(draftRoot,{childList:true,subtree:true});
attachRussianNikaChecks();
async function flushDrafts(){if(!context.currentUser||!context.client||draftSending)return;const uid=context.currentUser,epoch=draftEpoch;draftSending=true;try{for(let d=1;d<=30;d++){if(epoch!==draftEpoch||context.currentUser!==uid)return;const a=draftRead(d);for(const [key,row] of Object.entries(a)){if(!row.pending)continue;if(epoch!==draftEpoch||context.currentUser!==uid)return;const result=await window.MovaLearningStore.create(context.client).save('drafts',{user_id:uid,day_number:d,field_key:key,value:row.value,updated_at:row.updated_at});if(result.error)throw result.error;if(epoch!==draftEpoch||context.currentUser!==uid)return;const latest=draftRead(d);if(latest[key]?.updated_at===row.updated_at&&latest[key]?.value===row.value){latest[key].pending=false;draftWrite(d,latest)}}}}catch(e){console.warn('MOVA draft sync:',e.message)}finally{draftSending=false}}
async function connectDrafts(){const epoch=++draftEpoch,uid=context.currentUser;if(draftChannel){context.client.removeChannel(draftChannel);draftChannel=null}if(!uid)return;loadingDrafts=true;draftChannel=context.client.channel('mova-drafts-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'mova_exercise_drafts',filter:'user_id=eq.'+uid},event=>{if(epoch===draftEpoch&&event.new?.field_key)acceptDraft(event.new)}).on('postgres_changes',{event:'INSERT',schema:'public',table:'mova_completed_blocks',filter:'user_id=eq.'+uid},()=>{if(epoch===draftEpoch)syncMovaBlocks()}).subscribe();try{for(let d=1;d<=30;d++){const {data,error}=await window.MovaLearningStore.create(context.client).select('drafts','*').eq('user_id',uid).eq('day_number',d);if(epoch!==draftEpoch)return;if(error)throw error;data.forEach(acceptDraft)}try{const rows=await window.MovaLearningStore.create(context.client).readAll('artifacts',{userId:uid,courseId:russianCourseId,columns:'day,kind,item,payload,updated_at',isCurrent:()=>epoch===draftEpoch&&context.currentUser===uid});if(epoch!==draftEpoch||context.currentUser!==uid)return;if(!rows.error)for(const row of rows.data||[]){if(row.kind==='assessment'&&row.payload)remoteAssessments.set(uid+':'+row.day+':'+row.item,{...row.payload,saved_at:row.payload.saved_at||row.updated_at});if(row.kind==='game'&&row.payload&&Object.prototype.hasOwnProperty.call(row.payload,'value'))acceptDraft({user_id:uid,day_number:row.day,field_key:row.item,value:JSON.stringify(row.payload.value),updated_at:row.payload.saved_at||row.updated_at});}const shared=await context.progressService.load(uid,russianCourseId);if(epoch!==draftEpoch||context.currentUser!==uid)return;const legacy=draftRead(1)['resume-day'];if(shared&&Number.isInteger(shared.day)&&shared.day>=1&&shared.day<=30&&shared.saved_at>(legacy?.updated_at||'')){const first=draftRead(1);first['resume-day']={value:String(shared.day),updated_at:shared.saved_at,pending:false};draftWrite(1,first);if(/^\d+$/.test(shared.block||'')){const current=draftRead(shared.day);if(!current['resume-position']||current['resume-position'].updated_at<shared.saved_at){current['resume-position']={value:shared.block,updated_at:shared.saved_at,pending:false};draftWrite(shared.day,current)}}}}catch(e){console.warn('MOVA shared resume restore',e.message)}loadingDrafts=false;restoreRussianDay();restoreDrafts();attachRussianNikaChecks();window.dispatchEvent(new Event('mova-game-restore'));restoreRussianPosition();flushDrafts()}catch(e){console.warn('MOVA draft restore:',e.message)}finally{if(epoch===draftEpoch)loadingDrafts=false}}
setInterval(flushDrafts,1000);
window.addEventListener('online',()=>{if(context.currentUser)connectDrafts()});

let cloudBusy=false,cloudSnapshot=null,cloudAccount=null,restoredBlocks=null,restoredAccount=null;window.movaRussianRestoredBlocks=d=>restoredAccount===context.currentUser&&restoredBlocks?restoredBlocks.filter(x=>x.day_number===d).map(x=>x.block_number):null;
const cloudKey=d=>window.MovaLessonCore.russianProgressKey(d);
function cloudRead(d){return window.MovaLessonCore.readCompleted(localStorage.getItem(cloudKey(d)),window.MovaLessonCore.russianTotals[d-1])}
async function syncMovaBlocks(){
 const uid=context.currentUser;if(!uid||!context.client||cloudBusy)return;cloudBusy=true;
 try{
 const page=await window.MovaLearningStore.create(context.client).readAll('blocks',{userId:uid,columns:'day_number,block_number',isCurrent:()=>context.currentUser===uid});if(page.error)throw page.error;if(context.currentUser!==uid)return;const data=page.data;restoredBlocks=data;restoredAccount=uid;
 const cloudTotals=window.MovaLessonCore.russianTotals;
 const remote=new Set(data.map(r=>r.day_number+':'+r.block_number)), pending=[];
 for(let d=1;d<=30;d++){
 const local=new Set(cloudRead(d));
 for(const n of local)if(!remote.has(d+':'+n))pending.push({user_id:uid,day_number:d,block_number:n});
 for(const r of data)if(r.day_number===d&&r.block_number>=0&&r.block_number<cloudTotals[d-1])local.add(r.block_number);
 if(local.size)window.MovaLessonCore.persistCompleted({done:local,count:cloudTotals[d-1],storageKey:cloudKey(d)});
 }
 if(pending.length){const result=await window.MovaLearningStore.create(context.client).save('blocks',pending);if(result.error)throw result.error;}
 if(context.currentUser===uid){const snapshot=JSON.stringify(Array.from({length:30},(_,i)=>cloudRead(i+1).slice().sort((a,b)=>a-b)));if(cloudAccount!==uid||cloudSnapshot!==snapshot){cloudAccount=uid;cloudSnapshot=snapshot;window.movaRefreshContinue?.();window.dispatchEvent(new Event('mova-progress-synced'));if(draftDay()&&document.getElementById('lesson-view')?.classList.contains('active')){const done=new Set(cloudRead(draftDay()));draftRoot.querySelectorAll('[data-block]').forEach(el=>{const n=Number(el.dataset.block);if(done.has(n))el.classList.add('completed');});restoreDrafts();}if(typeof movaRefreshProgress==='function')movaRefreshProgress();}}
 }catch(e){console.warn('MOVA cloud sync:',e.message)}finally{cloudBusy=false}
}
setInterval(syncMovaBlocks,10000);
window.addEventListener('online',syncMovaBlocks);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncMovaBlocks()});


return {syncMovaBlocks,connectDrafts};
}
