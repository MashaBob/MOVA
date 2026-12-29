import {cp, mkdir, rm} from 'node:fs/promises';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webDir = join(root, 'www');
const excluded = new Set([
  '.git', '.github', '.vercel', 'node_modules', 'www',
  'android', 'ios', 'tests', 'docs', 'scripts', 'supabase'
]);
const excludedFiles = new Set([
  'package.json', 'package-lock.json', 'npm-shrinkwrap.json',
  'capacitor.config.json', '.DS_Store'
]);

await rm(webDir, {recursive: true, force: true});
await mkdir(webDir, {recursive: true});

await cp(root, webDir, {
  recursive: true,
  filter(source) {
    if (source === root) return true;
    const rel = relative(root, source);
    if (!rel || rel.startsWith('..')) return false;
    const parts = rel.split(sep);
    if (parts.some(part => excluded.has(part))) return false;
    if (parts.length === 1 && excludedFiles.has(parts[0])) return false;
    if (parts.some(part => part.startsWith('.env'))) return false;
    return true;
  }
});

console.log('MOVA mobile web bundle prepared in ./www');
