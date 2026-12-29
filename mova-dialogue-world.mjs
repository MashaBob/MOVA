// The same dialogue can be stored as a Spanish game or a universal draft.
export function renderDialogueWorld(parent,{
 dialogues,checkpoint,save,record,recorded=false,audio,stopAudio=()=>{},title,language='es',isCurrent
}){
 const {e,b,createSceneState,shuffleItems,renderPracticeInput,norm}=window.MovaLessonCore;
 const {missionChoices,worldRoom}=window.MovaSpecialExercises;
 const ru=language==='ru',plain=line=>Array.isArray(line)?line[0]:line;
 const active=node=>node.isConnected&&isCurrent();
 const error=ru?'Не удалось сохранить. Попробуй снова.':'No se pudo guardar. Intenta de nuevo.';
 function draw(state){
  parent.replaceChildren();
  if(!state.scenes.length){
   e('p',ru?'Нет диалогов для игры.':'No hay diálogos para jugar.',parent);
   return;
  }
  if(!state.current){
   const heading=e('h3',ru?'✓ Все ситуации пройдены':'✓ Situaciones completadas',parent);
   const feedback=e('p','',parent);
   feedback.setAttribute('role','status');
   const retry=b(parent,ru?'Повторить сохранение':'Reintentar guardar',finish);
   let finishing=null;
   const restart=b(parent,ru?'Начать заново':'Volver a empezar',async()=>{
    if(!active(heading)||restart.disabled)return;
    restart.disabled=true;
    try{
     if(finishing&&await finishing===false)throw Error('Score not saved');
     const initial=createSceneState(dialogues);
     if(await save(initial.snapshot)===false)throw Error('Checkpoint not saved');
     if(active(heading))draw(initial);
    }catch{
     feedback.textContent=error;
     restart.disabled=false;
    }
   });
   retry.hidden=true;
   async function finish(){
    if(!active(heading)||finishing)return finishing;
    retry.disabled=true;
    finishing=(async()=>{
     try{
      if(await record(state.scenes.length)===false)throw Error('Score not saved');
      restart.disabled=false;
      feedback.textContent='';
      retry.hidden=true;
      return true;
     }catch{
      feedback.textContent=error;
      restart.disabled=true;
      retry.hidden=false;
      return false;
     }finally{
      retry.disabled=false;
      finishing=null;
     }
    })();
    return finishing;
   }
   if(!recorded)void finish();
   return;
  }
  const {scene,turn,lines}=state.current;
  const question=plain(lines[turn]),expected=plain(lines[turn+1]);
  worldRoom(parent,{title,deskLabel:'NIKA · MOVA'});
  e('p',(ru?'Ситуация ':'Situación ')+(scene+1)+' / '+state.scenes.length,parent);
  e('p',(ru?'Собеседник: ':'')+question,parent);
  b(parent,ru?'🔊 Прослушать':'Escuchar',()=>audio(question));
  const alternatives=[...new Set(state.scenes.filter((_,i)=>i!==scene)
   .map(rows=>plain(rows[Math.min(turn+1,rows.length-1)]))
   .filter(answer=>answer&&norm(answer)!==norm(expected)))];
  const feedback=e('p',ru&&alternatives.length?'Выбери подходящий ответ:':'',parent);
  // A turn with no distractors uses the same save, retry and stale-event guards.
  const next=createSceneState(dialogues,state.snapshot);
  next.advance();
  const controls=[];
  const {submit}=missionChoices(parent,{
   options:alternatives.length?[expected,...shuffleItems(alternatives).slice(0,3)]:[],
   correct:0,shuffle:shuffleItems,feedback,language,isCurrent,controls,
   onAttempt:stopAudio,onSave:()=>save(next.snapshot),onAdvance:()=>draw(next)
  });
  if(!alternatives.length){
   const translation=Array.isArray(lines[turn+1])&&lines[turn+1][1];
   if(translation)e('p',(ru?'Переведи ответ — ':'Traduce la respuesta — ')+translation,parent);
   const input=renderPracticeInput({
    parent,kind:'write',advanceOnEnter:false,
    labels:ru?{placeholder:'Твой ответ',check:'Проверить'}:{},
    button(...args){const btn=b(...args);controls.push(btn);return btn},
    onAnswer:value=>submit(norm(value)===norm(expected)?0:-1)
   });
   controls.push(input);
  }
 }
 draw(createSceneState(dialogues,checkpoint||{}));
}
