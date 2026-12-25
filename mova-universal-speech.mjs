export function renderSpeech(parent,{locale,onAnswer,readOnly=false,isCurrent}){
 const status=window.MovaLessonCore.e('p','Reconocimiento de palabras; no califica el acento.',parent);
 if(readOnly)return;
 return window.MovaSpecialExercises.speechControls(parent,{
  locale,status,isCurrent,onResult:result=>onAnswer(result.transcript)
 });
}
