import test from 'node:test';
import assert from 'node:assert/strict';
import {indexLegacyProgress,spanishTaskIdentity,universalTaskIdentity} from '../mova-course-identity.mjs';
test('Russian block completion never becomes a universal exercise answer',()=>{
 const row={day:3,task:2,correct:false};
 const {answerMap,blockSet}=indexLegacyProgress({answers:[row],blocks:[{day_number:3,block_number:2},{day_number:3,block_number:4}]});
 assert.equal(answerMap.get(universalTaskIdentity(3,2)),row);
 assert.equal(answerMap.has('3:4'),false);
 assert.equal(blockSet.has('3:2'),true);
 assert.equal(blockSet.has('3:4'),true);
});
test('Spanish legacy rounds retain distinct persisted identities',()=>{
 const ids=Array.from({length:12},(_,i)=>Array.from({length:6},(_,r)=>spanishTaskIdentity(1,i,r))).flat();
 assert.equal(new Set(ids).size,72);
 assert.throws(()=>spanishTaskIdentity(30,0,1),RangeError);
});
