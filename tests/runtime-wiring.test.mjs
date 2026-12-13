import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
test('local JavaScript entry points in index exist',()=>{
 const html=readFileSync(new URL('index.html',root),'utf8');
 const scripts=[...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>m[1]).filter(s=>! /^(?:https?:|\/\/|data:)/i.test(s));
 assert.ok(scripts.length>0);
 for(const src of scripts){const path=src.split(/[?#]/)[0].replace(/^\//,'');assert.ok(existsSync(new URL(path,root)), 'Missing script: '+src);}
});
