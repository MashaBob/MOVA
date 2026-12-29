import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const directory = fileURLToPath(new URL('../docs/course-rework/es-es-b1/', import.meta.url));

test('Spanish B1 lessons 11–60 contain three substantial dialogues of twelve turns each', async () => {
  const files = (await readdir(directory))
    .filter(name => /^day-\\d{2}-.+-pilot\\.json$/.test(name))
    .sort();
  assert.equal(files.length, 60);
  const lessons = await Promise.all(files.map(async file => [file, JSON.parse(await readFile(path.join(directory, file), 'utf8'))]));
  for (const [file, lesson] of lessons) {
    const day = Number(file.match(/^day-(\\d{2})-/)[1]);
    if (day < 11) continue;
    assert.equal(lesson.dialogues?.length, 3, `${file}: expected three dialogues`);
    for (const [index, dialogue] of lesson.dialogues.entries()) {
      assert.equal(dialogue.length, 12, `${file}: dialogue ${index + 1} must contain twelve turns`);
      for (const [turn, pair] of dialogue.entries()) {
        assert.ok(Array.isArray(pair) && typeof pair[0] === 'string' && pair[0].trim(), `${file}: dialogue ${index + 1}, turn ${turn + 1} has no Spanish text`);
      }
    }
  }
});
