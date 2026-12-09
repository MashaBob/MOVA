import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const course=readFileSync(new URL('../mova-spanish-course.mjs',import.meta.url),'utf8');
test('Spanish practice restores the exact saved task and round for this learner and day',()=>{
 assert.match(course,/const practicePositionKey=d\+':practice:cursor'/);
 assert.match(course,/const p=artifacts\.get\(practicePositionKey\)/);
 assert.match(course,/Number\.isInteger\(p\.block\).*Number\.isInteger\(p\.round\)/);
 assert.match(course,/return \[p\.block,p\.round\]/);
 assert.match(course,/function startPractice\(\)\{const \[i,j\]=savedPracticePosition\(\);go\(i,j\)\}/);
});
test('Spanish practice position is saved on every task or round navigation',()=>{
 assert.match(course,/const position=\{block:i,round:j,saved_at:new Date\(\)\.toISOString\(\)\}/);
 assert.match(course,/artifacts\.set\(practicePositionKey,position\)/);
 assert.match(course,/positionWrite=positionWrite\.catch\(\(\)=>\{\}\)\.then\(\(\)=>saveArtifact\(d,'practice','cursor',position\)\)/);
 assert.match(course,/function firstPendingPosition\(\)/);
 assert.match(course,/if\(n===3&&practiceReady\)startPractice\(\)/);
});
test('Spanish practice does not use a fixed jump to exercise ten',()=>{
 assert.doesNotMatch(course,/go\(9,0\)/);
});
