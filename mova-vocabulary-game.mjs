// The task ID and round limit are part of the existing game history.
const modes={
 translation:{limit:12,column:0,title:['Найди перевод','Encuentra la traducción']},
 listen:{limit:10,column:1,title:['Услышь и выбери','Escucha y elige']},
 letters:{limit:10,title:['Собери слово','Forma la palabra']}
};
export function startVocabularyGame(id,{
 gameStart,shuffle,lesson,gameBody,e,recordGame,button,audio,stopAudio,norm,
 uiLanguage='ru',getGameEpoch,core=window.MovaLessonCore
},replay){
 const es=uiLanguage==='es',mode=modes[id];
 const epoch=gameStart(mode.title[es?1:0]);
 const pool=shuffle(lesson.v.filter(w=>id!=='letters'||Array.from(w[0]).length<=35)).slice(0,mode.limit);
 let index=0;
 function draw(){
  gameBody.replaceChildren();
  if(!pool.length){e('p',es?'Sin palabras para esta actividad.':'Нет подходящих слов для игры.',gameBody);return}
  if(index===pool.length){
   const title=id==='letters'?(es?'✓ ¡Todas las palabras formadas!':'✓ Все слова собраны!'):'✓ '+index+' / '+pool.length;
   e('h3',title,gameBody);
   recordGame(id,index,pool.length);
   button(gameBody,es?'Volver a jugar':'Играть снова',replay);
   return;
  }
  const round=index,w=pool[index];
  const current=()=>gameBody.isConnected!==false&&round===index&&(!getGameEpoch||epoch===getGameEpoch());
  e('p',(es?'Ronda ':'Раунд ')+(index+1)+' / '+pool.length,gameBody);
  if(id==='listen')button(gameBody,es?'🔊 Escuchar':'🔊 Прослушать',()=>{if(current())audio(w[0])});
  else e('h2',w[1],gameBody);
  const msg=e('p','',gameBody);
  msg.setAttribute?.('role','status');
  function answer(value){
   if(!current())return;
   if(id==='listen')stopAudio?.();
   const correct=id==='letters'?core.matchesAnswer(value,w[0],norm):value===w[mode.column];
   if(!correct){msg.textContent=es?'Intenta otra vez':'Попробуй ещё раз';return}
   if(id==='letters')audio(w[0]);
   index++;
   draw();
  }
  const common={parent:gameBody,button,element:e,onAnswer:answer};
  if(id==='letters'){
   core.renderPracticeInput({...common,kind:'order',words:Array.from(w[0]),shuffle,singleWordAsInput:false,
    labels:es?{letterMode:true}:{letterMode:true,space:'Пробел ␣',reset:'Сбросить',check:'Проверить'}});
  }else{
   const expected=w[mode.column];
   const others=shuffle(lesson.v.filter(pair=>pair[mode.column]!==expected)).slice(0,3).map(pair=>pair[mode.column]);
   core.renderPracticeInput({...common,kind:'choice',options:shuffle([expected,...others]),sortChoices:false,makeChoice:button});
  }
 }
 draw();
}
