import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source = readFileSync(new URL('../mova-account-storage.js', import.meta.url),'utf8');
function setup(){
 class Storage {
  constructor(){this.data=new Map()}
  getItem(k){return this.data.get(String(k)) ?? null}
  setItem(k,v){this.data.set(String(k),String(v))}
  removeItem(k){this.data.delete(String(k))}
 }
 const localStorage=new Storage(), sessionStorage=new Storage(), window={};
 vm.runInNewContext(source,{Storage,localStorage,sessionStorage,window});
 return {localStorage,sessionStorage,setUser:window.movaSetUser};
}
test('account switching preserves isolated progress',()=>{
 const {localStorage:s,setUser}=setup();
 setUser('alice');s.setItem('mova-progress','10');
 setUser('bob');assert.equal(s.getItem('mova-progress'),null);s.setItem('mova-progress','20');
 setUser('alice');assert.equal(s.getItem('mova-progress'),'10');
 setUser('bob');assert.equal(s.getItem('mova-progress'),'20');
});
test('logout hides account data and guest writes are ignored',()=>{
 const {localStorage:s,setUser}=setup();
 setUser('alice');s.setItem('mova-progress','10');setUser(null);
 assert.equal(s.getItem('mova-progress'),null);s.setItem('mova-progress','99');
 assert.equal(s.getItem('mova-progress'),null);
 setUser('alice');assert.equal(s.getItem('mova-progress'),'10');
});
test('deleting progress affects only the current account',()=>{
 const {localStorage:s,setUser}=setup();
 setUser('alice');s.setItem('mova-progress','10');
 setUser('bob');s.setItem('mova-progress','20');s.removeItem('mova-progress');
 assert.equal(s.getItem('mova-progress'),null);
 setUser('alice');assert.equal(s.getItem('mova-progress'),'10');
});
test('unscoped authentication storage and sessionStorage remain usable',()=>{
 const {localStorage:s,sessionStorage:t,setUser}=setup();
 s.setItem('sb-test-auth-token','session');t.setItem('mova-progress','temporary');
 setUser('alice');assert.equal(s.getItem('sb-test-auth-token'),'session');
 assert.equal(t.getItem('mova-progress'),'temporary');
 setUser(null);s.removeItem('sb-test-auth-token');assert.equal(s.getItem('sb-test-auth-token'),null);
});
