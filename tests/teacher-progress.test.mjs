import test from 'node:test';
import assert from 'node:assert/strict';
import {
  teacherCourseProgressForStudent,
  startTeacherProgressPolling,
  RUSSIAN_LEGACY_COURSE_ID,
  SPANISH_LEGACY_COURSE_ID
} from '../mova-teacher-progress.mjs';

const ES_EXTRA = 'course-es-extra';
const RU_EXTRA = 'course-ru-extra';
const courses = [
  {id:SPANISH_LEGACY_COURSE_ID,title:'Español en 30 días',language:'es',total_days:30,published:true},
  {id:RUSSIAN_LEGACY_COURSE_ID,title:'Ruso en 30 días',language:'ru',total_days:30,published:true},
  {id:ES_EXTRA,title:'Español México A1',language:'es',total_days:2,published:true},
  {id:RU_EXTRA,title:'Ruso A1',language:'ru',total_days:2,published:true},
  {id:'hidden',title:'No publicado',language:'es',total_days:1,published:false}
];
const universalProgress = (lessons, answers) => {
  let done=0,total=0,completedLessons=0;
  for(const row of lessons){
    const exercises=row.content.exercises;
    const correct=exercises.filter((_,index)=>answers.get(row.day+':'+index)?.correct===true).length;
    done+=correct;total+=exercises.length;
    if(exercises.length>0&&correct===exercises.length)completedLessons++;
  }
  return {done,total,percent:total?Math.round(done*100/total):0,completedLessons};
};
const russianProgress = blocks => ({
  counts:[blocks.filter(row=>row.day_number===1).length],
  totals:[2],
  percent:Math.round(blocks.filter(row=>row.day_number===1).length/2*100)
});

test('learner snapshots isolate accounts and keep Russian and Spanish progress independent',()=>{
  const students=[{user_id:'learner-a',language:'es'},{user_id:'learner-b',language:'ru'}];
  const answers=[
    {user_id:'learner-a',course_id:SPANISH_LEGACY_COURSE_ID,day:1,task:0,correct:true},
    {user_id:'learner-b',course_id:SPANISH_LEGACY_COURSE_ID,day:1,task:0,correct:false},
    {user_id:'learner-a',course_id:ES_EXTRA,day:1,task:0,correct:true},
    {user_id:'learner-b',course_id:RU_EXTRA,day:1,task:0,correct:true}
  ];
  const blocks=[
    {user_id:'learner-a',day_number:1,block_number:0},
    {user_id:'learner-b',day_number:1,block_number:0},
    {user_id:'learner-b',day_number:1,block_number:1}
  ];
  const lessons=[
    {course_id:ES_EXTRA,day:1,content:{exercises:[{},{}]}},
    {course_id:ES_EXTRA,day:2,content:{exercises:[{}]}},
    {course_id:RU_EXTRA,day:1,content:{exercises:[{}]}}
  ];
  const a=teacherCourseProgressForStudent({student:students[0],courses,enrollments:[],answers,blocks,sections:[],lessons,russianProgress,universalProgress});
  const b=teacherCourseProgressForStudent({student:students[1],courses,enrollments:[],answers,blocks,sections:[],lessons,russianProgress,universalProgress});
  const aSpanish=a.find(row=>row.courseId===SPANISH_LEGACY_COURSE_ID);
  const bRussian=b.find(row=>row.courseId===RUSSIAN_LEGACY_COURSE_ID);
  assert.ok(aSpanish);assert.ok(bRussian);
  assert.equal(aSpanish.done,1);
  assert.equal(bRussian.percent,100);
  assert.equal(a.some(row=>row.courseId===RU_EXTRA),false);
  assert.equal(b.some(row=>row.courseId===ES_EXTRA),false);
});

test('enrollment and observed activity discover additional published courses',()=>{
  const student={user_id:'learner-a',language:'es'};
  const lessons=[{course_id:ES_EXTRA,day:1,content:{exercises:[{},{}]}}];
  const rows=teacherCourseProgressForStudent({
    student,courses,enrollments:[{user_id:'learner-a',course_id:ES_EXTRA}],
    answers:[{user_id:'learner-a',course_id:ES_EXTRA,day:1,task:0,correct:true}],
    blocks:[],sections:[{user_id:'learner-a',course_id:ES_EXTRA,day:1,section_key:'grammar'}],
    lessons,universalProgress,russianProgress
  });
  const extra=rows.find(row=>row.courseId===ES_EXTRA);
  assert.ok(extra);
  assert.equal(extra.percent,50);
  assert.equal(extra.sectionsViewed,1);
  assert.equal(extra.enrolled,true);
  assert.equal(rows.some(row=>row.courseId==='hidden'),false);
});

test('Spanish legacy progress counts all rounds and the final single-round lesson',()=>{
  const student={user_id:'learner-a',language:'es'};
  const answers=[
    {user_id:'learner-a',course_id:SPANISH_LEGACY_COURSE_ID,day:1,task:0,correct:true},
    {user_id:'learner-a',course_id:SPANISH_LEGACY_COURSE_ID,day:1,task:1001,correct:true},
    {user_id:'learner-a',course_id:SPANISH_LEGACY_COURSE_ID,day:30,task:37,correct:true}
  ];
  const rows=teacherCourseProgressForStudent({student,courses,enrollments:[],answers,blocks:[],sections:[],lessons:[{course_id:SPANISH_LEGACY_COURSE_ID,day:1},{course_id:SPANISH_LEGACY_COURSE_ID,day:30}],russianProgress,universalProgress});
  const spanish=rows.find(row=>row.courseId===SPANISH_LEGACY_COURSE_ID);
  assert.ok(spanish);
  assert.equal(spanish.done,3);
  assert.equal(spanish.total,140);
  assert.equal(spanish.completedLessons,0);
});

test('universal progress ignores another learner and counts each published lesson exercise once',()=>{
  const student={user_id:'learner-a',language:'es'};
  const answers=[
    {user_id:'learner-a',course_id:ES_EXTRA,day:1,task:0,correct:true},
    {user_id:'learner-b',course_id:ES_EXTRA,day:1,task:1,correct:true}
  ];
  const lessons=[
    {course_id:ES_EXTRA,day:1,content:{exercises:[{},{}]}},
    {course_id:ES_EXTRA,day:2,content:{exercises:[{}]}}
  ];
  const rows=teacherCourseProgressForStudent({student,courses,enrollments:[],answers,blocks:[],sections:[],lessons,russianProgress,universalProgress});
  const extra=rows.find(row=>row.courseId===ES_EXTRA);
  assert.ok(extra);
  assert.equal(extra.done,1);
  assert.equal(extra.total,3);
  assert.equal(extra.percent,33);
  assert.equal(extra.completedLessons,0);
});

test('teacher progress polls every five seconds without overlapping requests',async()=>{
  let callback,interval,cleared=false,calls=0,release;
  const stop=startTeacherProgressPolling({
    refresh:()=>{calls++;return new Promise(resolve=>{release=resolve})},
    isCurrent:()=>true,isVisible:()=>true,
    setIntervalFn:(fn,ms)=>{callback=fn;interval=ms;return 'timer'},
    clearIntervalFn:id=>{assert.equal(id,'timer');cleared=true}
  });
  assert.equal(interval,5000);
  const first=callback();
  await Promise.resolve();
  const overlapping=callback();
  await Promise.resolve();
  assert.equal(calls,1);
  release();
  await first;
  await overlapping;
  const next=callback();
  await Promise.resolve();
  assert.equal(calls,2);
  release();
  await next;
  stop();
  assert.equal(cleared,true);
});

test('teacher progress polling stops after the owner or account scope changes',async()=>{
  let callback,cleared=false,current=true,calls=0;
  startTeacherProgressPolling({
    refresh:async()=>{calls++},isCurrent:()=>current,isVisible:()=>true,
    setIntervalFn:fn=>{callback=fn;return 7},
    clearIntervalFn:id=>{assert.equal(id,7);cleared=true}
  });
  current=false;
  await callback();
  assert.equal(calls,0);
  assert.equal(cleared,true);
});

test('hidden teacher progress view skips a poll without dropping the timer',async()=>{
  let callback,cleared=false,calls=0,visible=false;
  const stop=startTeacherProgressPolling({
    refresh:async()=>{calls++},isCurrent:()=>true,isVisible:()=>visible,
    setIntervalFn:fn=>{callback=fn;return 9},
    clearIntervalFn:()=>{cleared=true}
  });
  await callback();
  assert.equal(calls,0);
  assert.equal(cleared,false);
  visible=true;
  await callback();
  assert.equal(calls,1);
  stop();
});
