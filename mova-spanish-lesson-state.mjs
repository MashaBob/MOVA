import { count, rounds, taskKey } from './mova-spanish-lesson-rules.mjs';

export function createSpanishLessonState({ core, answers, lessons }) {
  const lessonState = (d) =>
    core.roundState({
      count: count(d),
      rounds: rounds(d),
      key: (i, j) => taskKey(d, i, j),
      read: (k) => answers.get(d + ":" + k),
    });
  const blockDone = (d, i) => lessonState(d).blockDone(i);
  const completed = (d) => lessonState(d).finished();
  const nextDay = () => lessons.find((x) => !completed(x.day))?.day || 30;
  return { lessonState, blockDone, completed, nextDay };
}

// Course percentages use individual rounds. Result panels still require every round in a block.
export function spanishProgress(answers,days){
 let done=0,total=0,next=null;
 const lessons=new Map();
 for(const {day} of days){
  const size=count(day)*rounds(day);
  let correct=0;
  for(let i=0;i<count(day);i++)for(let j=0;j<rounds(day);j++){
   if(answers.get(day+':'+taskKey(day,i,j))?.correct===true)correct++;
  }
  if(next===null&&correct<size)next=day;
  lessons.set(day,{done:correct,total:size,finished:size>0&&correct===size});
  done+=correct;
  total+=size;
 }
 return {done,total,lessons,next:next??days.at(-1)?.day??1};
}

export function isSpanishTask(day,task){
 if(!Number.isInteger(day)||!count(day)||!Number.isInteger(task)||task<0)return false;
 for(let i=0;i<count(day);i++)for(let j=0;j<rounds(day);j++){
  if(taskKey(day,i,j)===task)return true;
 }
 return false;
}
