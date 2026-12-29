import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const directory = fileURLToPath(new URL('../docs/course-rework/es-es-b1/', import.meta.url));

test('Spanish B1 pilot has 60 lessons with exactly nine exercises each', async () => {
  const files = (await readdir(directory))
    .filter(name => /^day-\d{2}-.+-pilot\.json$/.test(name))
    .sort();
  assert.equal(files.length, 60, 'Expected one pilot JSON for each of the 60 days');

  const lessons = await Promise.all(files.map(async file => [file, JSON.parse(await readFile(path.join(directory, file), 'utf8'))]));
  const expectedCount = lessons[0][1].exercises?.length;
  assert.ok(Number.isInteger(expectedCount) && expectedCount >= 9, 'Pilot lessons must contain at least nine exercises');

  for (const [file, lesson] of lessons) {
    assert.equal(lesson.exercises?.length, expectedCount, `${file}: exercise count differs from the pilot standard (${expectedCount})`);
    const refs = (lesson.layout || [])
      .filter(item => /^exercises:\\d+$/.test(item))
      .map(item => Number(item.split(':')[1]));
    assert.deepEqual(refs.sort((a, b) => a - b), Array.from({length: expectedCount}, (_, index) => index),
      `${file}: layout must reference every exercise exactly once`);
    assert.equal(new Set(refs).size, expectedCount, `${file}: duplicate exercise layout reference`);
  }
});
