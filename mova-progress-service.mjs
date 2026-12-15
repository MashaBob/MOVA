// Shared checkpoint contract for all MOVA renderers.
export function createProgressService(context){
 const key=(uid,course)=>'mova-resume:'+uid+':'+course;
 const read=(uid,course)=>{try{return JSON.parse(localStorage.getItem(key(uid,course))||'null')}catch{return null}};
 const newest=(...items)=>items.filter(x=>x&&typeof x.saved_at==='string').sort((a,b)=>b.saved_at.localeCompare(a.saved_at))[0]||null;
 const snapshot=(day,block,extra={})=>({...extra,day,block,saved_at:new Date().toISOString()});
 const cache=(uid,course,p)=>{if(context.currentUser!==uid)return;try{const previous=read(uid,course);if(previous?.saved_at>p.saved_at)return;localStorage.setItem(key(uid,course),JSON.stringify(p))}catch{}};
 const queues=new Map();
 async function save(uid,course,p){if(context.currentUser!==uid)return;cache(uid,course,p);const k=key(uid,course);const job=(queues.get(k)||Promise.resolve()).catch(()=>{}).then(async()=>{if(context.currentUser!==uid||read(uid,course)?.saved_at>p.saved_at)return;const q=await window.MovaLearningStore.create(context.client).save('artifacts',{user_id:uid,course_id:course,day:p.day,kind:'resume',item:'location',payload:p,updated_at:p.saved_at});if(q.error)throw q.error;});queues.set(k,job);try{await job}finally{if(queues.get(k)===job)queues.delete(k)}}
 async function load(uid,course){const q=await window.MovaLearningStore.create(context.client).readAll('artifacts',{userId:uid,courseId:course,columns:'day,kind,item,payload,updated_at',isCurrent:()=>context.currentUser===uid});if(q.error)throw q.error;return newest(read(uid,course),...q.data.filter(r=>r.kind==='resume'&&r.item==='location').map(r=>({...r.payload,day:r.day,saved_at:r.payload?.saved_at||r.updated_at})));}
 const percent=(done,total)=>Number.isFinite(total)&&total>0?Math.round(Math.max(0,Math.min(total,done))/total*100):0;
 async function saveArtifact(uid,course,day,kind,item,payload){if(context.currentUser!==uid)return;const q=await window.MovaLearningStore.create(context.client).save('artifacts',{user_id:uid,course_id:course,day,kind,item,payload,updated_at:payload.saved_at||new Date().toISOString()});if(q.error)throw q.error;return q;}
 return Object.freeze({read,newest,snapshot,cache,save,load,percent,saveArtifact});
}
