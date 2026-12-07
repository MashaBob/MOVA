import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const panel=readFileSync(new URL('../mova-guardian-panel.js',import.meta.url),'utf8');

test('Guardian panel is mounted in the owner hub with cache-versioned assets',()=>{
 assert.match(html,/<section[^>]+id="mova-guardian-panel"/);
 assert.match(html,/mova-guardian-panel\.js\?v=2/);
 assert.match(html,/styles\/guardian\.css\?v=2/);
 assert.match(html,/data-guardian-events/);
 assert.match(html,/data-guardian-alerts/);
});

test('Guardian client uses authenticated dashboard endpoint and owner session',()=>{
 assert.match(panel,/MovaBackend\.getSession\(\)/);
 assert.match(panel,/functions\/v1\/mova-guardian-dashboard/);
 assert.match(panel,/Authorization:\s*'Bearer '\s*\+session\.access_token/);
 assert.match(panel,/Esta cuenta no tiene permisos de propietaria/);
});

test('Guardian activity renders email and outcome as escaped text',()=>{
 assert.match(panel,/esc\(e\.email\)/);
 assert.match(panel,/Acceso correcto/);
 assert.match(panel,/Acceso rechazado/);
 assert.match(panel,/failure_reason/);
});

test('Guardian refresh control and owner view activation trigger reload',()=>{
 assert.match(panel,/data-guardian-refresh/);
 assert.match(panel,/MutationObserver/);
});
