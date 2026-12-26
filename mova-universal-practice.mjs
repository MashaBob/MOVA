// Keep the authored course and its task indices intact. Only optional, generated
// listening activities may be omitted when the lesson already supplies the audio.
const key=text=>String(text??'').normalize('NFC').toLowerCase().replace(/\s+/gu,' ').trim();
const audioKey=text=>key(text).replace(/[.,!?¿¡:;…\s]+/gu,' ').trim();
const textOf=item=>String(item?.audioText||'').trim()||
 (Array.isArray(item?.transcript)?item.transcript.join('. '):'');

export function dialoguePractice(lesson,language) {
 if(language==='ru'||!lesson.dialogues?.length)return null;
 const lines=lesson.dialogues[0].map(pair=>pair[0]);
 const source=lines.join('. ');
 const authored=new Map();
 if(Array.isArray(lesson.listening)){
  for(const item of lesson.listening)authored.set(audioKey(textOf(item)),'listening:0');
 }
 lesson.exercises.forEach((x,index)=>{
  if(x.kind==='dictation'&&x.stimulus?.kind==='tts'){
   const k=audioKey(x.stimulus.value);
   if(!authored.has(k))authored.set(k,'exercises:'+index);
  }
 });
 const replacement=authored.get(audioKey(source));
 if(replacement)return {replacement};
 const target=lines[1]||lines[0];
 const options=distinct([target,...lesson.dialogues.flat().map(pair=>pair[0])]).slice(0,4);
 const duplicate=authored.get(audioKey(target));
 if(duplicate&&options.length<2)return {replacement:duplicate};
 return {source,target,options,second:lines.length>1,dictate:!duplicate};
}

function distinct(values) {
 const seen=new Set();
 return values.filter(value=>{
  if(typeof value!=='string')return false;
  const k=key(value);
  if(!k||seen.has(k))return false;
  seen.add(k);
  return true;
 });
}
function script(text) {
 const c=/[а-яё]/i.test(text),l=/[a-záéíóúüñ]/i.test(text);
 return c&&!l?'ru':l&&!c?'es':null;
}

// A choice must have a plausible alternative. If none exists the same task
// becomes a written answer, retaining its original answer and progress key.
export function practiceOptions(exercise,lesson,shuffle) {
 const {options,answer}=exercise;
 const lang=script(answer);
 const original=distinct([answer,...options]);
 if(!lang||!original.some(v=>script(v)&&script(v)!==lang))return original;
 const same=original.filter(v=>!script(v)||script(v)===lang);
 const words=(lesson.vocabulary||[]).flat().filter(v=>script(v)===lang);
 return distinct([...same,...shuffle(words)]).slice(0,Math.max(2,options.length));
}

export function renderListening({lesson,language,body,orderedNodes,review,playback,core}) {
 const {e,b,section,shuffleItems}=core;
 const ru=language==='ru';
 const {speak,stop}=playback;
 const generated=dialoguePractice(lesson,language);

 function quiz(parent,question,options,answer,failure) {
  const values=distinct(Array.isArray(options)?options:[]);
  if(!question||!values.includes(answer)||values.length<2)return false;
  e('h4',question,parent);
  const group=e('div','',parent);
  const status=e('p','',parent);
  status.setAttribute('role','status');
  for(const value of shuffleItems(values)){
   const btn=b(group,value,()=>{
    if(review)return;
    stop();
    const correct=value===answer;
    status.textContent=correct?(ru?'✓ Верно!':'✓ Correcto'):failure;
    for(const choice of group.querySelectorAll('button')){
     delete choice.dataset.state;
     choice.disabled=correct;
    }
    btn.dataset.state=correct?'correct':'wrong';
   });
   btn.classList.add('mova-answer-card');
   btn.disabled=review;
  }
  return true;
 }
 function dictation(parent,answers,placeholder,success,failure) {
  const normalize=v=>key(v).replace(/ё/g,'е').replace(/[.,!?¿¡:;]/g,'').trim();
  const expected=answers.filter(v=>typeof v==='string'&&v.trim()).map(normalize);
  const input=e('input','',parent);
  input.type='text';
  input.placeholder=placeholder;
  input.autocomplete='off';
  input.readOnly=review;
  if(review)return;
  b(parent,ru?'Проверить':'Comprobar',()=>{
   stop();
   status.textContent=expected.includes(normalize(input.value))?success:failure;
  });
  const status=e('p','',parent);
  status.setAttribute('role','status');
  input.addEventListener('input',()=>{status.textContent=''});
 }

 if(generated&&!generated.replacement){
  const {source,target,options,second,dictate}=generated;
  const audio=section(body,'Práctica de audio');
  orderedNodes.set('audio:0',audio);
  b(audio,second?'▶ Escuchar diálogo':'🔊 Escuchar frase',()=>speak(source));
  quiz(audio,second?'¿Qué frase escuchaste en segundo lugar?':'¿Qué escuchaste?',options,target,'Inténtalo de nuevo');
  if(dictate){
   e('h4','Escribe la frase que escuchaste',audio);
   const box=e('div','',audio);
   if(second)b(box,'🔊 Escuchar frase',()=>speak(target));
   dictation(box,[target],'Escribe la frase','✓ Muy bien','Escucha otra vez e inténtalo de nuevo');
  }
 }
 if(Array.isArray(lesson.listening)&&lesson.listening.length){
  const block=section(body,ru?'Аудирование':'Comprensión auditiva');
  orderedNodes.set('listening:0',block);
  e('p',ru?'Прослушай запись. Сначала попробуй ответить без текста, затем проверь себя и запиши услышанное.':'Escucha sin mirar el texto. Después comprueba tu comprensión y escribe lo que has oído.',block);
  lesson.listening.forEach((item,index)=>{
   const card=e('article','',block);
   card.style.cssText='border:1px solid #d9e6e8;border-radius:14px;padding:14px;margin:12px 0';
   e('h4',item.title||((ru?'Задание ':'Actividad ')+(index+1)),card);
   const text=textOf(item);
   if(text)b(card,ru?'▶ Прослушать':'▶ Escuchar',()=>speak(text));
   const hasQuiz=quiz(card,item.question,item.options,item.answer,ru?'Не совсем. Послушай ещё раз.':'No exactamente. Escucha otra vez.');
   if(item.question&&!hasQuiz)e('p',item.question,card);
   if(item.answer){
    if(!item.question||hasQuiz)e('p',ru?'Запиши услышанную фразу':'Escribe la frase que has oído',card);
    const variants=Array.isArray(item.acceptedAnswers)?item.acceptedAnswers:[];
    dictation(e('div','',card),[item.answer,...variants],ru?'Твой ответ на русском':'Tu respuesta',
     ru?'✓ Отлично, правильно!':'✓ ¡Muy bien!',
     ru?'Пока не совпадает. Прослушай ещё раз и попробуй снова.':'Aún no coincide. Escucha otra vez e inténtalo de nuevo.');
   }
   if(item.translation)e('p',item.translation,card).style.cssText='color:#647b83;font-size:13px';
  });
 }
 return generated?.replacement;
}
