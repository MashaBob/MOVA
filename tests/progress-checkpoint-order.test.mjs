import test from 'node:test';
import assert from 'node:assert/strict';
import { createProgressService } from '../mova-progress-service.mjs';

test('older queued checkpoint cannot overwrite newer cached checkpoint', () => {
 const previous=globalThis.localStorage;
 const map=new Map();
 globalThis.localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 try {
  const service=createProgressService({currentUser:'student'});
  const newer={day:2,block:5,saved_at:'2026-12-18T12:00:02.000Z'};
  const older={day:1,block:1,saved_at:'2026-12-18T12:00:01.000Z'};
  service.cache('student','course',newer);
  service.cache('student','course',older);
  assert.deepEqual(service.read('student','course'),newer);
  service.cache('other','course',older);
  assert.equal(service.read('other','course'),null);
 } finally { if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous; }
});
