// Lossless migration boundary. No writes to student progress or source data.
export function adaptRussianLessons(source){
  const clone=value=>JSON.parse(JSON.stringify(value));
  return Array.from({length:30},(_,index)=>{
    const day=index+1,raw=source?.[day];
    if(!raw||!Array.isArray(raw.words)||!Array.isArray(raw.dialogs))throw Error('Missing Russian lesson '+day);
    const tasks=raw.tasks||raw.firstTasks;
    if(!Array.isArray(tasks)||!tasks.length)throw Error('Missing Russian tasks '+day);
    const original=clone(raw);
    return {
      day,
      vocabulary:clone(raw.words),
      dialogues:clone(day===1?raw.dialogs.map(d=>d[2]):raw.dialogs),
      grammarRows:clone(raw.grammarRows||[]),
      exercises:tasks.map((task,i)=>({
        legacyId:day+':'+i,
        legacyIndex:i,
        prompt:task[0],
        legacyKind:task[1],
        parameters:clone(task.slice(2))
      })),
      original
    };
  });
}
