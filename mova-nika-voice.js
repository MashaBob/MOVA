(()=>{
'use strict';
const {base,key}=window.MovaBackend,endpoint=base+'/functions/v1/nika-managed-call';
let active=null;
const defaultSession=()=>window.MovaBackend.getSession();
function mount({parent,root=parent,player,status,transcript,button,element,instructions,firstPrompt,silentStart=false,minimumTurns=0,onComplete=()=>{},isCurrent=()=>true,readOnly=false,language='es',getSession=defaultSession,onTurn=()=>{}}){
 const ru=language==='ru',t=(es,r)=>ru?r:es;
 let generation=0,pc,dc,stream,timer,connectTimer,end,busy=false,turns=0,completed=false,bubble=null,resumeTimer;
 const fullInstructions=instructions+"\nCONVERSATION PRIORITY: Be a natural, attentive conversation partner, not a scripted lesson menu. Answer the meaning of the student's latest utterance first, then stop and wait. For a translation request say the original word and its translation, both aloud, using the native pronunciation of each language (and a necessary ambiguity clarification). Do not add examples, exercises, offers to practice, or follow-up questions unless requested or required by an explicit active exercise. Adapt length to intent: a direct question deserves a direct answer; a requested explanation may be detailed. In casual conversation respond naturally and leave room for the learner. Never require the learner to ask you to stop. Finish your turn as soon as the requested information is delivered. In guided practice ask one question and wait for the answer. Use native natural Spanish pronunciation (Mexico or Spain as specified by the lesson) and native Russian pronunciation, including correct stress and vowel reduction. Switch pronunciation with each language, never read Spanish with English phonetics. Never assume the learner asked how you are. A simple greeting receives a simple greeting in the same language. Only answer how you are if the learner actually asks. Never invent a previous learner utterance. During silent start do not greet or speak until a real learner utterance is accepted. Never immediately redirect a greeting to a lesson plan. Maintain the current language unless the student clearly changes language or requests translation; never infer a change from a cough or unclear fragment. Keep the current topic and remember details from earlier turns in this call. Never repeat the greeting, the task or your previous response unless explicitly asked. Do not treat background noises, echoes, music, breathing, silence or unclear fragments as questions; if uncertain, wait or briefly ask what was said, without inventing words. Do not correct every phrase; respond naturally first, explain only meaningful errors briefly. Use the target language and explanation language specified above. One short question at a time. For explicit lesson missions, continue the scene organically.";
 let interruptCurrent=()=>{};
 const micEnabled=enabled=>stream?.getAudioTracks().forEach(track=>{track.enabled=enabled});
 const valid=run=>run===generation&&isCurrent()&&parent.isConnected&&!parent.hidden;
 function close(message=t('Conversación finalizada.','Разговор завершён')){
  generation++;interruptCurrent=()=>{};interrupt.disabled=true;clearTimeout(resumeTimer);clearTimeout(timer);clearTimeout(connectTimer);const finish=end;end=null;if(finish)finish().catch(()=>{});dc?.close();pc?.close();stream?.getTracks().forEach(x=>x.stop());pc=dc=stream=null;player.srcObject=null;busy=false;start.disabled=readOnly;stop.disabled=true;status.textContent=message;if(active===close)active=null;
 }
 function send(data){dc.send(JSON.stringify(data))}
 const start=button(parent,t('🎙 Hablar con NIKA','🎙 Поговорить с NIKA'),async()=>{
  if(busy||readOnly||!isCurrent())return;if(active)active();active=close;busy=true;const run=++generation;turns=0;completed=false;bubble=null;start.disabled=true;stop.disabled=false;status.textContent=t('Conectando…','Подключение…');
  connectTimer=setTimeout(()=>{if(run===generation)close(t('Tiempo de conexión agotado','Время подключения истекло'))},30000);
  try{
   const session=await getSession();if(!valid(run))return;if(!session)throw Error(t('Inicia sesión en MOVA primero.','Войдите в MOVA'));
   const headers={Authorization:'Bearer '+session.access_token,apikey:key,'Content-Type':'application/json'};
   const tutorContext=await Promise.race([Promise.resolve().then(()=>window.movaNikaTutorContext?.(session.user?.id)).catch(()=>''),new Promise(resolve=>setTimeout(()=>resolve(''),3500))]);if(!valid(run))return;
   const personalizedInstructions=fullInstructions+'\n'+(tutorContext||'Offer guidance only when requested or required by the active exercise. Do not invent progress or add unsolicited practice.');
   const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:{ideal:1}}});if(!valid(run)){mic.getTracks().forEach(x=>x.stop());return}stream=mic;micEnabled(false);
   pc=new RTCPeerConnection();const peer=pc;mic.getTracks().forEach(x=>peer.addTrack(x,mic));peer.ontrack=ev=>{if(!valid(run))return;player.srcObject=ev.streams[0]||new MediaStream([ev.track]);player.play().catch(()=>{})};
   dc=peer.createDataChannel('oai-events');
   const ready=new Promise((resolve,reject)=>{dc.onopen=resolve;dc.onerror=()=>reject(Error(t('Error de conexión','Ошибка соединения')))});ready.catch(()=>{});
   let responding=false,playing=false,acceptedTurn=false,speechStart=null,pendingItem=null,transcriptTimer,awaitingPlayback=false,playbackEnded=false;
   const beginResponse=()=>{clearTimeout(resumeTimer);responding=true;awaitingPlayback=true;playbackEnded=false;interrupt.disabled=false;micEnabled(true)};
   interruptCurrent=()=>{if(!valid(run)||(!responding&&!playing&&!awaitingPlayback))return;acceptedTurn=false;try{if(responding)send({type:'response.cancel'});send({type:'output_audio_buffer.clear'});}catch{};};
   const acceptedIds=new Set();
   const addTranscript=(label,value)=>{const follow=transcript.scrollHeight-transcript.scrollTop-transcript.clientHeight<48;const node=element('p',label+value,transcript);if(follow)transcript.scrollTop=transcript.scrollHeight;return node};
   const ignoreItem=id=>{if(id)send({type:'conversation.item.delete',item_id:id})};
   function discardPending(){clearTimeout(transcriptTimer);const id=pendingItem;pendingItem=null;ignoreItem(id);responding=false;listenAgain()}
   function listenAgain(){if(responding||playing||awaitingPlayback||!valid(run))return;clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{if(!valid(run)||responding||playing||awaitingPlayback)return;interrupt.disabled=true;micEnabled(true);status.textContent=t('Tu turno · habla','Твоя очередь — говори')},450)}
   dc.onmessage=ev=>{if(!valid(run))return;try{
    const m=JSON.parse(ev.data);
    if(m.type==='session.updated'&&firstPending){const vad=m.session?.audio?.input?.turn_detection;if(vad?.create_response===true){close(t('No se pudo desactivar la respuesta automática.','Не удалось отключить автоматические ответы.'));return}firstPending=false;if(silentStart){listenAgain();return}beginResponse();send({type:'response.create',response:{instructions:personalizedInstructions+'\nOpening only: '+(firstPrompt||'Greet briefly and wait for the student.')}})}
    if(m.type==='input_audio_buffer.speech_started'){if(responding||playing||awaitingPlayback){interruptCurrent();responding=false;playing=false;awaitingPlayback=false;}speechStart=Number(m.audio_start_ms);status.textContent=t('NIKA está escuchando…','Ника слушает…')}
    if(m.type==='input_audio_buffer.speech_stopped'){if(speechStart!==null&&!responding&&!playing&&Number(m.audio_end_ms)-speechStart>=450)acceptedIds.add(m.item_id);speechStart=null}
    if(m.type==='input_audio_buffer.committed'){
     if(!acceptedIds.delete(m.item_id)||responding||playing){ignoreItem(m.item_id);return}
     pendingItem=m.item_id;responding=true;micEnabled(false);status.textContent=t('NIKA está escuchando…','Ника распознаёт речь…');clearTimeout(transcriptTimer);transcriptTimer=setTimeout(()=>{if(valid(run)&&pendingItem)discardPending()},12000);
    }
    if(m.type==='conversation.item.input_audio_transcription.completed'&&m.item_id===pendingItem){
     clearTimeout(transcriptTimer);
     const spoken=String(m.transcript||'').trim();
     const words=spoken.replace(/\[[^\]]*\]|\([^)]*\)/g,'').trim();
     const noise=/^(?:[\s.,!?…-]*|кашель|покашливание|шум|тишина|музыка|cough(?:ing)?|noise|silence|music|tos|ruido|silencio|música)[\s.,!?…]*$/iu;
     if(!/[\p{L}\p{N}]/u.test(words)||noise.test(words)){discardPending();return}
     pendingItem=null;acceptedTurn=true;beginResponse();addTranscript(t('Tú: ','Ты: '),spoken);onTurn({role:'student',text:spoken});
     status.textContent=t('NIKA está pensando…','Ника думает…');send({type:'response.create'});
    }
    if(m.type==='conversation.item.input_audio_transcription.failed'&&m.item_id===pendingItem)discardPending();
    if(m.type==='response.created'){beginResponse()}
    if(m.type==='output_audio_buffer.started'){playing=true;playbackEnded=false;awaitingPlayback=true;micEnabled(true)}
    if(m.type==='response.output_audio.delta')status.textContent=t('NIKA está hablando…','Ника говорит…');
    if(m.type==='response.output_audio_transcript.delta'){const follow=transcript.scrollHeight-transcript.scrollTop-transcript.clientHeight<48;if(!bubble)bubble=addTranscript('NIKA: ','');bubble.textContent+=m.delta||'';if(follow)transcript.scrollTop=transcript.scrollHeight}
    if(m.type==='response.output_audio_transcript.done'){if(!bubble&&m.transcript)addTranscript('NIKA: ',m.transcript);const value=String(m.transcript||bubble?.textContent?.replace(/^NIKA: /,'')||'').trim();if(value)onTurn({role:'nika',text:value});}
    if(m.type==='response.done'){bubble=null;responding=false;const success=m.response?.status==='completed';if(!success&&!playing)awaitingPlayback=false;else if(playbackEnded)awaitingPlayback=false;if(acceptedTurn&&success)turns++;acceptedTurn=false;if(!completed&&minimumTurns>0&&turns>=minimumTurns&&success){completed=true;onComplete()}listenAgain()}
    if(m.type==='output_audio_buffer.stopped'||m.type==='output_audio_buffer.cleared'){playing=false;playbackEnded=true;awaitingPlayback=false;listenAgain()}
    if(m.type==='error'){status.textContent=m.error?.message||t('Error de voz','Ошибка голосовой связи');if(firstPending){close(status.textContent)}else if(pendingItem){discardPending()}else if(!playing){responding=false;awaitingPlayback=false;acceptedTurn=false;listenAgain()}}
   }catch{}};
   let firstPending=true;
   const offer=await peer.createOffer();if(!valid(run))return;await peer.setLocalDescription(offer);if(!valid(run))return;
   const result=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({sdp:offer.sdp})});const secret=await result.json();if(!result.ok)throw Error(secret.error||'Error NIKA');
   const finish=()=>fetch(endpoint,{method:'POST',headers,body:JSON.stringify({action:'end',session_id:secret.session_id}),keepalive:true});
   if(!valid(run)){await finish();return}end=finish;const seconds=Number(secret.remaining_seconds)||0;if(seconds<=0)throw Error(t('Tiempo NIKA agotado.','Лимит разговора исчерпан'));
   timer=setTimeout(()=>close(t('Tiempo NIKA agotado.','Лимит разговора исчерпан')),seconds*1000);
   await peer.setRemoteDescription({type:'answer',sdp:secret.sdp});await ready;if(!valid(run))return;clearTimeout(connectTimer);status.textContent=t('NIKA está lista','Ника подключена');send({type:'session.update',session:{type:'realtime',instructions:personalizedInstructions,audio:{input:{noise_reduction:{type:'near_field'},transcription:{model:'gpt-4o-mini-transcribe',prompt:'Transcribe only actual Russian or Spanish speech. Do not invent words for coughs, breathing or ambient noise.'},turn_detection:{type:'server_vad',threshold:0.75,prefix_padding_ms:350,silence_duration_ms:1100,create_response:false,interrupt_response:true}}}}});
  }catch(err){if(run===generation)close(err.message||'Error NIKA')}
 });
 const interrupt=button(parent,t('Interrumpir a NIKA','Перебить Нику'),()=>interruptCurrent());interrupt.disabled=true;
 const stop=button(parent,t('Terminar conversación','Завершить разговор'),()=>close());stop.disabled=true;start.disabled=readOnly;
 const watch=new MutationObserver(()=>{if(!parent.isConnected){dispose()}else if((parent.hidden||!isCurrent())&&busy)close()});
 function dispose(){close();watch.disconnect();window.removeEventListener('pagehide',dispose);window.removeEventListener('mova-nika-account-change',dispose)}
 watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});window.addEventListener('pagehide',dispose,{once:true});window.addEventListener('mova-nika-account-change',dispose,{once:true});
 return {close,dispose};
}
window.MovaNikaVoice=Object.freeze({mount,stop:()=>active?.()});
})();