export const KIDS_ROUNDS=12;
export function makeRounds(items,count=KIDS_ROUNDS){if(!Array.isArray(items)||!items.length)throw new Error('Empty Kids content');return Array.from({length:count},(_,i)=>items[i%items.length]);}
let utterance;
export function stopKidsAudio(){window.movaTTSStop?.();window.speechSynthesis?.cancel();}
export function speakKids(text,{lang='es-MX',rate=.9,after}={}){if(!text)return;stopKidsAudio();if(typeof window.movaTTS==='function')return window.movaTTS(text,{lang,voice:'nova',rate,after});const synth=window.speechSynthesis;if(!synth){after?.();return;}const u=new SpeechSynthesisUtterance(text);utterance=u;u.lang=lang;u.rate=rate;u.volume=1;const v=synth.getVoices().find(v=>v.lang.startsWith(lang.slice(0,2)));if(v)u.voice=v;u.onend=()=>after?.();u.onerror=()=>after?.();synth.resume();synth.speak(u);}
export function speakKidsPrompt(es,ru){return speakKids(ru||es,{lang:ru?'ru-RU':'es-MX'});}
