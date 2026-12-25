// The same dialogue can be stored as a Spanish game or a universal draft.
export function renderDialogueWorld(parent,{
 dialogues,checkpoint,save,record,recorded=false,audio,title,language='es',isCurrent
}){
 const {e,b,createSceneState,shuffleItems}=window.MovaLessonCore;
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
   const restart=b(parent,ru?'Начать заново':'Volver a empezar',async()=>{
    if(!active(heading)||restart.disabled)return;
    restart.disabled=true;
    const initial=createSceneState(dialogues);
    try{
     if(await save(initial.snapshot)===false)throw Error('Checkpoint not saved');
    }catch{
     feedback.textContent=error;
     restart.disabled=false;
     return;
    }
    if(active(heading))draw(initial);
   });
   retry.hidden=true;
   async function finish(){
    if(!active(heading)||retry.disabled)return;
    restart.disabled=retry.disabled=true;
    try{
     if(await record(state.scenes.length)===false)throw Error('Score not saved');
     feedback.textContent='';
     retry.hidden=true;
    }catch{
     feedback.textContent=error;
     retry.hidden=false;
    }finally{
     retry.disabled=false;
     restart.disabled=!retry.hidden;
    }
   }
   if(!recorded)finish();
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
   .filter(answer=>answer&&answer!==expected))];
  const feedback=e('p',ru?'Выбери подходящий ответ:':'',parent);
  // Prepare the next cursor without mutating the playable turn until storage succeeds.
  const next=createSceneState(dialogues,state.snapshot);
  next.advance();
  missionChoices(parent,{
   options:[expected,...shuffleItems(alternatives).slice(0,3)],correct:0,shuffle:shuffleItems,
   feedback,language,isCurrent,onSave:()=>save(next.snapshot),
   onAdvance:()=>{
    if(!parent.closest('[hidden]'))audio(expected);
    draw(next);
   }
  });
 }
 draw(createSceneState(dialogues,checkpoint||{}));
}
