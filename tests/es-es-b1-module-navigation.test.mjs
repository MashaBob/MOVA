import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {B1_MODULES,isSpainB1Preview,groupB1PreviewLessons} from '../mova-b1-module-navigation.mjs';

const map=JSON.parse(readFileSync(new URL('../docs/course-rework/es-es-b1-course-map.json',import.meta.url),'utf8'));
const rows=Array.from({length:60},(_,i)=>({day:i+1,content:{title:'Lección '+(i+1)}}));

test('runtime preview groups match the reviewed thematic map exactly',()=>{
 assert.deepEqual(B1_MODULES.map(({id,title,days})=>({id,title,days})),map.modules.map(({id,title,days})=>({id,title,days})));
});

test('Spain B1 preview uses seven thematic modules and keeps original lesson identities',()=>{
 const groups=groupB1PreviewLessons(rows);
 assert.equal(groups.length,7);
 assert.equal(groups.reduce((n,g)=>n+g.lessons.length,0),60);
 assert.deepEqual(groups.flatMap(g=>g.lessons.map(x=>x.day)).sort((a,b)=>a-b),rows.map(x=>x.day));
 assert.equal(groups[5].lessons.find(x=>x.day===54).content.title,'Lección 54');
});

test('only a complete Spain B1 course is switched to thematic preview navigation',()=>{
 assert.equal(isSpainB1Preview({language:'es',title:'Español de España B1'},rows),true);
 assert.equal(isSpainB1Preview({language:'es',title:'Español de México A1'},rows),false);
 assert.equal(isSpainB1Preview({language:'es',title:'Español de España B1'},rows.slice(0,59)),false);
});

test('incomplete or renumbered B1 lesson data is rejected',()=>{
 assert.throws(()=>groupB1PreviewLessons(rows.slice(1)),/60 identidades/);
 assert.throws(()=>groupB1PreviewLessons(rows.map((row,i)=>i===0?{...row,day:2}:row)),/identidades/);
});
