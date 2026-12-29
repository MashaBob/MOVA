import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../mova-spanish-course.mjs',import.meta.url),'utf8').replace(/\s+/g,'').replace(/\x22/g,String.fromCharCode(39)).replace(/,([)\]}])/g,'$1').replace(/;}/g,'}').replace(/\(([a-z])\)=>/g,'$1=>');
test('Spanish students can open any loaded lesson day without completion gating',()=>{
 assert.match(source,/functionchooseDay\(day\)\{if\(!valid\(\)\|\|!dayButtons\.has\(day\)\)return;/);
 assert.doesNotMatch(source,/!readOnly&&day>nextDay\(\)/);
 assert.match(source,/item\.button\.disabled=false/);
});
test('Spanish lesson content still loads from the published course lesson rows',()=>{
 assert.match(source,/from\('mova_language_lessons'\)\.select\('day,content'\)/);
 assert.match(source,/functiondraw\(d\)/);
});

test('Spanish lesson renders all sections after normalizing grammar and routes vocabulary to dialogues',()=>{
 assert.match(source,/normalizeGrammarRules\(lesson\.grammar_details,detailedGrammar\[d-1\]\)/);
 assert.match(source,/constpages=\[gram,vocab,dia,practice,game,audioBlock,extra,resultPanel,mission\]/);
 assert.match(source,/onDialogues:\(\)=>page\(2\)/);
});
