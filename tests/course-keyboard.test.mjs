import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../mova-course-keyboard.js',import.meta.url),'utf8');
function setup(){
 const events={},body=node(),head=node(),root={id:'lesson-view',dataset:{}};
 function node(){return {children:[],style:{},attrs:{},classList:{add(){},remove(){},contains(){return false}},hidden:false,append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attrs[k]=v},addEventListener(){},contains(x){return this===x||this.children.some(c=>c.contains(x))}}}
 const document={body,head,createElement:node,addEventListener(k,f){events[k]=f}};
 vm.runInNewContext(source,{document,window:{addEventListener(){}},requestAnimationFrame(){},Event:class{constructor(type){this.type=type}},MutationObserver:class{observe(){}}});
 const [toggle,panel]=body.children;
 const field={value:'',selectionStart:0,selectionEnd:0,isConnected:true,matches:()=>true,closest:s=>s.startsWith('#')?root:null,setAttribute(k,v){this[k]=v},setRangeText(v,a,b){this.value=this.value.slice(0,a)+v+this.value.slice(b);this.selectionStart=this.selectionEnd=a+v.length},dispatchEvent(e){this.lastEvent=e.type}};
 const key=k=>panel.children.flatMap(r=>r.children).find(b=>b.textContent===k).onclick();
 return {events,toggle,panel,field,root,key};
}
test('course keyboard is hidden initially, types Russian and Spanish, deletes and closes',()=>{
 const {events,toggle,panel,field,key}=setup();
 assert.equal(panel.hidden,true);assert.equal(toggle.hidden,true);
 events.focusin({target:field});assert.equal(toggle.hidden,false);assert.equal(panel.hidden,true);
 toggle.onclick();assert.equal(panel.hidden,false);toggle.onclick();assert.equal(panel.hidden,true);toggle.onclick();assert.equal(panel.hidden,false);
 key('ё');key('⇧');key('Я');key('␣');key('ES');key('Ñ');key('Á');key('⌫');
 assert.equal(field.value,'ёЯ Ñ');assert.equal(field.lastEvent,'input');
 key('×');assert.equal(panel.hidden,true);
});
test('universal Spanish course selects Spanish layout and readonly fields are excluded',()=>{
 const {events,toggle,panel,field,root,key}=setup();
 root.id='mova-universal-panel';root.dataset.keyboardLanguage='es';
 events.focusin({target:field});key('ñ');assert.equal(field.value,'ñ');
 field.readOnly=true;events.focusin({target:field});assert.equal(toggle.hidden,true);assert.equal(panel.hidden,true);
});
