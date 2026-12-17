// Shared checkpoint contract for all MOVA renderers.
export function createProgressService(context){
 const pending=new Map();
 const key=(uid,course)=>'mova-resume:'+uid+':'+course;
 const read=(uid,course)=>{try{return JSON.parse(localStorage.getItem(key(uid,course))||'null')}catch{return null}};
 const newest=(...items)=>items.filter(x=>x&&typeof x.saved_at==='string').sort((a,b)=>b.saved_at.localeCompare(a.saved_at))[0]||null;
 const snapshot=(day,block,extra={})=>({...extra,day,block,saved_at:new Date().toISOString()});
 const cache=(uid,course,p)=>{if(context.currentUser!==uid)return;try{localStorage.setItem(key(uid,course),JSON.stringify(p))}catch{}};
 async function save(uid,course,p){
 if(context.currentUser!==uid)return;
 const id=key(uid,course), latest=newest(p,read(uid,course));
 if(latest!==p)return;
 cache(uid,course,p);
 const previous=pending.get(id)||Promise.resolve();
 const job=previous.catch(()=>{}).then(async()=>{
  if(context.currentUser!==uid||newest(p,read(uid,course))!==p)return;
  const q=await window.MovaLearningStore.create(context.client).save('artifacts',{user_id:uid,course_id:course,day:p.day,kind:'resume',item:'location',payload:p,updated_at:p.saved_at});
  if(q.error)throw q.error;
 });
 pending.set(id,job);
 try{await job}finally{if(pending.get(id)===job)pending.delete(id)}
 }
 async function load(uid,course){if(context.currentUser!==uid)return null;const q=await window.MovaLearningStore.create(context.client).readAll('artifacts',{userId:uid,courseId:course,columns:'day,kind,item,payload,updated_at',isCurrent:()=>context.currentUser===uid});if(context.currentUser!==uid)return null;if(q.error)throw q.error;const result=newest(read(uid,course),...q.data.filter(r=>r.kind==='resume'&&r.item==='location').map(r=>({...r.payload,day:r.day,saved_at:r.payload?.saved_at||r.updated_at})));if(result)cache(uid,course,result);return result;}
 const percent=(done,total)=>Number.isFinite(total)&&total>0?Math.round(Math.max(0,Math.min(total,done))/total*100):0;
 async function saveArtifact(uid,course,day,kind,item,payload){if(context.currentUser!==uid)return;const q=await window.MovaLearningStore.create(context.client).save('artifacts',{user_id:uid,course_id:course,day,kind,item,payload,updated_at:payload.saved_at||new Date().toISOString()});if(q.error)throw q.error;return q;}
 return Object.freeze({read,newest,snapshot,cache,save,load,percent,saveArtifact});
}
