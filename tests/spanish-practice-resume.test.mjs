import {createSpanishPracticePosition} from '../mova-spanish-practice-position.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpanishNavigation} from '../mova-spanish-navigation.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const course=readFileSync(new URL('../mova-spanish-course.mjs',import.meta.url),'utf8').replace(/\s+/g,'').replace(/\x22/g,String.fromCharCode(39)).replace(/,([)\]}])/g,'$1').replace(/;}/g,'}').replace(/\(([a-z])\)=>/g,'$1=>');
test('Spanish practice restores the exact saved task and round for this learner and day',()=>{
 const artifacts=new Map([['2:practice:cursor',{block:1,round:2}]]);
 const p=createSpanishPracticePosition({day:2,count:()=>3,rounds:()=>6,taskKey:(d,i,j)=>i*6+j,current:k=>({correct:k<7}),artifacts});
 assert.equal(p.practicePositionKey,'2:practice:cursor');
 assert.deepEqual(p.savedPracticePosition(),[1,2]);
 artifacts.set(p.practicePositionKey,{block:99,round:0});
 assert.deepEqual(p.savedPracticePosition(),[1,1]);
 artifacts.clear();assert.deepEqual(p.savedPracticePosition(),[1,1]);
 assert.match(course,/functionstartPractice\(\)\{const\[i,j\]=savedPracticePosition\(\);go\(i,j\)\}/);
});
test('Spanish practice position is saved on every task or round navigation',()=>{
 assert.match(course,/constposition=window\.MovaLessonCore\.navigationSnapshot\(\{block:i,round:j\}\)/);
 assert.match(course,/artifacts\.set\(practicePositionKey,position\)/);
 assert.match(course,/positionWrite=positionWrite\.catch\(\(\)=>\{\}\)\.then\(\(\)=>saveArtifact\(d,'practice','cursor',position\)\)/);
 assert.match(course,/createSpanishPracticePosition\(\{day:d,count,rounds,taskKey,current,artifacts\}\)/);
 assert.match(course,/isPracticeReady:\(\)=>practiceReady,startPractice:\(\)=>startPractice\(\)/);
});
test('Spanish practice does not use a fixed jump to exercise ten',()=>{
 assert.doesNotMatch(course,/go\(9,0\)/);
});

test('navigation resumes practice only when ready and on practice page',()=>{
 const previous=globalThis.window, previousDocument=globalThis.document;
 const element=()=>({style:{},children:[],attributes:{},append(...children){this.children.push(...children)},setAttribute(k,v){this.attributes[k]=v},textContent:''});
 globalThis.document={createElement:element};
 let selected=0,ready=false,starts=0;const buttons=[];const pages=Array.from({length:6},element);
 globalThis.window={};
 runInNewContext(readFileSync(new URL('../mova-lesson-core.js',import.meta.url),'utf8'),{window:globalThis.window,document:globalThis.document});
 try {const page=createSpanishNavigation({pages,menu:{querySelectorAll:()=>buttons,before(node){assert.equal(node.children.length,2)}},button:(m,t,click)=>buttons.push(Object.assign(element(),{t,click})),day:1,review:false,getSelectedPage:()=>selected,setSelectedPage:n=>{selected=n},isPracticeReady:()=>ready,startPractice:()=>{starts++}});
 assert.equal(buttons.length,6);page(3);assert.equal(starts,0);ready=true;page(2);assert.equal(starts,0);buttons[3].click();assert.equal(starts,1);assert.equal(selected,3);assert.match(buttons[3].textContent,/^✓ /);
 } finally {globalThis.window=previous;if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
});
