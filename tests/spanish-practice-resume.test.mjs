import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const course=readFileSync(new URL('../mova-spanish-course.mjs',import.meta.url),'utf8');
test('Spanish practice starts at the first unanswered task and round for this learner',()=>{
 assert.match(course,/function firstPendingPosition\(\)\{for\(let i=0;i<count\(d\);i\+\+\)\{for\(let j=0;j<rounds\(d\);j\+\+\)\{const saved=current\(taskKey\(d,i,j\)\);if\(!saved\?\.correct\)return \[i,j\];\}\}\return \[0,0\]\}/);
 assert.match(course,/function startPractice\(\)\{const \[i,j\]=firstPendingPosition\(\);go\(i,j\)\}/);
 assert.match(course,/if\(n===3&&practiceReady\)startPractice\(\)/);
 assert.match(course,/button\(grammarDrill,'6 грамматических заданий →',\(\)=>\{page\(3\);startPractice\(\)\}\)/);
});
test('Spanish practice does not use a fixed jump to exercise ten',()=>{
 assert.doesNotMatch(course,/go\(9,0\)/);
});
