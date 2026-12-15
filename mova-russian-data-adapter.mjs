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

/** Build a non-destructive migration plan; legacy blocks remain the progress unit. */
export function planRussianMigration(source){
  return adaptRussianLessons(source).map(lesson=>{
    const blocks=lesson.exercises.map(task=>{
      const {legacyKind:kind,parameters,legacyId,prompt}=task;
      if(kind==='free')return {legacyId,kind,status:'candidate',exercises:[{kind:'free-writing',prompt,answer:'completed'}]};
      if(kind==='game'){
        const scenes=lesson.original.hotelScenes||[];
        const scene=scenes.find(s=>Array.isArray(s)&&s[0]===prompt);
        const steps=scene?.[3]?.map(row=>({prompt:row[0],options:row[2],answer:row[2]?.[row[3]]}));
        if(steps?.length&&steps.every(t=>typeof t.prompt==='string'&&Array.isArray(t.options)&&t.options.length>=2&&typeof t.answer==='string'&&t.options.includes(t.answer)))return {legacyId,kind,status:'candidate',exercises:[{kind:'dialogue-mission',prompt,answer:'completed',steps}]};
      }
      if(kind==='game'||kind==='nika'||kind==='examgrammar'||kind==='legacy-day1'||kind==='context')return {legacyId,kind,status:'requires-legacy-adapter',exercises:[]};
      const indexed=['choice','listen','write','dict','order','record'].includes(kind);
      const pairs=indexed?parameters.map(i=>lesson.vocabulary[i]):[];
      const unsupported= !indexed || !pairs.length || pairs.some(p=>!Array.isArray(p)||typeof p[0]!=='string'||typeof p[1]!=='string');
      if(unsupported)return {legacyId,kind,status:'requires-legacy-adapter',exercises:[]};
      const exercises=kind==='record'?[{kind:'recording',prompt,answer:'completed',prompts:pairs.map(p=>p[0])}]:pairs.map((p,i)=>{
        const base={prompt:prompt+' · '+p[1],answer:p[0]};
        if(kind==='dict')return {kind:'dictation',prompt:prompt+' · '+(i+1),answer:p[0],stimulus:{kind:'tts',value:p[0]}};
        if(kind==='order'&&p[0].trim().split(/\s+/).join(' ')===p[0])return {...base,kind:'order',words:p[0].split(' ')};
        if(kind==='choice'||kind==='listen'){
          const options=[...new Set([kind==='listen'?p[1]:p[0],...lesson.vocabulary.filter(q=>q[0]!==p[0]&&q[1]!==p[1]).map(q=>kind==='listen'?q[1]:q[0])])].slice(0,4);
          if(options.length>=2)return kind==='listen'?{kind:'choice',prompt:prompt+' · '+(i+1),answer:p[1],options,stimulus:{kind:'tts',value:p[0]}}:{...base,kind:'choice',options};
        }
        return {...base,kind:'write'};
      });
      return {legacyId,kind,status:'candidate',exercises};
    });
    return {day:lesson.day,blocks,ready:blocks.every(b=>b.status==='candidate'),original:lesson.original};
  });
}

/** A preview manifest only: never activate a partially converted course. */
export function russianMigrationReport(source){
  const lessons=planRussianMigration(source);
  const pending=lessons.flatMap(l=>l.blocks.filter(b=>b.status!=='candidate').map(b=>({day:l.day,id:b.legacyId,kind:b.kind})));
  return {days:lessons.length,legacyBlocks:lessons.reduce((n,l)=>n+l.blocks.length,0),candidateExercises:lessons.reduce((n,l)=>n+l.blocks.reduce((m,b)=>m+b.exercises.length,0),0),pending,readyForContentReview:pending.length===0};
}

/** Validate candidate blocks using the same engine as imported courses.
 * Never publish this preview or rewrite legacy completion identifiers. */
export function validateRussianMigration(source,engine){
  if(!engine||typeof engine.validate!=='function')throw Error('Universal engine required');
  const plan=planRussianMigration(source);
  const issues=[];
  for(const lesson of plan){
    for(const block of lesson.blocks){
      if(block.status!=='candidate'){issues.push({day:lesson.day,id:block.legacyId,kind:block.kind,reason:'legacy adapter required'});continue;}
      try{engine.validate({title:'Russian migration preview',language:'ru',lessons:[{title:'Day '+lesson.day,exercises:block.exercises}]});}
      catch(error){issues.push({day:lesson.day,id:block.legacyId,kind:block.kind,reason:error.message});}
    }
  }
  return {days:plan.length,issues,readyForContentReview:issues.length===0,readyForActivation:false};
}
