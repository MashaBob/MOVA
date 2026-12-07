import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const edge=readFileSync(new URL('../supabase/functions/mova-health-monitor/index.ts',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const client=readFileSync(new URL('../mova-health-panel.js',import.meta.url),'utf8');
test('health endpoint verifies user session and owner role before reading diagnostics',()=>{
 assert.match(edge,/admin\.auth\.getUser\(token\)/);
 assert.match(edge,/mova_staff/);
 assert.match(edge,/staff\?\.role !== "owner"/);
 assert.ok(edge.indexOf('staff?.role !== "owner"') < edge.indexOf('Promise.all(['));
});
test('health endpoint performs read-only checks for core MOVA services',()=>{
 for(const table of ['courses','mova_auth_attempts','mova_guardian_alerts','mova_nika_wallets','profiles'])assert.ok(edge.includes('"'+table+'"'));
 assert.match(edge,/head:\s*true/);
 assert.doesNotMatch(edge,/\.insert\(|\.update\(|\.delete\(|\.upsert\(/);
});
test('owner dashboard calls the health endpoint and renders escaped results',()=>{
 assert.match(html,/id="mova-health-panel"/);
 assert.match(html,/mova-health-panel\.js\?v=1/);
 assert.match(client,/functions\/v1\/mova-health-monitor/);
 assert.match(client,/esc\(c\.label\)/);
});
