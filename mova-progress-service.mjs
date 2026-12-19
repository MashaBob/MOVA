// Shared checkpoint contract for all MOVA renderers.
export function createProgressService(context){
 const key=(uid,course)=>'mova-resume:'+uid+':'+course;
 const read=(uid,course)=>{try{return JSON.parse(localStorage.getItem(key(uid,course))||'null')}catch{return null}};
 const newest=(...items)=>items.filter(x=>x&&typeof x.saved_at==='string').sort((a,b)=>b.saved_at.localeCompare(a.saved_at))[0]||null;
 const snapshot=(day,block,extra={})=>({...extra,day,block,saved_at:new Date().toISOString()});
 const cache=(uid,course,p)=>{if(context.currentUser!==uid)return;try{localStorage.setItem(key(uid,course),JSON.stringify(newest(read(uid,course),p)))}catch{}};
 async function save(uid,course,p){if(context.currentUser!==uid)return;cache(uid,course,p);const q=await window.MovaLearningStore.create(context.client).save('artifacts',{user_id:uid,course_id:course,day:p.day,kind:'resume',item:'location',payload:p,updated_at:p.saved_at});if(q.error)throw q.error;}
 async function load(uid,course){const q=await window.MovaLearningStore.create(context.client).readAll('artifacts',{userId:uid,courseId:course,columns:'day,kind,item,payload,updated_at',isCurrent:()=>context.currentUser===uid});if(q.error)throw q.error;return newest(read(uid,course),...q.data.filter(r=>r.kind==='resume'&&r.item==='location').map(r=>({...r.payload,day:r.day,saved_at:r.payload?.saved_at||r.updated_at})));}
 const pending=new Map();let flushing=null;
 const draftKey=(uid,course,day,item,kind='draft')=>'mova-written:'+JSON.stringify(kind==='draft'?[uid,course,day,item]:[uid,course,day,item,kind]);
 function readDraft(uid,course,day,item,kind='draft'){try{return JSON.parse(localStorage.getItem(draftKey(uid,course,day,item,kind))||'null')}catch{return null}}
 function saveDraft(uid,course,day,item,payload,kind='draft'){if(context.currentUser!==uid)return Promise.resolve();const key=draftKey(uid,course,day,item,kind);const value=newest(readDraft(uid,course,day,item,kind),payload);try{localStorage.setItem(key,JSON.stringify(value));localStorage.setItem(key+':pending','1')}catch{}pending.set(key,{uid,course,day,item,kind,payload:value});return flushDrafts();}
 function flushDrafts(){if(flushing)return flushing;flushing=(async()=>{for(const [key,row] of pending){if(context.currentUser!==row.uid)continue;const result=await saveArtifact(row.uid,row.course,row.day,row.kind||'draft',row.item,row.payload);if(!result||context.currentUser!==row.uid)continue;if(pending.get(key)===row){pending.delete(key);try{localStorage.removeItem(key+':pending')}catch{}}else{const latest=pending.get(key);pending.delete(key);pending.set(key,latest);}}})().finally(()=>{flushing=null});return flushing;}
 function recoverDrafts(){const uid=context.currentUser;if(!uid)return;try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key?.startsWith('mova-written:')||!key.endsWith(':pending'))continue;const base=key.slice(0,-8),[owner,course,day,item,kind='draft']=JSON.parse(base.slice(13));if(owner!==uid)continue;const payload=readDraft(uid,course,day,item,kind);if(payload)pending.set(base,{uid,course,day,item,kind,payload});}}catch{}return flushDrafts();}
 const percent=(done,total)=>Number.isFinite(total)&&total>0?Math.round(Math.max(0,Math.min(total,done))/total*100):0;
 async function saveArtifact(uid,course,day,kind,item,payload){if(context.currentUser!==uid)return;const q=await window.MovaLearningStore.create(context.client).save('artifacts',{user_id:uid,course_id:course,day,kind,item,payload,updated_at:payload.saved_at||new Date().toISOString()});if(q.error)throw q.error;return q;}
 return Object.freeze({read,newest,snapshot,cache,save,load,percent,saveArtifact,readDraft,saveDraft,recoverDrafts});
}
