(()=>{
 const lesson=window.MovaRussianLessonSetup,core=window.MovaLessonCore;
 const {root,words,phrases,e,b,answerCard,section,audio,norm,tasks}=lesson.setup(30,{sceneAudio:true});
 const examQuestions=[
  ["Я ___ в городе.", "живу", ["живёшь", "живёт"]],
  ["Она ___ музыку.", "любит", ["люблю", "любим"]],
  ["Мне ___ помощь.", "нужна", ["нужен", "нужно"]],
  ["У меня ___ ноги.", "болят", ["болит", "болеть"]],
  ["Я хочу ___.", "воду", ["вода", "воды"]],
  ["Мы едем ___ автобусе.", "на", ["в", "у"]],
  ["Два ___.", "градуса", ["градус", "градусов"]],
  ["Пять ___.", "градусов", ["градуса", "градус"]],
  ["Она очень ___.", "добрая", ["добрый", "добрые"]],
  ["Мне ___ фильмы.", "нравятся", ["нравится", "нравиться"]]
 ];
 const storageKey='mova-day30-done-v6';
 // The editor can later rename sections. Cloud keys use the original titles.
 const originalTitles=tasks.map(task=>task[0]);
 function objectiveBlocks(){
  return tasks.slice(0,4).map(([title,type,...ids],i)=>{
   let local;
   try{local=JSON.parse(localStorage.getItem('mova-day30-answers-'+i))}catch{}
   const heading=(i+1)+' / '+tasks.length+' · '+originalTitles[i];
   let correct=0;
   ids.forEach((id,j)=>{
    if(local?.[j]){
     if(local[j].correct===true)correct++;
     return;
    }
    // A fresh device may have only the existing checked answer in the cloud.
    // Listening has a feedback paragraph only. Other tasks also have a prompt.
    const key=core.answerDraftKey(heading,type==='listen'?j:2*j+1,j);
    let value;
    try{value=JSON.parse(window.movaGameRead?.(key)||'null')?.value}catch{}
    if(typeof value!=='string')return;
    const expected=type==='examgrammar'?examQuestions[j][1]:words[id][type==='write'?0:1];
    if(core.evaluateAnswer(value,expected,norm))correct++;
   });
   return {title,total:ids.length,correct};
  });
 }

 window.MovaRussianRender.register(30,function(){
  lesson.prepare(root,e,phrases);
  e('p','DÍA 30 · A0 · 75–90 MIN',root);
  e('h2','Финальный экзамен · Examen final MOVA',root);
  const done=new Set(core.readCompleted(localStorage.getItem(storageKey),tasks.length));
  const progress=e('p','',root);
  progress.style.cssText='color:#4d7c94;font-size:13px';
  const nav=e('div','',root);
  nav.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:16px 0';
  const navButtons=[],stage=e('div','',root);
  const {selectPage,update,mark,clear}=core.createLessonState({navButtons,progress,done,tasks,stage,storageKey});
  update();
  function intro(){
   lesson.renderIntro({
    selectPage,clear,section,stage,e,b,title:'Examen final MOVA',
    description:'Cinco bloques. Responde sin consultar las tarjetas. La conversación es práctica oral, no una calificación automática de pronunciación.',
    beforeStart:p=>{
     tasks.forEach((t,i)=>{
      const c=e('div','',p);
      c.style.cssText='border:1px solid #9acbd1;border-radius:16px;padding:12px;margin:10px 0';
      b(c,(done.has(i)?'✓ ':'')+(i+1)+' · '+t[0],()=>practice(i));
     });
     b(p,'Resultados',results);
    }
   });
  }
  function grammar({p,answers,check}){
   examQuestions.forEach(([prompt,answer,opts],j)=>{
    const q=e('div','',p);
    e('p',prompt,q);
    const f=e('p',answers[j]?.correct?'✓ Correcto':'',q);
    check.bindQuestion(j,answer,f);
    core.renderPracticeInput({
     parent:q,kind:'choice',options:[answer,...opts],readOnly:!!window.movaReviewMode,
     onAnswer:v=>check(j,v,answer,f),
     makeChoice:(parent,v,submit)=>answerCard(parent,v,submit,()=>norm(v)===norm(answer))
    });
   });
  }
  function oral({p,i}){
   e('p','Conversación final: presentación, vida cotidiana y situaciones reales.',p);
   lesson.renderNika({p,root,e,b,mark,i,
    statusText:'Habla en ruso. Puedes pedir ayuda en español.',instructions:"Examen oral de ruso A1. Haz una pregunta por turno sobre presentación, rutina, compras, transporte y aficiones. No des respuestas modelo antes de que el alumno responda. Al final comenta en español sus fortalezas y errores. No diagnostiques ni recomiendes tratamientos.",firstPrompt:'Explica primero en español la actividad actual y empieza la práctica en ruso.',minimumTurns:3
   });
  }
  function practice(i){
   lesson.renderPractice({
    day:30,i,selectPage,pageFor:()=>0,clear,setIndex:()=>{},tasks,section,stage,norm,mark,b,
    handlers:{examgrammar:grammar,nika:oral},
    standard:state=>lesson.renderStandard({...state,words,e,audio,answerCard,norm,b}),
    onNext:(index,forward)=>forward?(index<tasks.length-1?practice(index+1):results()):practice(index)
   });
  }
  function results(){
   selectPage(1);
   clear();
   const p=section(stage,'Resultados del examen');
   const oralPassed=()=>done.has(4)||core.readCompleted(localStorage.getItem(storageKey),tasks.length).includes(4);
   const exam=window.MovaSpecialExercises.finalExam({
    blocks:objectiveBlocks,oralPassed,accountId:window.movaCertificateIdentity?.id,
    readOnly:!!window.movaCourseOwner,
    isCurrent:()=>p.isConnected&&activeCourse===0&&activeDay===30,
    previousDaysComplete:()=>core.russianCourseProgress(k=>localStorage.getItem(k)).counts
     .slice(0,29).every((n,i)=>n===core.russianTotals[i])
   });
   const report=exam.report(),score=report.percent;
   exam.renderRows(e('div','',p),report);
   core.renderLessonResult(e('h2','',p),{
    done:report.correct,total:report.total,percent:score,finished:report.correct===report.total
   },{suffix:' · ejercicios objetivos'});
   e('p',oralPassed()?'Conversación realizada · sin nota automática':'Conversación pendiente',p);
   b(p,'Volver al examen',intro);
   if(exam.eligible(score)){
    const c=section(p,'Certificado de finalización MOVA');
    exam.certificate(c,{course:'Ruso en 30 días',score});
    const finish=b(c,'Finalizar curso',()=>{
     if(!exam.eligible(score))return;
     saved.progress=100;
     save();
     finish.disabled=true;
     e('p','✓ Curso finalizado',c);
    });
   }else e('p','Completa los días 1–29, consigue al menos 80% en el examen y realiza la conversación final.',p);
  }
  navButtons.push(b(nav,'01 · Examen',intro),b(nav,'02 · Resultados',results));
  if(new URLSearchParams(location.search).get('prepareAudio')==='1'){
   const status=e('p','',nav);status.id='mova-prepare-status';
   b(nav,'Preparar audios del día 30',async()=>{
    try{status.textContent='Preparando…';status.textContent='✓ '+await window.movaPrepareAudio()+' audios preparados'}
    catch(err){status.textContent=err.message}
   });
  }
  intro();
 });
})();
