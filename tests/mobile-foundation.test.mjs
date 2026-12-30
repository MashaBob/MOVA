import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('Capacitor config uses the MOVA app identity and local web bundle', async () => {
  const config = JSON.parse(await read('capacitor.config.json'));
  assert.equal(config.appId, 'com.mova.language');
  assert.equal(config.appName, 'MOVA');
  assert.equal(config.webDir, 'www');
});

test('mobile build dependencies are pinned to the same Capacitor release', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const versions = [
    pkg.dependencies['@capacitor/core'],
    pkg.dependencies['@capacitor/android'],
    pkg.dependencies['@capacitor/ios'],
    pkg.devDependencies['@capacitor/cli']
  ];
  assert.ok(versions.every(version => version === '8.7.2'));
});

test('mobile staging script excludes secrets and native build output', async () => {
  const script = await read('scripts/prepare-mobile.mjs');
  for (const fragment of ["'node_modules'", "'www'", "'android'", "'ios'", "part.startsWith('.env')"]) {
    assert.ok(script.includes(fragment), `Missing exclusion: ${fragment}`);
  }
});

test('main entry includes safe-area viewport and native layout stylesheet', async () => {
  const html = await read('index.html');
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /styles\/native-app\.css/);
});
