import test from 'node:test';
import assert from 'node:assert/strict';
import { startSpanishWordSearch } from '../mova-spanish-word-search.mjs';
test('word search handles vocabulary without eligible words', () => {
  const messages=[], gameBody={};
  startSpanishWordSearch({gameStart:t=>messages.push(t),shuffle:a=>a,lesson:{v:[['yo','я']]},gameBody,e:(tag,text,parent)=>{assert.equal(parent,gameBody);messages.push(text)},gameGrid:()=>assert.fail('no grid'),button:()=>assert.fail('no buttons'),recordGame:()=>assert.fail('no score')});
  assert.deepEqual(messages,['Sopa de letras · суп из букв','Для этой темы нет подходящих слов.']);
});
