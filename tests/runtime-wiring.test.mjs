import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
test('local JavaScript entry points in index exist',()=>{
 const html=readFileSync(new URL('index.html',root),'utf8');
 const scripts=[...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>m[1]).filter(s=>! /^(?:https?:|\/\/|data:)/i.test(s));
 assert.ok(scripts.length>0);
 for(const src of scripts){const path=src.split(/[?#]/)[0].replace(/^\//,'');assert.ok(existsSync(new URL(path,root)), 'Missing script: '+src);}
});

test('static local module imports resolve to existing files',()=>{
 const dir=fileURLToPath(root);
 const files=readdirSync(dir,{recursive:true}).filter(p=>p.endsWith('.mjs')&&!p.startsWith('.git/')&&!p.startsWith('node_modules/'));
 for(const file of files){const source=readFileSync(resolve(dir,file),'utf8');
 for(const match of source.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?:[^\n;]*?\s+from\s*)?['"](\.{1,2}\/[^'"]+)['"]/g)){
 const target=resolve(dirname(resolve(dir,file)),match[1].split(/[?#]/)[0]);
 assert.ok(existsSync(target),file+' imports missing '+match[1]);
 }}
});
