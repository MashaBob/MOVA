import test from 'node:test';
import assert from 'node:assert/strict';
import {convertRussianStandardBlock,inspectRussianMigration} from '../mova-legacy-format-bridge.mjs';
const vocabulary=[['дом','casa','🏠'],['кот','gato'],['чай','té']];
test('Russian question conversion retains exact source coordinates',()=>{
 const [x]=convertRussianStandardBlock(['Escucha','listen',0],vocabulary,2,5);
 assert.equal(x.kind,'choice');assert.equal(x.answer,'casa');assert.equal(x.stimulus.value,'дом');assert.deepEqual(x.source,{day:2,block:5,question:0});
});
test('Migration reports unsupported blocks and preserves materials',()=>{
 const [l]=inspectRussianMigration([{day:1,vocabulary,dialogues:[[['Привет','Hola']]],grammarRows:[['A','B']],exercises:[{prompt:'Escribe',legacyKind:'write',parameters:[0],legacyIndex:0,legacyId:'1:0'},{prompt:'Juego',legacyKind:'custom',parameters:[],legacyIndex:1,legacyId:'1:1'}]}]);
 assert.equal(l.ready,false);assert.equal(l.unsupported[0].id,'1:1');assert.equal(l.exercises[0].answer,'дом');assert.equal(l.vocabulary[0][2].legacyVisual,'🏠');assert.equal(l.vocabulary[0][2].tts,true);assert.equal(l.grammar,'A — B');
});
