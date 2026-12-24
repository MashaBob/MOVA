import test from 'node:test';
import assert from 'node:assert/strict';
import { startSpanishTranslationGame } from '../mova-spanish-translation-game.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync(new URL('../mova-lesson-core.js',import.meta.url),'utf8'),{window});
test('wrong answers retry; correct answers complete and record game', () => {
  const buttons = new Map(), nodes = [], scores = [];
  const gameBody = {replaceChildren(){buttons.clear();nodes.length=0}};
  let title, restarted=false;
  startSpanishTranslationGame({core:window.MovaLessonCore,
    gameStart(t){title=t}, shuffle:a=>a,
    lesson:{v:[['hola','привет'],['adiós','пока']]},gameBody,
    e(tag,text){const node={tag,textContent:text};nodes.push(node);return node},
    recordGame(...args){scores.push(args)},
    button(parent,label,fn){buttons.set(label,fn);return {}},
    matchGame(){restarted=true}
  });
  assert.equal(title,'Найди перевод');
  buttons.get('adiós')();
  assert.equal(nodes.at(-1).textContent,'Попробуй ещё раз');
  assert.equal(scores.length,0);
  buttons.get('hola')();
  buttons.get('adiós')();
  assert.deepEqual(scores,[['translation',2,2]]);
  buttons.get('Играть снова')();
  assert.equal(restarted,true);
});
