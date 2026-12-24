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
   setAttribute(k,v){this[k]=v},closest(selector){return this.parentElement||null},
   typeText(value){this.value=value;for(const fn of handlers.get('input')||[])fn()},
   addEventListener(key,fn){if(!handlers.has(key))handlers.set(key,[]);handlers.get(key).push(fn)},
   querySelector(selector){return selector==='[data-next-round]'?this.nextRound||null:null},
   querySelectorAll(selector){return this.children.filter(n=>n.tagName===(selector==='p'?'P':'BUTTON'))},
   click(){if(!this.disabled)this.onclick?.()},
   press(key='Enter',extra={}){const event={key,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},...extra};for(const fn of handlers.get('keydown')||[])fn(event);return event}
  };
 }
 const writes=[];
 const window={addEventListener(){},movaGameSave:(key,row)=>writes.push({key,row})};
 const sandbox={window,queueMicrotask,document:{createElement:node}};
 runInNewContext(source('mova-lesson-core.js'),sandbox);
 runInNewContext(source('mova-russian-lesson-setup.js'),sandbox);
 runInNewContext(source('mova-special-exercises.js'),sandbox);
 return {core:window.MovaLessonCore,legacy:window.MovaRussianLessonSetup,special:window.MovaSpecialExercises,node,writes};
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

test('day one keeps question order, feedback positions and legacy answer keys',()=>{
 const {core,legacy,node,writes}=fixture(),parent=node('section');
 parent.dataset.movaOriginalTitle='7. Escucha y elige';
 let completions=0;
 legacy.renderQuestions(parent,[['Audio 1','hola',['hola','adiós']],['Audio 2','Привет']],{
  e:core.e,b:core.b,audioButton:()=>{},norm:core.norm,mark:p=>{assert.equal(p,parent);completions++}
 });
 const [first,second,check]=parent.querySelectorAll('button'),input=parent.children.find(n=>n.tagName==='INPUT');
 assert.deepEqual([first.textContent,second.textContent],['hola','adiós']);
 second.click();assert.equal(completions,0);
 first.click();assert.equal(completions,0);
 input.value='Привет!';input.press('Enter',{repeat:true});input.press();
 assert.equal(completions,1);
 assert.equal(check.textContent,'Comprobar');
 let hash=2166136261;
 for(const c of parent.dataset.movaOriginalTitle)hash=Math.imul(hash^c.charCodeAt(0),16777619);
 const base='answer-'+(hash>>>0).toString(36)+'-';
 assert.deepEqual(writes.map(x=>[x.key,x.row.value]),[[base+'1-0','adiós'],[base+'1-0','hola'],[base+'3-1','Привет!']]);
});

test('one-tile words, duplicate letters and spaces retain their identities through reset',()=>{
 const {core,node}=fixture();
 for(const words of [['Пока!'],['А','н','н','а',' ','А'],['Я','из Мексики']]){
  const p=node('div'),received=[];
  core.renderPracticeInput({parent:p,kind:'order',words,singleWordAsInput:false,labels:{letterMode:words.length===6},
   onAnswer:(v,parts)=>received.push([v,Array.from(parts)])});
  const [output,tiles,reset,check]=p.children;
  tiles.children[0].click();tiles.children[0].click();
  assert.equal(output.textContent,words[0]);
  reset.click();assert.equal(output.textContent,'');
  for(const tile of tiles.children)tile.click();
  check.click();
  assert.deepEqual(received,[[words.join(words.length===6?'':' '),words]]);
 }
});

test('written speech fallback uses Enter, requires the full prefix and advances only once',()=>{
 const {core,special,node}=fixture(),parent=node('section'),scores=[];
 let advances=0;
 special.recognize(parent,{expected:'Меня зовут',free:true,norm:core.norm,mark:ok=>scores.push(ok),next:()=>advances++});
 const input=parent.children.find(n=>n.tagName==='INPUT');
 input.value='Меня зовут';input.press();
 input.value='Меня зовутАня';input.press();
 input.value='Меня зовут Аня';input.press('Enter',{isComposing:true});input.press();input.press();
 assert.deepEqual(scores,[false,false,true]);
 assert.equal(advances,1);
});

test('listening permits retry, then locks just that choice group and reuses a single status',()=>{
 const {core,node}=fixture(),parent=node('div'),saved=[];
 const play=core.b(parent,'Play',()=>{});
 const status=core.renderListeningQuestion({parent,options:['uno','dos','uno'],expected:'dos',
  labels:{success:'yes',failure:'retry'},onResult:r=>saved.push([r.answer,r.correct])});
 const [,wrong,right]=parent.querySelectorAll('button');
 wrong.click();assert.equal(status.textContent,'retry');
 assert.equal(right.disabled,false);assert.equal(wrong.dataset.state,'wrong');
 right.click();wrong.click();
 assert.equal(status.textContent,'yes');assert.equal(status.role,'status');
 assert.equal(parent.querySelectorAll('p').length,1);
 assert.ok(!play.disabled);assert.ok(wrong.disabled&&right.disabled);
 assert.deepEqual(saved,[['uno',false],['dos',true]]);
});

test('dictation preserves review and drafts, Enter equals Check, and only explicit variants count',()=>{
 const {core,node}=fixture(),parent=node('section'),events=[];
 const config={parent,expected:['Мой день рождения в мае','В мае мой день рождения'],normalize:core.norm,
  previous:{answer:'В мае мой день рождения',correct:true},
  labels:{success:'ok',failure:'again',check:'Comprobar dictado'},
  onDraft:r=>events.push(['draft',r.answer,r.correct]),onResult:r=>events.push(['result',r.answer,r.correct])};
 const feedback=core.renderListeningQuestion(config);
 const [input,check]=parent.children;
 assert.equal(feedback.textContent,'ok');assert.equal(input.value,config.previous.answer);
 input.typeText('У меня день рождения в мае');assert.equal(feedback.textContent,'');
 input.press('Enter',{defaultPrevented:true});input.press();assert.equal(feedback.textContent,'again');
 input.typeText('В мае мой день рождения!');check.click();assert.equal(feedback.textContent,'ok');
 assert.deepEqual(events.map(([action,,ok])=>[action,ok]),[['draft',false],['result',false],['draft',false],['result',true]]);
 const review=node('div');core.renderListeningQuestion({...config,parent:review,readOnly:true});
 assert.equal(review.querySelectorAll('button').length,0);
 review.children[0].typeText('bad');review.children[0].press();assert.equal(events.length,4);
});
