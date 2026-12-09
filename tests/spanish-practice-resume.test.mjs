import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const course=readFileSync(new URL('../mova-spanish-course.mjs',import.meta.url),'utf8').replace(/\s+/g,'').replace(/\x22/g,String.fromCharCode(39)).replace(/,([)\]}])/g,'$1').replace(/;}/g,'}').replace(/\(([a-z])\)=>/g,'$1=>');
test('Spanish practice restores the exact saved task and round for this learner and day',()=>{
 assert.match(course,/constpracticePositionKey=d\+':practice:cursor'/);
 assert.match(course,/constp=artifacts\.get\(practicePositionKey\)/);
 assert.match(course,/Number\.isInteger\(p\.block\).*Number\.isInteger\(p\.round\)/);
 assert.match(course,/return\[p\.block,p\.round\]/);
 assert.match(course,/functionstartPractice\(\)\{const\[i,j\]=savedPracticePosition\(\);go\(i,j\)\}/);
});
test('Spanish practice position is saved on every task or round navigation',()=>{
 assert.match(course,/constposition=\{block:i,round:j,saved_at:newDate\(\)\.toISOString\(\)\}/);
 assert.match(course,/artifacts\.set\(practicePositionKey,position\)/);
 assert.match(course,/positionWrite=positionWrite\.catch\(\(\)=>\{\}\)\.then\(\(\)=>saveArtifact\(d,'practice','cursor',position\)\)/);
 assert.match(course,/functionfirstPendingPosition\(\)/);
 assert.match(course,/if\(n===3&&practiceReady\)startPractice\(\)/);
});
test('Spanish practice does not use a fixed jump to exercise ten',()=>{
 assert.doesNotMatch(course,/go\(9,0\)/);
});
