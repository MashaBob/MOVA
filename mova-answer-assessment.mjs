// Shared assessment contract. AI evaluation is supplied by an authenticated NIKA server adapter.
export async function assessAnswer({value,expected=[],prompt='',language='',level='',openEnded=false,evaluate}){
 const answer=String(value??'').trim();
 const normalize=v=>String(v??'').normalize('NFC').trim().toLocaleLowerCase().replace(/[.,!?;:¿¡]+/gu,'').replace(/\s+/g,' ');
 if(!answer)return {status:'empty'};
 const variants=(Array.isArray(expected)?expected:[expected]).filter(v=>typeof v==='string'&&v.trim());
 const spanishFirstPerson=/^(?:yo\s+)?(?:vivo|resido|soy|estoy|tengo|trabajo|estudio|hablo|aprendo|quiero|necesito|puedo|prefiero|voy|me llamo)\b/iu;
 const optionalSubject=v=>normalize(v).replace(/^yo\s+/u,'');
 const explicitSubjectRequired=/\b(?:pronombre|pronouns?|subject pronoun|pronombre sujeto)\b|местоимени/iu.test(prompt);
 if(!openEnded&&variants.some(v=>normalize(v)===normalize(answer)||(
  language==='es'&&!explicitSubjectRequired&&spanishFirstPerson.test(normalize(v))&&spanishFirstPerson.test(normalize(answer))&&optionalSubject(v)===optionalSubject(answer)
 )))return {status:'correct',source:'accepted-variant'};
 if(typeof evaluate!=='function')return {status:'pending',source:'manual'};
 try{
  const result=await evaluate({answer,expected:variants,prompt,language,level,openEnded});
  if(!result||!['correct','incorrect','pending'].includes(result.status)||typeof result.explanation!=='string')return {status:'pending',source:'manual'};
  return {status:result.status,source:'nika',explanation:result.explanation.slice(0,4000),correction:typeof result.correction==='string'?result.correction.slice(0,4000):''};
 }catch{return {status:'pending',source:'manual'};}
}

export function createNikaEvaluator({base,key,getSession}={}){
 return async function evaluate(input){
  if(!base||!key||typeof getSession!=='function')throw new Error('NIKA assessment is not configured');
  const session=await getSession();
  if(!session?.access_token)throw new Error('Inicia sesión para comprobar la respuesta');
  const response=await fetch(base.replace(/\/$/,'')+'/functions/v1/mova-answer-assess',{
   method:'POST',
   headers:{Authorization:'Bearer '+session.access_token,apikey:key,'Content-Type':'application/json'},
   body:JSON.stringify(input),
   cache:'no-store'
  });
  let data={};try{data=await response.json()}catch{}
  if(!response.ok)throw new Error(data.error||'No se pudo conectar con NIKA');
  return data;
 };
}

/** Exact game targets use stable IDs, not language-model judgements. */
export function matchesGameTarget(value, expected) {
 return value != null && expected != null && value === expected;
}
/** An unordered collection must contain exactly the requested distinct items. */
export function matchesGameCollection(values, expected) {
 return Array.isArray(values) && Array.isArray(expected) &&
 values.length === expected.length && new Set(values).size === values.length &&
 new Set(expected).size === expected.length &&
 expected.every(item => values.some(value => matchesGameTarget(value,item)));
}
