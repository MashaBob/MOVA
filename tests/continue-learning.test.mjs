import test from 'node:test';
import assert from 'node:assert/strict';
import { createContinueLearningHandler, selectLatestStartedCourse } from '../mova-continue-learning.mjs';

test('continue learning selects the most recently opened started course', () => {
  const russian = { stamp: 100, open() { return 'russian'; } };
  const spanish = { stamp: 300, open() { return 'spanish'; } };
  const other = { stamp: 200, open() { return 'other'; } };
  assert.equal(selectLatestStartedCourse([russian, spanish, other]), spanish);
});

test('continue learning resumes the selected course instead of opening the catalog', async () => {
  let opened = '';
  let catalogOpened = false;
  const handler = createContinueLearningHandler({
    getLatest: () => ({ open: () => { opened = 'saved lesson'; return 'resumed'; } }),
    refresh: async () => {},
    showCourses: () => { catalogOpened = true; }
  });
  assert.equal(await handler(), 'resumed');
  assert.equal(opened, 'saved lesson');
  assert.equal(catalogOpened, false);
});

test('continue learning refreshes once when course progress is not loaded yet', async () => {
  let latest = null, refreshes = 0, opened = false;
  const handler = createContinueLearningHandler({
    getLatest: () => latest,
    refresh: async () => { refreshes++; latest = { open: () => { opened = true; } }; },
    showCourses: () => assert.fail('catalog should not open when a started course exists')
  });
  await handler();
  assert.equal(refreshes, 1);
  assert.equal(opened, true);
});

test('continue learning falls back to catalog when there is no started course', async () => {
  let catalogOpened = false;
  const handler = createContinueLearningHandler({
    getLatest: () => null,
    refresh: async () => {},
    showCourses: () => { catalogOpened = true; }
  });
  assert.equal(await handler(), false);
  assert.equal(catalogOpened, true);
});
