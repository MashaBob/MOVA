import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

function fixture(){
 function node(tag){
  const handlers=new Map();
  return {tagName:tag.toUpperCase(),children:[],style:{},dataset:{},textContent:'',value:'',classList:{add(){}},isConnected:true,
   append(...children){for(const child of children){child.previousElementSibling=this.children.at(-1);child.parentElement=this;this.children.push(child)}},
   setAttribute(){},addEventListener(key,fn){if(!handlers.has(key))handlers.set(key,[]);handlers.get(key).push(fn)},
   querySelector(selector){return selector==='[data-next-round]'?this.nextRound||null:null},
   querySelectorAll(){return this.children.filter(n=>n.tagName==='BUTTON')},
   click(){if(!this.disabled)this.onclick?.()},
   press(key='Enter',extra={}){const event={key,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},...extra};for(const fn of handlers.get('keydown')||[])fn(event);return event}
  };
 }
 const window={};
 const sandbox={window,document:{createElement:node}};
 runInNewContext(source('mova-lesson-core.js'),sandbox);
 runInNewContext(source('mova-russian-lesson-setup.js'),sandbox);
 return {core:window.MovaLessonCore,legacy:window.MovaRussianLessonSetup,node};
}

test('standard check button and input submit once on Enter, including when using the shared button factory',()=>{
 const {core,node}=fixture(),parent=node('div'),received=[];
 core.renderPracticeInput({parent,kind:'write',onAnswer:value=>received.push(value)});
 const [input,check]=parent.children;
 input.value='Hola';input.press();assert.deepEqual(received,['Hola']);
 check.click();assert.deepEqual(received,['Hola','Hola']);
 input.press('Enter',{isComposing:true});input.press('Enter',{repeat:true});
 assert.equal(received.length,2);
 parent.nextRound=node('button');let next=0;parent.nextRound.onclick=()=>next++;
 input.press();assert.equal(next,1);assert.equal(received.length,2);
 parent.nextRound.disabled=true;input.press();assert.equal(received.length,3);
});

test('common read-only and Russian draft adapters preserve interaction and review behavior',()=>{
 const {core,legacy,node}=fixture(),parent=node('div');
 const answers={0:{value:'привет',correct:true}},ok=new Set([0]);let persisted=0;const submits=[];
 const check=(...args)=>submits.push(args);
 legacy.renderStandard({ids:[0],words:[['Привет','Hola']],e:core.e,p:parent,type:'write',audio:()=>{},answers,answerCard:core.answerCard,check,norm:core.norm,ok,persist:()=>persisted++,b:core.b});
 const q=parent.children[0],input=q.children.find(n=>n.tagName==='INPUT');
 assert.equal(input.value,'привет');assert.equal(input.placeholder,'Escribe en ruso');assert.equal(input.className,'mova-writing');
 input.value='Привет';input.oninput();assert.equal(answers[0].value,'Привет');assert.equal(answers[0].correct,false);assert.equal(ok.has(0),false);assert.equal(persisted,1);
 input.press();assert.equal(submits.length,1);assert.equal(submits[0][0],0);assert.equal(submits[0][1],'Привет');assert.equal(submits[0][2],'Привет');
 const review=node('div');core.renderPracticeInput({parent:review,kind:'write',readOnly:true,previous:{answer:'Hola'},onAnswer:()=>assert.fail('read only submitted')});
 assert.equal(review.children.length,1);assert.equal(review.children[0].readOnly,true);review.children[0].press();
});

test('Russian choice uses the common option renderer with legacy feedback and task index',()=>{
 const {core,legacy,node}=fixture(),parent=node('div'),received=[];
 const words=[['Привет','Hola'],['Спасибо','Gracias'],['Пока','Adiós'],['Да','Sí']];
 const norm=t=>t.toLowerCase();
 legacy.renderEarly({ids:[0],words,e:core.e,p:parent,type:'choice',audio:()=>{},choice:core.b,check:(j,v,a)=>received.push([j,v,a]),norm,b:core.b,contextPrompts:[],styled:false});
 const buttons=parent.children[0].querySelectorAll('button');
 assert.equal(buttons.length,2);
 buttons.find(b=>b.textContent==='Hola').click();assert.deepEqual(received,[[0,'Hola','Hola']]);
});

test('Spanish and universal exercises continue to use the same common input renderer',()=>{
 for(const path of ['mova-spanish-course.mjs','mova-universal-courses.mjs','mova-russian-lesson-setup.js'])
  assert.match(source(path),/\.renderPracticeInput\(/);
});
