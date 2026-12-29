import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const directory = fileURLToPath(new URL('../docs/course-rework/es-es-b1/', import.meta.url));

test('Spanish B1 pilot lessons 11–25 each include two long listening texts of at least 250 words', async () => {
  const files = (await readdir(directory))
    .filter(name => /^day-\d{2}-.+-pilot\.json$/.test(name))
    .sort();
  assert.equal(files.length, 60);
  for (const file of files) {
    const day = Number(file.match(/^day-(\d{2})-/)[1]);
    if (day < 11 || day > 25) continue;
    const lesson = JSON.parse(await readFile(path.join(directory, file), 'utf8'));
    const texts = new Set((lesson.exercises || [])
      .filter(exercise => exercise.stimulus?.kind === 'tts')
      .map(exercise => String(exercise.stimulus.value || '').trim())
      .filter(value => value.split(/\s+/).length >= 250));
    assert.ok(texts.size >= 2, `${file}: expected two distinct listening texts of at least 250 words`);
  }
});
