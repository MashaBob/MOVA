import test from 'node:test';
import assert from 'node:assert/strict';
import { formatSpanishPracticeProgress } from '../mova-spanish-practice-progress.mjs';
test('practice progress preserves existing labels and rounding', () => {
  assert.equal(formatSpanishPracticeProgress(0, 17), '0 / 17 · 0%');
  assert.equal(formatSpanishPracticeProgress(1, 17), '1 / 17 · 6%');
  assert.equal(formatSpanishPracticeProgress(17, 17), '17 / 17 · 100%');
});
