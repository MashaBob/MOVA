import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

test('Spanish B1 audio explicitly requests Peninsular Spanish', async () => {
  const helper = await readFile(new URL('mova-spanish-b1-audio.mjs', root), 'utf8');
  assert.match(helper, /SPAIN_LOCALE = "es-ES"/);
  assert.match(helper, /lang: SPAIN_LOCALE/);
  assert.match(helper, /playSpanishB1Audio/);
  assert.match(helper, /prepareSpanishB1Audio/);
});

test('shared Spanish audio downloader keeps Mexico as its backward-compatible default', async () => {
  const helper = await readFile(new URL('mova-spanish-audio.mjs', root), 'utf8');
  assert.match(helper, /locale = "es-MX"/);
  assert.match(helper, /lang: locale/);
});

test('TTS browser fallback prefers an exact locale voice before language-only fallback', async () => {
  const source = await readFile(new URL('mova-tts.js', root), 'utf8');
  assert.match(source, /v\.lang\.toLowerCase\(\)===u\.lang\.toLowerCase\(\)/);
});
