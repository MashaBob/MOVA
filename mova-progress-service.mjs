// Shared checkpoint contract for Russian, Spanish and data-defined courses.
const stamp=value=>Date.parse(value?.saved_at);
const validPosition=p=>Number.isSafeInteger(p?.day)&&p.day>0&&Number.isFinite(stamp(p));
const newest=(...items)=>items.filter(validPosition).reduce((best,item)=>!best||stamp(item)>stamp(best)?item:best,null);

export function createProgressService(context){
 const key=(uid,course)=>'mova-resume:'+uid+':'+course;
 const pending=new Map();
 let lastIssued=0;
 function snapshot(day,block,extra={}){
  lastIssued=Math.max(Date.now(),lastIssued+1);
  return {...extra,day,block,saved_at:new Date(lastIssued).toISOString()};
 }
 function read(uid,course){
  if(!uid||context.currentUser!==uid)return null;
  try{
   const p=JSON.parse(localStorage.getItem(key(uid,course))||'null');
   return validPosition(p)?p:null;
  }catch{return null}
 }
 function cache(uid,course,p){
  if(!uid||context.currentUser!==uid||!validPosition(p))return false;
  const previous=read(uid,course);
  if(previous&&stamp(previous)>stamp(p))return false;
  try{localStorage.setItem(key(uid,course),JSON.stringify(p))}catch{}
  return true;
 }
 // Resolve only positions valid for this adapter. Teacher review must never use a personal cursor.
 function resolve(uid,course,rows,{includeLocal=true,accept=()=>true}={}){
  const candidates=[];
  for(const row of rows){
   if(row.kind!=='resume'||row.item!=='location'||!row.payload)continue;
   if(row.course_id!=null&&row.course_id!==course||row.user_id!=null&&row.user_id!==uid)continue;
   if(row.payload.day!=null&&row.payload.day!==row.day)continue;
   candidates.push({...row.payload,day:row.day,saved_at:row.payload.saved_at||row.updated_at});
  }
  if(includeLocal)candidates.push(read(uid,course));
  return newest(...candidates.filter(p=>validPosition(p)&&accept(p)));
 }
 async function save(uid,course,p){
  if(!cache(uid,course,p))return false;
  const id=key(uid,course);
  // Serialize writes per learner/course. A slower response must not rewind the next lesson.
  const write=(pending.get(id)||Promise.resolve()).catch(()=>{}).then(async()=>{
   if(context.currentUser!==uid||stamp(read(uid,course))>stamp(p))return false;
   const result=await saveArtifact(uid,course,p.day,'resume','location',p);
   return !!result&&context.currentUser===uid;
  });
  pending.set(id,write);
  try{return await write}finally{if(pending.get(id)===write)pending.delete(id)}
 }
 async function load(uid,course){
  if(!uid||context.currentUser!==uid)return null;
  const q=await window.MovaLearningStore.create(context.client).readAll('artifacts',{
   userId:uid,courseId:course,columns:'day,kind,item,payload,updated_at',isCurrent:()=>context.currentUser===uid
  });
  if(context.currentUser!==uid)return null;
  if(q.error){const local=read(uid,course);if(local)return local;throw q.error}
  return resolve(uid,course,q.data);
 }
 const percent=(done,total)=>Number.isFinite(total)&&total>0?Math.round(Math.max(0,Math.min(total,done))/total*100):0;
 async function saveArtifact(uid,course,day,kind,item,payload){
  if(!uid||context.currentUser!==uid)return;
  const q=await window.MovaLearningStore.create(context.client).save('artifacts',{
   user_id:uid,course_id:course,day,kind,item,payload,updated_at:payload.saved_at||new Date().toISOString()
  });
  if(q.error)throw q.error;
  return q;
 }
 return Object.freeze({read,newest,snapshot,cache,resolve,save,load,percent,saveArtifact});
}

// Realtime payloads can arrive out of order or after an account switch.
export function applyAnswerUpdate(answers,row,{userId,courseId,accept}){
 if(!row||row.user_id!==userId||row.course_id!==courseId||!Number.isSafeInteger(row.day)||row.day<1||
    !Number.isSafeInteger(row.task)||row.task<0||typeof row.correct!=='boolean'||!accept(row.day,row.task))return false;
 const id=row.day+':'+row.task,old=answers.get(id);
 if(old?.updated_at&&(!Number.isFinite(Date.parse(row.updated_at))||Date.parse(row.updated_at)<Date.parse(old.updated_at)))return false;
 if(old?.correct&&!row.correct)return false;
 answers.set(id,row);
 return true;
}
