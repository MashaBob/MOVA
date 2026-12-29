import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const map=JSON.parse(readFileSync(new URL('../docs/course-rework/es-es-b1-course-map.json',import.meta.url),'utf8'));

test('B1 student navigation is thematic, not a 60-day calendar',()=>{
  assert.equal(map.studentFacingNavigation,'modules');
  assert.equal(map.modules.length,7);
  assert.ok(map.modules.every(module=>module.title&&!/^D[ií]a\\s+\\d+/i.test(module.title)));
});

test('B1 thematic map preserves all 60 internal lesson identities exactly once',()=>{
  const lessons=map.modules.flatMap(module=>module.lessons);
  const ids=lessons.map(lesson=>lesson.internalDay);
  assert.equal(lessons.length,60);
  assert.equal(new Set(ids).size,60);
  assert.deepEqual([...ids].sort((a,b)=>a-b),Array.from({length:60},(_,i)=>i+1));
  assert.ok(lessons.every(lesson=>lesson.internalId===`day-${String(lesson.internalDay).padStart(2,'0')}`));
});

test('B1 module mapping is explicitly preview-only',()=>{
  assert.equal(map.status,'PREVIEW_ONLY_NOT_CONNECTED_TO_PRODUCTION_NAVIGATION');
});
