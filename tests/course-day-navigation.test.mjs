import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../app-v41.js',import.meta.url),'utf8');
test('students start a course at day one rather than a progress-gated next day',()=>{
 assert.match(app,/activeDay=1;renderLesson\(\);show\('lesson'\)/);
});
test('all course day navigation buttons are enabled and selectable',()=>{
 assert.match(app,/document\.querySelectorAll\('#day-list \\[data-day\\]'\)/);
 assert.match(app,/b\.disabled=false/);
 assert.match(app,/activeDay=Number\(b\.dataset\.day\);localStorage\.setItem\('mova-last-day'/);
});
