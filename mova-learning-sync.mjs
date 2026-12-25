/** Синхронизация черновиков, прогресса русского курса и голосовых файлов. */
export function installLearningSync(context){
let draftChannel=null,draftEpoch=0,draftSending=false,loadingDrafts=false,applyingRemoteDay=false;
const draftRoot=document.getElementById('lesson-content');
const draftDay=()=>document.getElementById('lesson-view')?.classList.contains('active')&&typeof activeCourse!=='undefined'&&activeCourse===0&&Number.isInteger(activeDay)&&activeDay>=1&&activeDay<=30?activeDay:0;
const draftFields=()=>Array.from(draftRoot.querySelectorAll('textarea,input:not([type]),input[type="text"],input[type="number"],input[type="search"]')).filter(el=>!el.closest('[data-russian-editor]'));
const draftStore=d=>'mova-live-drafts-'+(context.currentUser||'signed-out')+'-'+d;
function draftRead(d){try{return JSON.parse(localStorage.getItem(draftStore(d))||'{}')||{}}catch{return {}}}
function draftWrite(d,a){localStorage.setItem(draftStore(d),JSON.stringify(a))}
function draftKey(el,i){const section=el.closest('.lesson-block,section');if(!section)return 'field-'+i;const title=section.dataset.movaOriginalTitle||section.querySelector('h3,h2,h4')?.textContent||'';const fields=draftFields().filter(x=>x.closest('.lesson-block,section')===section);let hash=2166136261;for(const c of title){hash=Math.imul(hash^c.charCodeAt(0),16777619)}return 'field-v2-'+(hash>>>0).toString(36)+'-'+fields.indexOf(el)}
function restoreDrafts(){const d=draftDay();if(!context.currentUser||!d)return;const a=draftRead(d);draftFields().forEach((el,i)=>{const row=a[draftKey(el,i)];if(row&&el.value!==row.value){el.value=row.value}})}
window.movaVoiceAccount=()=>context.currentUser;
window.movaVoiceStorage=async(action,day,key,blob,account)=>{if(!context.currentUser||context.currentUser!==account||!Number.isInteger(day)||day<1||day>30||!/^[a-z0-9-]+$/.test(key))throw Error('Sesión no válida');const bucket=context.client.storage.from('mova-voice'),path=account+'/'+day+'/'+key;const result=action==='save'?await bucket.upload(path,blob,{upsert:true,contentType:blob.type||'application/octet-stream'}):await bucket.download(path);if(result.error)throw result.error;return result.data};
window.movaGameRead=(key)=>draftRead(draftDay())[key]?.value;window.movaGameSave=(key,value)=>{const d=draftDay();if(!context.currentUser||!d)return;if(key.startsWith('resume-')&&(loadingDrafts||applyingRemoteDay))return;const a=draftRead(d);a[key]={value:JSON.stringify(value),updated_at:new Date().toISOString(),pending:true};draftWrite(d,a);flushDrafts();if(!window.movaCourseOwner){const uid=context.currentUser;context.progressService.saveArtifact(uid,'f2ed520b-e3e5-4401-b695-0e5ac4495eb8',d,'game',key,{value,saved_at:a[key].updated_at}).catch(e=>console.warn('MOVA game sync',e.message));}};function acceptDraft(row){if(row.user_id!==context.currentUser)return;const d=row.day_number,a=draftRead(d),old=a[row.field_key];if(old&&old.updated_at>=row.updated_at)return;a[row.field_key]={value:row.value,updated_at:row.updated_at,pending:false};draftWrite(d,a);if(d===1&&row.field_key==='resume-day'&&!loadingDrafts)restoreRussianDay();if(d===draftDay()){restoreDrafts();if(row.field_key==='resume-position')restoreRussianPosition();window.dispatchEvent(new Event('mova-game-restore'))}}
draftRoot.addEventListener('input',event=>{
 const d=draftDay(),field=event.target;
 if(!context.currentUser||!d||window.movaReviewMode)return;
 const i=draftFields().indexOf(field);
 if(i<0)return;
 const a=draftRead(d),key=draftKey(field,i),stamp=new Date().toISOString();
 a[key]={value:field.value,updated_at:stamp,pending:true};
 const section=field.closest('.lesson-block,section'),label=field.closest('label');
 const fieldContext={
  title:section?.querySelector('h3,h2,h4')?.textContent||'',
  prompt:(label?.textContent||field.previousElementSibling?.textContent||field.getAttribute('aria-label')||field.placeholder||'').trim().slice(0,1000)
 };
 a['context-'+key]={value:JSON.stringify(fieldContext),updated_at:stamp,pending:true};
 draftWrite(d,a);
 flushDrafts();
});
const russianCourseId='f2ed520b-e3e5-4401-b695-0e5ac4495eb8';
function saveSharedRussian(p){
 if(window.movaCourseOwner)return;
 const uid=context.currentUser;
 context.progressService.save(uid,russianCourseId,p).catch(e=>console.warn('MOVA shared resume',e.message));
}
function restoreRussianDay(){const current=draftDay();if(!current||!context.currentUser||applyingRemoteDay)return;const row=draftRead(1)['resume-day'];const day=Number(row?.value);if(!Number.isInteger(day)||day<1||day>30||day===current)return;applyingRemoteDay=true;try{activeDay=day;renderLesson();restoreDrafts();restoreRussianPosition()}finally{applyingRemoteDay=false}}
function saveRussianDay(){
 const day=draftDay();
 if(!day||!context.currentUser||applyingRemoteDay||loadingDrafts)return;
 const a=draftRead(1);
 if(a['resume-day']?.value===String(day))return;
 const last=draftRead(day)['resume-position']?.value;
 const p=context.progressService.snapshot(day,/^\d+$/.test(last||'')?last:null);
 a['resume-day']={value:String(day),updated_at:p.saved_at,pending:true};
 draftWrite(1,a);
 flushDrafts();
 saveSharedRussian(p);
}
function saveRussianPosition(event){const d=draftDay();if(!d||!context.currentUser||loadingDrafts||applyingRemoteDay)return;saveRussianDay();const block=event.target.closest('[data-block]');if(!block||!draftRoot.contains(block))return;const key=String(block.dataset.block);if(!/^\d+$/.test(key))return;const a=draftRead(d);if(a['resume-position']?.value===key)return;const p=context.progressService.snapshot(d,key);a['resume-position']={value:key,updated_at:p.saved_at,pending:true};draftWrite(d,a);flushDrafts();saveSharedRussian(p);}
draftRoot.addEventListener('focusin',saveRussianPosition);
draftRoot.addEventListener('click',event=>{queueMicrotask(()=>{const visible=[...draftRoot.querySelectorAll('[data-block]')].filter(el=>el.getClientRects().length);if(visible.length===1)saveRussianPosition({target:visible[0]});else saveRussianPosition(event);});});
let restoredPositionRoot=null,restoredPositionDay=0;
function restoreRussianPosition(){const d=draftDay();if(!d||!context.currentUser)return;const value=draftRead(d)['resume-position']?.value;if(!/^\d+$/.test(value||''))return;const block=draftRoot.querySelector('[data-block="'+value+'"]');if(!block||!block.getClientRects().length||restoredPositionRoot===block&&restoredPositionDay===d)return;restoredPositionRoot=block;restoredPositionDay=d;block.scrollIntoView({block:'start'});}
const lessonView=document.getElementById('lesson-view');
new MutationObserver(()=>{if(draftDay()&&!loadingDrafts){restoreRussianDay();restoreDrafts();window.dispatchEvent(new Event('mova-game-restore'));restoreRussianPosition();}}).observe(lessonView,{attributes:true,attributeFilter:['class']});
document.getElementById('day-list')?.addEventListener('click',event=>{if(event.target.closest('[data-day]'))queueMicrotask(()=>{saveRussianDay();restoreDrafts();restoreRussianPosition();});});
new MutationObserver(()=>{restoreDrafts();restoreRussianPosition()}).observe(draftRoot,{childList:true,subtree:true});
// Capture edits made while an earlier batch is in flight, including the last
// click before the learner closes the lesson. The regular timer retries errors.
let draftsQueued=false;
async function flushDrafts(){
 if(!context.currentUser||!context.client)return;
 if(draftSending){draftsQueued=true;return}
 const uid=context.currentUser,epoch=draftEpoch;
 const current=()=>epoch===draftEpoch&&uid===context.currentUser;
 draftSending=true;
 try{
  do{
   draftsQueued=false;
   for(let d=1;d<=30;d++){
    if(!current())return;
    for(const [key,row] of Object.entries(draftRead(d))){
     if(!row.pending)continue;
     if(!current())return;
     const result=await window.MovaLearningStore.create(context.client).save('drafts',{
      user_id:uid,day_number:d,field_key:key,value:row.value,updated_at:row.updated_at
     });
     if(result.error)throw result.error;
     if(!current())return;
     const latest=draftRead(d);
     if(latest[key]?.updated_at===row.updated_at&&latest[key]?.value===row.value){
      latest[key].pending=false;
      draftWrite(d,latest);
     }
    }
   }
  }while(draftsQueued&&current());
 }catch(e){console.warn('MOVA draft sync:',e.message)}
 finally{draftSending=false}
}
async function connectDrafts(){const epoch=++draftEpoch,uid=context.currentUser;if(draftChannel){context.client.removeChannel(draftChannel);draftChannel=null}if(!uid)return;loadingDrafts=true;draftChannel=context.client.channel('mova-drafts-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'mova_exercise_drafts',filter:'user_id=eq.'+uid},event=>{if(epoch===draftEpoch&&event.new?.field_key)acceptDraft(event.new)}).on('postgres_changes',{event:'INSERT',schema:'public',table:'mova_completed_blocks',filter:'user_id=eq.'+uid},()=>{if(epoch===draftEpoch)syncMovaBlocks()}).subscribe();try{for(let d=1;d<=30;d++){const {data,error}=await window.MovaLearningStore.create(context.client).select('drafts','*').eq('user_id',uid).eq('day_number',d);if(epoch!==draftEpoch)return;if(error)throw error;data.forEach(acceptDraft)}try{const shared=await context.progressService.load(uid,russianCourseId);if(epoch!==draftEpoch||context.currentUser!==uid)return;const legacy=draftRead(1)['resume-day'];if(shared&&Number.isInteger(shared.day)&&shared.day>=1&&shared.day<=30&&shared.saved_at>(legacy?.updated_at||'')){const first=draftRead(1);first['resume-day']={value:String(shared.day),updated_at:shared.saved_at,pending:false};draftWrite(1,first);if(/^\d+$/.test(shared.block||'')){const current=draftRead(shared.day);if(!current['resume-position']||current['resume-position'].updated_at<shared.saved_at){current['resume-position']={value:shared.block,updated_at:shared.saved_at,pending:false};draftWrite(shared.day,current)}}}}catch(e){console.warn('MOVA shared resume restore',e.message)}loadingDrafts=false;restoreRussianDay();restoreDrafts();window.dispatchEvent(new Event('mova-game-restore'));restoreRussianPosition();flushDrafts()}catch(e){console.warn('MOVA draft restore:',e.message)}finally{if(epoch===draftEpoch)loadingDrafts=false}}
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
