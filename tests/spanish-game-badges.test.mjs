import test from 'node:test';
import assert from 'node:assert/strict';
import { refreshSpanishGameBadges } from '../mova-spanish-game-badges.mjs';

test('game badges reflect completion for the current day and reset', () => {
  const btn = {style:{},setAttribute(key,value){this[key]=value}};
  const buttons = new Map([['memory',{btn,label:'Memory'}]]);
  const artifacts = new Map([['1:game:memory',{score:3,total:3}]]);
  refreshSpanishGameBadges(buttons,artifacts,1);
  assert.equal(btn.textContent,'✓ Memory');
  assert.equal(btn.style.fontWeight,'700');
  assert.equal(btn['aria-label'],'Memory — пройдено');
  refreshSpanishGameBadges(buttons,artifacts,2);
  assert.equal(btn.textContent,'Memory');
  assert.equal(btn.style.fontWeight,'');
  assert.equal(btn['aria-label'],'Memory');
  artifacts.set('2:game:memory',{score:0,total:0});
  refreshSpanishGameBadges(buttons,artifacts,2);
  assert.equal(btn.textContent,'Memory');
});
