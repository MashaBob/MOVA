import test from 'node:test';
import {renderListening} from '../mova-universal-practice.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

function fixture(){
 function node(tag){
  const handlers=new Map();
  return {tagName:tag.toUpperCase(),children:[],style:{},dataset:{},textContent:'',value:'',classList:{add(){}},isConnected:true,
   replaceChildren(...children){this.children=[];this.append(...children)},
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

test('matching restores valid IDs once, keeps selection on a miss and ignores old controls',()=>{
 const {special,node}=fixture(),grid=node('div'),matches=[],attempts=[];
 let finished=0;
 const game=special.matching(grid,{pairs:[['A','a'],['B','b'],['C','c']],shuffle:ids=>ids.reverse(),
  onAttempt:(ok,id)=>attempts.push([ok,id]),onMatch:ids=>matches.push([...ids]),onFinish:()=>finished++});
 const [left,right]=grid.children,stale=left.children[0];
 game.restore([1,1,'2',-1,4]);game.restore(null);
 assert.equal(game.count,1);assert.ok(left.children[1].disabled&&right.children[1].disabled);
 stale.click();right.children[2].click();assert.equal(game.count,1);
 left.children[0].click();right.children[0].click();right.children[2].click();
 assert.deepEqual(attempts,[[false,2],[true,0]]);
 assert.deepEqual(matches,[[1,0]]);
 game.restore([2]);game.restore([2]);assert.equal(finished,1);
 assert.equal(matches.length,1,'restoring an existing answer must not write a new draft');
});

test('guided matching retains row identity as batches change and requires re-selection on a miss',()=>{
 const {special,node}=fixture(),grid=node('div');
 let finished=0;
 const game=special.matching(grid,{pairs:[['A','a'],['B','b'],['C','c']],batchSize:2,shuffle:ids=>ids,
  clearOnMiss:true,onFinish:()=>finished++});
 const [left,right]=grid.children;
 left.children[0].click();right.children[1].click();right.children[0].click();
 assert.equal(game.count,0);
 left.children[1].click();right.children[1].click();
 assert.deepEqual(left.children.map(n=>n.textContent),['A','C']);
 while(left.children.length){left.children[0].click();right.children[0].click()}
 assert.equal(finished,1);assert.equal(game.count,3);
});

test('lesson results count only defined IDs and display games separately',()=>{
 const {core,node}=fixture(),summary=node('p'),games=node('div'),done=new Set([0,2,99]);
 const state=core.createProgressState({count:3,isComplete:i=>done.has(i)});
 const first=core.renderLessonResult(summary,state.snapshot());
 assert.equal(first.finished,false);assert.equal(first.firstPending,1);
 assert.equal(summary.textContent,'2 / 3 · 67%');
 const saved=new Map([['1:game:letters',{score:5,total:5}],['1:game:checkpoint',{step:5}],['2:game:memory',{score:3,total:3}]]);
 core.renderGameResults(games,saved,1,{letters:'Letters'});
 assert.deepEqual(games.children.map(n=>n.textContent),['Letters · 5/5']);
 assert.equal(state.finished(),false);
 done.add(1);const complete=core.renderLessonResult(summary,state.snapshot());
 assert.equal(complete.firstPending,null);assert.equal(complete.finished,true);
 assert.equal(summary.textContent,'3 / 3 · 100%');
});

test('authored listening uses shared retry and Enter controls and keeps review read-only',()=>{
 const {core,node}=fixture();
 const lesson={
  dialogues:[[['Hola','Привет'],['Adiós','Пока']]],exercises:[],
  listening:[{audioText:'Hola. Adiós.',question:'¿Qué oyes?',options:['Hola','Adiós'],
   answer:'Adiós',acceptedAnswers:['Hasta luego']}]
 };
 const sounds=[];
 const playback={speak:text=>sounds.push(text),stop:()=>sounds.push('stop')};
 function render(review){
  const orderedNodes=new Map();
  const replacement=renderListening({lesson,language:'es-mx',body:node('div'),orderedNodes,review,playback,core});
  assert.equal(replacement,'listening:0');
  assert.deepEqual([...orderedNodes.keys()],['listening:0']);
  const card=orderedNodes.get(replacement).children.find(n=>n.tagName==='ARTICLE');
  const [quiz,dictation]=card.children.filter(n=>n.tagName==='DIV');
  return {play:card.querySelectorAll('button')[0],buttons:quiz.querySelectorAll('button'),dictation};
 }
 const {play,buttons,dictation}=render(false);
 play.click();
 buttons.find(n=>n.textContent==='Hola').click();
 assert.ok(buttons.every(n=>!n.disabled));
 buttons.find(n=>n.textContent==='Adiós').click();
 assert.ok(buttons.every(n=>n.disabled));
 const input=dictation.children[0];
 input.typeText('¡Hasta luego!');
 input.press('Enter',{repeat:true});
 input.press();
 assert.equal(dictation.children.at(-1).textContent,'✓ ¡Muy bien!');
 assert.deepEqual(sounds,['Hola. Adiós.','stop','stop','stop']);
 const review=render(true);
 assert.ok(review.buttons.every(n=>n.disabled));
 assert.equal(review.dictation.children[0].readOnly,true);
 review.dictation.children[0].press();
 assert.equal(sounds.length,4);
});


test('mission choices unlock after the final progress save fails and allow retry',async()=>{
 const {special,node}=fixture(),parent=node('div'),feedback=node('p');
 let attempts=0;
 special.missionChoices(parent,{options:['No','Sí'],correct:1,feedback,language:'es',
  onSave:async()=>true,onAdvance:async()=>++attempts===1?false:true});
 const choices=parent.children.find(n=>Object.hasOwn(n.dataset,'movaMission'));
 const choice=choices.children.find(n=>n.textContent==='Sí');
 choice.click();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(attempts,1);
 assert.equal(choice.disabled,false,'failed final save must unlock the answer choices');
 choice.click();
 await new Promise(resolve=>queueMicrotask(resolve));
 assert.equal(attempts,2);
 assert.equal(choice.disabled,true,'successful completion must keep choices locked');
});
