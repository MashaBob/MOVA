import {cp, mkdir, readdir, rm} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webDir = join(root, 'www');
const excluded = new Set([
  '.git', '.github', '.vercel', 'node_modules', 'www',
  'android', 'ios', 'tests', 'docs', 'scripts', 'supabase',
  'package.json', 'package-lock.json', 'npm-shrinkwrap.json',
  'capacitor.config.json', '.DS_Store'
]);

await rm(webDir, {recursive: true, force: true});
await mkdir(webDir, {recursive: true});

for (const entry of await readdir(root, {withFileTypes: true})) {
  if (excluded.has(entry.name) || entry.name.startsWith('.env')) continue;
  await cp(join(root, entry.name), join(webDir, entry.name), {
    recursive: true,
    filter(source) {
      const relativePath = source.slice(root.length + 1);
      return !relativePath.split(/[\\/]/).some(part =>
        part === 'node_modules' || part === '.git' || part.startsWith('.env')
      );
    }
  });
}

console.log('MOVA mobile web bundle prepared in ./www');
