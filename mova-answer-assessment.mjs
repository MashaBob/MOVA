// Shared assessment contract. AI evaluation is supplied by an authenticated server adapter.
export async function assessAnswer({value,expected=[],prompt='',language='',level='',openEnded=false,evaluate}){
 const answer=String(value??'').trim();
 const normalize=v=>String(v??'').normalize('NFC').trim().toLocaleLowerCase().replace(/\s+/g,' ').replace(/[.!?]+$/u,'');
 if(!answer)return {status:'empty'};
 const variants=(Array.isArray(expected)?expected:[expected]).filter(v=>typeof v==='string'&&v.trim());
 if(!openEnded&&variants.some(v=>normalize(v)===normalize(answer)))return {status:'correct',source:'accepted-variant'};
 if(typeof evaluate!=='function')return {status:'pending',source:'manual'};
 try{
 const result=await evaluate({answer,expected:variants,prompt,language,level,openEnded});
 if(!result||!['correct','incorrect','pending'].includes(result.status)||typeof result.explanation!=='string')return {status:'pending',source:'manual'};
 return {status:result.status,source:'nika',explanation:result.explanation.slice(0,4000),correction:typeof result.correction==='string'?result.correction.slice(0,4000):''};
 }catch{return {status:'pending',source:'manual'};}
}
