export function startSpanishListenGame({gameStart,shuffle,lesson,gameBody,e,recordGame,button,listenGame,audio,initial=null,onState=()=>{}}){
 gameStart("Услышь и выбери");
 const pool=Array.isArray(initial?.pool)&&initial.pool.length<=10&&initial.pool.every(w=>lesson.v.some(p=>JSON.stringify(p)===JSON.stringify(w)))?initial.pool:shuffle(lesson.v).slice(0,10);
 let idx=Math.max(0,Math.min(pool.length,Math.trunc(Number(initial?.idx)||0))),history=Array.isArray(initial?.history)?initial.history:[],restored=initial;
 function round(){
  gameBody.replaceChildren();
  if(idx>=pool.length){onState({pool,idx,history,options:[]});e("h3","✓ "+idx+" / "+pool.length,gameBody);recordGame("listen",idx,pool.length);button(gameBody,"Играть снова",()=>listenGame(true));return;}
  const w=pool[idx],allowed=lesson.v.map(p=>p[1]);
  const options=Array.isArray(restored?.options)&&restored.options.includes(w[1])&&restored.options.every(v=>allowed.includes(v))?restored.options:shuffle([w[1],...shuffle(lesson.v.filter(x=>x[1]!==w[1])).slice(0,3).map(x=>x[1])]);restored=null;
  const save=()=>onState({pool,idx,history:[...history],options});
  e("p","Раунд "+(idx+1)+" / "+pool.length,gameBody);button(gameBody,"🔊 Прослушать",()=>audio(w[0]));const msg=e("p","",gameBody);
  for(const v of options)button(gameBody,v,()=>{history.push({round:idx,answer:v,correct:v===w[1]});if(v===w[1]){idx++;round()}else{msg.textContent="Попробуй ещё раз";save()}});
  save();
 }
 round();
}
