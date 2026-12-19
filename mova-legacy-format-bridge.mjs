// Convert standard Russian vocabulary questions without treating block completion as answers.
export function convertRussianStandardBlock(block, vocabulary, day, blockIndex){
 const [title,type,...ids]=block;
 if(type==='record'&&ids.length&&ids.every(id=>Number.isInteger(id)&&typeof vocabulary[id]?.[0]==='string')){
  return [{kind:'recording',prompt:title,answer:'completed',prompts:ids.map(id=>vocabulary[id][0]),source:{day,block:blockIndex,question:0},requiresReview:true}];
 }
 if(!['write','choice','listen','dict','order'].includes(type))throw Error('Unsupported legacy block '+day+':'+blockIndex+' ('+type+')');
 if(!ids.length)throw Error('Empty legacy block '+day+':'+blockIndex);
 return ids.map((id,question)=>{
  const word=vocabulary[id];
  if(!Number.isInteger(id)||!Array.isArray(word)||typeof word[0]!=='string'||typeof word[1]!=='string')throw Error('Invalid vocabulary reference');
  const [ru,es]=word;
  const source={day,block:blockIndex,question};
  if(type==='choice'||type==='listen'){
   const options=[...new Set([es,vocabulary[(id+3)%vocabulary.length][1],vocabulary[(id+7)%vocabulary.length][1]])];
   if(options.length<2)throw Error('Insufficient distinct options');
   return {kind:'choice',prompt:type==='listen'?'Escucha y elige la traducción':ru,answer:es,options,stimulus:{kind:'tts',value:ru},source};
  }
  if(type==='dict')return {kind:'dictation',prompt:'Escucha y escribe en ruso',answer:ru,stimulus:{kind:'tts',value:ru},source};
  if(type==='order')return {kind:'order',prompt:title,answer:ru,words:ru.split(' '),source};
  return {kind:'write',prompt:es,answer:ru,source};
 });
}

export function convertRussianMaterials(lesson){
 const vocabulary=lesson.vocabulary.map(([ru,es,visual])=>[ru,es,{tts:true,...(typeof visual==='string'&&visual?(/^https:\/\//i.test(visual)?{image:visual}:{legacyVisual:visual}):{})}]);
 const dialogues=lesson.dialogues.map(dialogue=>dialogue.map(pair=>[pair[0],pair[1]]));
 const grammar=lesson.grammarRows.map(row=>Array.isArray(row)?row.join(' — '):String(row)).join('\n');
 return {vocabulary,dialogues,...(grammar.trim()?{grammar}:{})};
}
export function inspectRussianMigration(lessons){
 return lessons.map(lesson=>{
  const exercises=[],unsupported=[];
  for(const block of lesson.exercises){
   try{exercises.push(...convertRussianStandardBlock([block.prompt,block.legacyKind,...block.parameters],lesson.vocabulary,lesson.day,block.legacyIndex));}
   catch(error){unsupported.push({id:block.legacyId,kind:block.legacyKind,reason:error.message});}
  }
  return {day:lesson.day,...convertRussianMaterials(lesson),exercises,unsupported,ready:unsupported.length===0};
 });
}
