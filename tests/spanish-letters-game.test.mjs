import test from 'node:test';
import assert from 'node:assert/strict';
import { startSpanishLettersGame } from '../mova-spanish-letters-game.mjs';
test('word assembly preserves space tile, reset, audio and score', () => {
  const make=()=>({children:[],querySelectorAll(){return this.children},replaceChildren(){this.children=[]}});
  const gameBody=make(),scores=[],sounds=[];
  const e=(tag,text,parent)=>{const n={...make(),tag,textContent:text};parent.children.push(n);return n};
  const button=(parent,label,fn)=>{const n={textContent:label,fn,disabled:false};parent.children.push(n);return n};
  startSpanishLettersGame({gameStart:()=>{},shuffle:a=>a,lesson:{v:[['a b','test']]},gameBody,e,recordGame:(...a)=>scores.push(a),button,lettersGame:()=>{},norm:s=>s,audio:s=>sounds.push(s)});
  const tiles=gameBody.children.find(n=>n.tag==='div').children;
  const click=label=>gameBody.children.find(n=>n.textContent===label).fn();
  tiles[0].fn();click('Сбросить');assert.equal(tiles[0].disabled,false);
  assert.equal(tiles[1].textContent,'Пробел ␣');
  tiles.forEach(t=>t.fn());click('Проверить');
  assert.deepEqual(sounds,['a b']);assert.deepEqual(scores,[['letters',1,1]]);
});
