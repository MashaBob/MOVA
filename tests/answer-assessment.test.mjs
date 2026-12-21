import test from 'node:test';
import assert from 'node:assert/strict';
import { assessAnswer, createNikaEvaluator } from '../mova-answer-assessment.mjs';

test('assessment accepts normalized alternative answers without an AI call', async () => {
  let calls = 0;
  const result = await assessAnswer({
    value: '  Hola,  mundo! ',
    expected: ['hola mundo', 'buenas'],
    evaluate: async () => { calls++; return { status: 'incorrect', explanation: 'wrong' }; },
  });
  assert.equal(result.status, 'correct');
  assert.equal(result.source, 'accepted-variant');
  assert.equal(calls, 0);
});

test('open-ended answers are delegated to NIKA and preserve feedback', async () => {
  const result = await assessAnswer({
    value: 'Vivo en Madrid desde hace dos años.',
    prompt: 'Describe cuánto tiempo llevas viviendo en tu ciudad.',
    language: 'es',
    level: 'B1',
    openEnded: true,
    evaluate: async input => {
      assert.equal(input.openEnded, true);
      assert.equal(input.language, 'es');
      return { status: 'correct', explanation: 'La respuesta cumple la consigna.', correction: '' };
    },
  });
  assert.equal(result.status, 'correct');
  assert.equal(result.source, 'nika');
  assert.match(result.explanation, /cumple/);
});

test('missing evaluator leaves uncertain answers pending', async () => {
  const result = await assessAnswer({ value: 'respuesta', prompt: 'Escribe algo', openEnded: true });
  assert.equal(result.status, 'pending');
});

test('NIKA evaluator requires an authenticated session', async () => {
  const evaluate = createNikaEvaluator({ base: 'https://example.supabase.co', key: 'anon', getSession: async () => null });
  await assert.rejects(evaluate({ answer: 'test' }), /Inicia sesión/);
});

test('Spanish first-person optional yo is accepted in both directions', async () => {
 for (const [value,expected] of [['Vivo en España.','Yo vivo en España'],['Yo vivo en España','Vivo en España'],['Trabajo en Madrid','Yo trabajo en Madrid']]) {
  const grade=await assessAnswer({value,expected,language:'es',prompt:'Traduce la frase'});
  assert.equal(grade.status,'correct');
 }
});
test('optional subject does not change country, person or tense', async () => {
 for (const value of ['Vivo en México','Vive en España','Viví en España','No vivo en España']) {
  const grade=await assessAnswer({value,expected:'Yo vivo en España',language:'es',evaluate:async()=>({status:'incorrect',explanation:'Cambia el significado o la forma.'})});
  assert.equal(grade.status,'incorrect');
 }
});
test('explicit pronoun task retains its requirement', async () => {
 const grade=await assessAnswer({value:'Vivo en España',expected:'Yo vivo en España',language:'es',prompt:'Usa el pronombre yo'});
 assert.equal(grade.status,'pending');
});
test('different valid free answers use the same evaluation contract',async()=>{
 for(const value of ['Ayer fui al cine.','Trabajé todo el día.','No hice nada.']){
  const grade=await assessAnswer({value,prompt:'¿Qué hiciste ayer?',language:'es',openEnded:true,evaluate:async input=>({status:input.answer===value?'correct':'incorrect',explanation:'Respuesta pertinente.'})});
  assert.equal(grade.status,'correct');
 }
});
test('unavailable AI never marks open writing wrong',async()=>{
 const grade=await assessAnswer({value:'Ayer trabajé',openEnded:true,language:'es',evaluate:async()=>{throw Error('offline')}});
 assert.equal(grade.status,'pending');
});
