import test from 'node:test';
import assert from 'node:assert/strict';
import { startSpanishListenGame } from '../mova-spanish-listen-game.mjs';
test('listening game plays audio and records completion',()=>{
 const buttons=new Map(),sounds=[],scores=[];
 const gameBody={replaceChildren(){buttons.clear()}};
 startSpanishListenGame({gameStart:()=>{},shuffle:a=>a,lesson:{v:[['hola','привет']]},gameBody,e:(tag,text)=>({textContent:text}),recordGame:(...a)=>scores.push(a),button:(p,t,f)=>buttons.set(t,f),listenGame:()=>{},audio:t=>sounds.push(t)});
 buttons.get('🔊 Прослушать')();
 assert.deepEqual(sounds,['hola']);
 buttons.get('привет')();
 assert.deepEqual(scores,[['listen',1,1]]);
});
