import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpanishGameGrid } from '../mova-spanish-game-grid.mjs';
test('grid preserves parent, columns and spacing', () => {
  const parent = {};
  const grid = {style:{}};
  const e = (tag, label, p) => {
    assert.equal(tag,'div'); assert.equal(label,''); assert.equal(p,parent);
    return grid;
  };
  for (const n of [2,3,4,6]) {
    assert.equal(createSpanishGameGrid(e,parent,n),grid);
    assert.equal(grid.style.cssText,'display:grid;grid-template-columns:repeat('+n+',minmax(0,1fr));gap:6px;margin:12px 0');
  }
});
