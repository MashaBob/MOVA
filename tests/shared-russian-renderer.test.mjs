import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync(new URL('../mova-lesson-core.js',import.meta.url),'utf8'),{window});
runInNewContext(readFileSync(new URL('../mova-russian-lesson-setup.js',import.meta.url),'utf8'),{window});
const api=window.MovaRussianLessonSetup;
function fixture(){
 const nodes=[],pages=[];let clears=0;
 const e=(tag,text,parent)=>{const n={tag,textContent:text,parent,style:{},setAttribute(){}};nodes.push(n);return n};
 const b=(parent,text,click)=>Object.assign(e('button',text,parent),{click});
 return {nodes,pages,get clears(){return clears},e,b,stage:{},section:(p,t)=>e('section',t,p),selectPage:n=>pages.push(n),clear:()=>clears++};
}
test('shared intro preserves text and navigation',()=>{const f=fixture();let starts=0;api.renderIntro({...f,title:'Title',description:'Description',onStart:()=>starts++});assert.equal(f.pages[0],0);assert.equal(f.clears,1);assert.equal(f.nodes[1].textContent,'Description');f.nodes[2].click();assert.equal(starts,1)});
test('shared results only complete when every task is done',()=>{const f=fixture(),done=new Set([0]);let finished=0,resume;const options={...f,day:10,done,tasks:[[],[]],onPractice:i=>resume=i,onFinish:()=>finished++};api.renderResults(options);const buttons=f.nodes.filter(n=>n.tag==='button');buttons[0].click();assert.equal(resume,1);assert.equal(buttons[1].disabled,true);buttons[1].click();assert.equal(finished,0);done.add(1);api.renderResults(options);const finish=f.nodes.at(-1);assert.equal(finish.disabled,false);finish.click();assert.equal(finished,1);assert.equal(finish.textContent,'✓ Día 10 completado')});
test('shared dialogue preserves audio and navigation callbacks',()=>{const f=fixture(),played=[];let next=0;api.renderDialogue({...f,day:10,dialogs:[[['Привет','Hola']],[['Пока','Adiós']]],titles:['First','Second'],audio:(p,v)=>played.push(v),onExercises:()=>next++});assert.equal(f.pages[0],7);assert.equal(played[1],'Привет');f.nodes.find(n=>n.textContent==='Siguiente diálogo').click();assert.equal(played.at(-1),'Пока');f.nodes.find(n=>n.textContent==='Ir a ejercicios').click();assert.equal(next,1)});

test('early results preserve explicit legacy denominator',()=>{const f=fixture(),done=new Set(Array.from({length:17},(_,i)=>i));let finished=0;api.renderResults({...f,day:2,page:4,done,tasks:Array(20).fill([]),total:17,onPractice:()=>{},onFinish:()=>finished++});assert.equal(f.pages[0],4);assert.match(f.nodes[1].textContent,/17 \/ 17/);const finish=f.nodes.at(-1);assert.equal(finish.disabled,false);finish.click();assert.equal(finished,1)});
test('early dialogue keeps headings without added counter',()=>{const f=fixture();api.renderDialogue({...f,day:2,page:2,showCount:false,dialogs:[[['Привет','Hola']]],titles:['Entre amigos'],audio:()=>{},onExercises:()=>{}});assert.equal(f.pages[0],2);assert.equal(f.nodes.find(n=>n.tag==='h4').textContent,'Entre amigos')});

test('day two vocabulary preserves group navigation',()=>{const f=fixture(),played=[];let ended=0;api.renderVocab({...f,day:2,mode:'numbers',words:[['Привет','Hola'],['Пока','Adiós']],allGroups:[[0],[1]],numberTitles:['First','Second'],allMode:true,numberPage:1,showVisual:false,audio:(p,v)=>played.push(v),onEnd:()=>ended++});assert.equal(f.pages[0],1);assert.equal(played.at(-1),'Привет');const next=f.nodes.find(n=>n.textContent==='Siguiente →');next.click();assert.equal(played.at(-1),'Пока');next.click();assert.equal(ended,1)});

test('resume practice validates persisted cursor',()=>{window.movaGameRead=()=> '6';assert.equal(api.resumePractice(17),6);window.movaGameRead=()=> '99';assert.equal(api.resumePractice(17),0);window.movaGameRead=()=> 'bad';assert.equal(api.resumePractice(17),0);delete window.movaGameRead});
