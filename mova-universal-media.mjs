/** Resolve private lesson media and guard asynchronous attachment by account. */
export function createUniversalMedia(context){
const mediaPrefix='https://mtxkuijgvygclgubttgz.supabase.co/storage/v1/object/authenticated/mova-studio-media/';
async function resolveMedia(url){if(!url.startsWith(mediaPrefix))return url;const q=await context.client.storage.from('mova-studio-media').createSignedUrl(url.slice(mediaPrefix.length),3600);if(q.error)throw q.error;return q.data.signedUrl}
function attachMedia(node,url,attribute='src'){if(!url.startsWith(mediaPrefix)){node[attribute]=url;return}const uid=context.currentUser;resolveMedia(url).then(src=>{if(node.isConnected&&uid===context.currentUser)node[attribute]=src}).catch(()=>{if(node.isConnected&&uid===context.currentUser){const msg=document.createElement('p');msg.textContent='No se pudo cargar el archivo.';node.after(msg)}})}

return { resolveMedia, attachMedia };
}

// A panel has one shared TTS player, but can contain many native audio and video elements.
export function createLessonPlayback(panel,language,isCurrent) {
 const lang=window.MovaUniversalEngine.locale(language);
 let pending=null;
 function pauseOthers(except) {
  for(const node of panel.querySelectorAll('audio,video')) {
   if(node!==except&&!node.paused)node.pause();
  }
 }
 function stop(except) {
  pending=null;
  window.movaTTSStop?.();
  pauseOthers(except);
 }
 function onPlay({target}) {
  if(!target.matches('audio,video')||target.paused)return;
  if(!isCurrent()||target.closest('[hidden]')){target.pause();return}
  stop(target);
 }
 // Native media events do not bubble.
 panel.addEventListener('play',onPlay,true);
 async function speak(value) {
  if(!isCurrent()||!value||pending?.value===value)return;
  pauseOthers();
  const request=pending={value};
  try {await window.movaTTS?.(value,{lang})}
  finally {if(pending===request)pending=null}
 }
 function dispose() {
  panel.removeEventListener('play',onPlay,true);
  stop();
 }
 return {speak,stop,dispose};
}
