// Convert standard Russian vocabulary questions without treating block completion as answers.
export function convertRussianStandardBlock(block, vocabulary, day, blockIndex){
 const [title,type,...ids]=block;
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
