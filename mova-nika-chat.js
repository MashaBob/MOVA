(()=>{const launch=document.getElementById('nika-launch'),panel=document.getElementById('nika-panel'),form=document.getElementById('nika-form'),input=document.getElementById('nika-input'),messages=document.getElementById('nika-messages');if(!launch||!panel||!form)return;

let pc,dc,connecting,busy=false,timer,epoch=0,last='';
const sendButton=form.querySelector('button');
function add(kind,text){
 const p=document.createElement('p');
 p.className='nika-bubble '+kind;
 p.style.whiteSpace='pre-wrap';
 p.textContent=text;
 messages.append(p);
 messages.scrollTop=messages.scrollHeight;
 return p;
}
function close(){
 epoch++;
 clearTimeout(timer);
 dc?.close();
 pc?.close();
 dc=pc=connecting=null;
 busy=false;
 sendButton.disabled=false;
}
async function connect(){
 if(dc?.readyState==='open')return;
 if(connecting)return connecting;
 const run=epoch;
 const check=()=>{if(run!==epoch)throw Error('Sesión cerrada.')};
 connecting=(async()=>{
  const {base,key}=window.MovaBackend;
  const session=await window.MovaBackend.getSession();check();
  if(!session)throw Error('Inicia sesión en MOVA primero.');
  const headers={Authorization:'Bearer '+session.access_token,apikey:key,'Content-Type':'application/json'};
  const res=await fetch(base+'/functions/v1/Nika-realtime-',{method:'POST',headers,body:'{}'});
  if(!res.ok)throw Error('Servidor NIKA: '+res.status);
  const secret=await res.json();check();
  if(!secret.value)throw Error('No se pudo iniciar la sesión.');
  pc=new RTCPeerConnection();
  const peer=pc;
  peer.addTransceiver('audio',{direction:'recvonly'});
  dc=peer.createDataChannel('oai-events');
  let answerBubble=null;
  dc.onmessage=ev=>{
   if(run!==epoch)return;
   try{
    const m=JSON.parse(ev.data);
    if(m.type==='response.output_text.delta'||m.type==='response.output_audio_transcript.delta'){
     if(!answerBubble)answerBubble=add('nika','');
     answerBubble.textContent+=m.delta||'';
     messages.scrollTop=messages.scrollHeight;
    }
    if(m.type==='response.done'){
     if(answerBubble)last=answerBubble.textContent;
     else add('nika','No recibí una respuesta. Intenta de nuevo.');
     answerBubble=null;busy=false;sendButton.disabled=false;
    }
    if(m.type==='error'){add('nika',m.error?.message||'Error de conexión.');busy=false;sendButton.disabled=false}
   }catch{}
  };
  const ready=new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('Tiempo de conexión agotado.')),20000);
   dc.onopen=()=>{clearTimeout(timeout);resolve()};
   dc.onerror=()=>{clearTimeout(timeout);reject(Error('Error de conexión.'))};
  });
  ready.catch(()=>{});
  const offer=await peer.createOffer();check();
  await peer.setLocalDescription(offer);check();
  const response=await fetch('https://api.openai.com/v1/realtime/calls',{method:'POST',headers:{Authorization:'Bearer '+secret.value,'Content-Type':'application/sdp'},body:offer.sdp});
  if(!response.ok)throw Error('Conexión NIKA: '+response.status);
  const sdp=await response.text();check();
  await peer.setRemoteDescription({type:'answer',sdp});
  await ready;check();
  timer=setTimeout(close,300000);
 })();
 return connecting;
}
async function reply(q){q=q.trim();if(!q||busy)return;busy=true;sendButton.disabled=true;add('user',q);try{await connect();const run=epoch;const session=await window.MovaBackend.getSession();const tutor=await Promise.race([Promise.resolve().then(()=>window.movaNikaTutorContext?.(session?.user?.id)).catch(()=>''),new Promise(resolve=>setTimeout(()=>resolve(''),3500))]);if(run!==epoch)return;dc.send(JSON.stringify({type:'conversation.item.create',item:{type:'message',role:'user',content:[{type:'input_text',text:q}]}}));dc.send(JSON.stringify({type:'response.create',response:{output_modalities:['text'],instructions:'Eres NIKA, profesora de ruso y traductora de MOVA. Responde a la pregunta real, traduce ruso y español en ambas direcciones, explica gramática con ejemplos breves y conserva el contexto. Responde en el idioma del alumno. Para traducciones da la palabra original y su traducción, sin ejemplos ni preguntas adicionales salvo petición explícita. Espera al alumno. No inventes su progreso. '+(tutor||'')}}))}catch(e){add('nika',e.message||'No se pudo conectar.');close()}}
launch.addEventListener('click',()=>panel.classList.add('nika-open'));document.getElementById('nika-close')?.addEventListener('click',()=>{panel.classList.remove('nika-open');panel.querySelector('[data-nika-voice]')?.remove();close();mic.textContent='🎙 Hablar con Nika'});form.addEventListener('submit',e=>{e.preventDefault();if(busy)return;const q=input.value;input.value='';reply(q)});const mic=document.createElement('button');mic.type='button';mic.className='nika-mic';mic.textContent='🎙 Hablar con Nika';form.after(mic);mic.onclick=()=>{close();if(panel.querySelector('[data-nika-voice]')){panel.querySelector('[data-nika-voice]').remove();return}const area=document.createElement('div');area.dataset.nikaVoice='1';mic.after(area);mic.hidden=true;const resetMic=()=>{mic.hidden=false};const observer=new MutationObserver(()=>{if(!area.isConnected){resetMic();observer.disconnect()}});observer.observe(panel,{childList:true,subtree:true});const element=(tag,text,parent)=>{const x=document.createElement(tag);x.textContent=text;parent.append(x);return x};const status=element('p','NIKA',area),transcript=element('div','',area),audio=element('audio','',area);transcript.className='nika-voice-transcript';transcript.tabIndex=0;transcript.setAttribute('aria-label','Historial de conversación');audio.autoplay=true;audio.setAttribute('playsinline','');const button=(p,t,f)=>{const x=element('button',t,p);x.type='button';x.className='nika-mic';x.style.marginTop='6px';x.onclick=f;return x};window.MovaNikaVoice.mount({parent:area,player:audio,status,transcript,button,element,isCurrent:()=>panel.classList.contains('nika-open'),instructions:'Eres NIKA, una interlocutora natural bilingüe. En conversación libre no inicies una clase ni preguntes el nivel del alumno a menos que lo solicite. Responde primero al significado de lo que dice. Mantén el idioma de la última frase clara del alumno; no cambies de idioma por ruidos, tos, palabras ambiguas ni por tu propia iniciativa. Si no hay una petición clara, espera. Recuerda el tema y los detalles de esta conversación.',firstPrompt:'Wait for the learner to speak first.',silentStart:true});area.querySelector('button')?.click()};for(const [id,lang] of [['nika-russian','ru-RU'],['nika-spanish','es-MX']]){const old=document.getElementById(id);if(!old)continue;const b=old.cloneNode(true);old.replaceWith(b);b.onclick=()=>{if(!last||!window.speechSynthesis)return;window.speechSynthesis.cancel();const parts=last.match(/[А-Яа-яЁё]+(?:[^\p{L}]*[А-Яа-яЁё]+)*[^\p{L}]*|[^А-Яа-яЁё]+/gu)||[];for(const part of parts){if(!/\p{L}/u.test(part))continue;const u=new SpeechSynthesisUtterance(part);u.lang=/[А-Яа-яЁё]/.test(part)?'ru-RU':lang==='es-ES'?'es-ES':'es-MX';const voices=window.speechSynthesis.getVoices();const v=voices.find(v=>v.lang.toLowerCase()===u.lang.toLowerCase())||voices.find(v=>v.lang.slice(0,2)===u.lang.slice(0,2));if(v)u.voice=v;window.speechSynthesis.speak(u)}}}window.addEventListener('pagehide',close);window.addEventListener('mova-nika-account-change',()=>{panel.querySelector('[data-nika-voice]')?.remove();close();last='';messages.replaceChildren();add('nika','¡Hola! Soy Nika. ¿En qué te ayudo?')});})();
