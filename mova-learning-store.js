/* Course-aware persistence gateway. Legacy Russian records retain their original keys. */
(() => {
'use strict';
const RUSSIAN_COURSE='f2ed520b-e3e5-4401-b695-0e5ac4495eb8';
const schema = Object.freeze({
 blocks: {
    table: 'mova_completed_blocks',
    conflict: 'user_id,day_number,block_number',
    appendOnly: true,
    order: ['day_number','block_number']
  },
 drafts: {
    table: 'mova_exercise_drafts',
    conflict: 'user_id,day_number,field_key',
    order: ['day_number','field_key']
  },
 answers: {
    table: 'mova_language_answers',
    conflict: 'user_id,course_id,day,task',
    course: true,
    order: ['day','task']
  },
 artifacts: {
    table: 'mova_language_artifacts',
    conflict: 'user_id,course_id,day,kind,item',
    course: true,
    order: ['day','kind','item']
  },
 reviews: {
    table: 'mova_language_reviews',
    conflict: 'user_id,course_id,day',
    course: true,
    order: ['day']
  },
 legacyReviews: {
    table: 'mova_lesson_reviews',
    conflict: 'user_id,day_number',
    order: ['day_number']
  }
});
function create(client){
 if(!client||typeof client.from!=='function')throw new Error('Missing learning database');
 function spec(kind) {
  if (!Object.hasOwn(schema, kind)) throw Error('Unknown learning record type');
  return schema[kind];
 }
 function select(kind, columns = '*') {
  return client.from(spec(kind).table).select(columns);
 }
 async function save(kind,records){
  const s=spec(kind), rows=Array.isArray(records)?records:[records];
  if(!rows.length)return {data:[],error:null};
  const fields=s.conflict.split(',');
  for(const row of rows)if(!row||fields.some(k=>row[k]===undefined||row[k]===null||row[k]===''))throw Error('Missing learning record identity');
  return client.from(s.table).upsert(records,{onConflict:s.conflict,...(s.appendOnly?{ignoreDuplicates:true}:{})});
 }
 async function readAll(kind,{userId,courseId,day,columns='*',isCurrent=()=>true}={}){
  const s=spec(kind);
  if(!userId||s.course&&!courseId)throw Error('Missing learning scope');
  if(!s.course&&courseId&&courseId!==RUSSIAN_COURSE)throw Error('Legacy records are Russian course only');
  const data=[];
  for(let offset=0;;offset+=500){
   if(!isCurrent())return {data:null,error:Error('Learning scope changed')};
   let q=select(kind,columns).eq('user_id',userId);
   if(s.course)q=q.eq('course_id',courseId);
   if(day!==undefined)q=q.eq(s.course?'day':'day_number',day);
   for(const key of s.order)q=q.order(key);
   const page=await q.range(offset,offset+499);
   if(!isCurrent())return {data:null,error:Error('Learning scope changed')};
   if(page.error)return page;
   data.push(...page.data);
   if(page.data.length<500)return {data,error:null};
  }
 }
 return Object.freeze({select,save,readAll});
}
window.MovaLearningStore=Object.freeze({create,RUSSIAN_COURSE});
})();