// Preserve persisted identities; Russian block completion is not an exercise answer.
const integer=(n,min=0)=>{if(!Number.isSafeInteger(n)||n<min)throw new RangeError('Invalid learning identity');return n;};
export function spanishTaskIdentity(day,index,round=0){
 integer(day,1);integer(index);integer(round);
 if(round>5||day===30&&round!==0)throw new RangeError('Invalid Spanish round');
 return round===0?index:1000+index*6+round;
}
export function universalTaskIdentity(day,index){return integer(day,1)+':'+integer(index);}
export function russianBlockIdentity(day,block){return integer(day,1)+':'+integer(block);}
export function indexLegacyProgress({answers=[],blocks=[]}={}){
 const answerMap=new Map(),blockSet=new Set();
 for(const row of answers)answerMap.set(universalTaskIdentity(row.day,row.task),row);
 for(const row of blocks)blockSet.add(russianBlockIdentity(row.day_number,row.block_number));
 return {answerMap,blockSet};
}
