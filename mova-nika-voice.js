(()=>{
'use strict';
const base='https://mtxkuijgvygclgubttgz.supabase.co', key='sb_publishable_JWY-g0DxnT2xf2mGp9dV3A_JmDtku2g', endpoint=base+'/functions/v1/nika-managed-call';
let active=null;
async function defaultSession(){const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm');return (await createClient(base,key).auth.getSession()).data.session}
function mount({parent,root=parent,player,status,transcript,button,element,instructions,firstPrompt,minimumTurns=0,onComplete=()=>{},isCurrent=()=>true,readOnly=false,language='es',getSession=defaultSession}){
 const ru=language==='ru',t=(es,r)=>ru?r:es;
 let generation=0,pc,dc,stream,timer,connectTimer,end,busy=false,turns=0,completed=false,bubble=null;
 const valid=run=>run===generation&&isCurrent()&&parent.isConnected&&!parent.hidden;
 function close(message=t('Conversación finalizada.','Разговор завершён')){
  generation++;clearTimeout(timer);clearTimeout(connectTimer);const finish=end;end=null;if(finish)finish().catch(()=>{});dc?.close();pc?.close();stream?.getTracks().forEach(x=>x.stop());pc=dc=stream=null;player.srcObject=null;busy=false;start.disabled=readOnly;stop.disabled=true;status.textContent=message;if(active===close)active=null;
 }
 function send(data){dc.send(JSON.stringify(data))}
 const start=button(parent,t('🎙 Hablar con NIKA','🎙 Поговорить с NIKA'),async()=>{
  if(busy||readOnly||!isCurrent())return;if(active)active();active=close;busy=true;const run=++generation;turns=0;completed=false;bubble=null;start.disabled=true;stop.disabled=false;status.textContent=t('Conectando…','Подключение…');
  connectTimer=setTimeout(()=>{if(run===generation)close(t('Tiempo de conexión agotado','Время подключения истекло'))},30000);
  try{
   const session=await getSession();if(!valid(run))return;if(!session)throw Error(t('Inicia sesión en MOVA primero.','Войдите в MOVA'));
   const headers={Authorization:'Bearer '+session.access_token,apikey:key,'Content-Type':'application/json'};
   const mic=await navigator.mediaDevices.getUserMedia({audio:true});if(!valid(run)){mic.getTracks().forEach(x=>x.stop());return}stream=mic;
   pc=new RTCPeerConnection();const peer=pc;mic.getTracks().forEach(x=>peer.addTrack(x,mic));peer.ontrack=ev=>{if(!valid(run))return;player.srcObject=ev.streams[0]||new MediaStream([ev.track]);player.play().catch(()=>{})};
   dc=peer.createDataChannel('oai-events');
   const ready=new Promise((resolve,reject)=>{dc.onopen=resolve;dc.onerror=()=>reject(Error(t('Error de conexión','Ошибка соединения')))});ready.catch(()=>{});
   dc.onmessage=ev=>{if(!valid(run))return;try{const m=JSON.parse(ev.data);if(m.type==='session.updated'&&!completed&&firstPending){firstPending=false;send({type:'response.create',response:{instructions:firstPrompt||instructions}})}if(m.type==='input_audio_buffer.committed')turns++;if(m.type==='input_audio_buffer.speech_started')status.textContent=t('NIKA está escuchando…','Ника слушает…');if(m.type==='response.output_audio.delta')status.textContent=t('NIKA está hablando…','Ника говорит…');if(m.type==='response.output_audio_transcript.delta'){if(!bubble)bubble=element('p','NIKA: ',transcript);bubble.textContent+=m.delta||'';transcript.scrollTop=transcript.scrollHeight}if(m.type==='response.output_audio_transcript.done'&&!bubble&&m.transcript)element('p','NIKA: '+m.transcript,transcript);if(m.type==='response.done'){bubble=null;status.textContent=t('Tu turno · habla en ruso','Твоя очередь — говори по-испански');if(!completed&&turns>=minimumTurns&&m.response?.status!=='failed'&&m.response?.status!=='cancelled'){completed=true;onComplete()}}if(m.type==='error')status.textContent=m.error?.message||t('Error de voz','Ошибка голосовой связи')}catch{}};
   let firstPending=true;
   const offer=await peer.createOffer();if(!valid(run))return;await peer.setLocalDescription(offer);if(!valid(run))return;
   const result=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({sdp:offer.sdp})});const secret=await result.json();if(!result.ok)throw Error(secret.error||'Error NIKA');
   const finish=()=>fetch(endpoint,{method:'POST',headers,body:JSON.stringify({action:'end',session_id:secret.session_id}),keepalive:true});
   if(!valid(run)){await finish();return}end=finish;const seconds=Number(secret.remaining_seconds)||0;if(seconds<=0)throw Error(t('Tiempo NIKA agotado.','Лимит разговора исчерпан'));
   timer=setTimeout(()=>close(t('Tiempo NIKA agotado.','Лимит разговора исчерпан')),seconds*1000);
   await peer.setRemoteDescription({type:'answer',sdp:secret.sdp});await ready;if(!valid(run))return;clearTimeout(connectTimer);status.textContent=t('NIKA está lista','Ника подключена');send({type:'session.update',session:{type:'realtime',instructions}});
  }catch(err){if(run===generation)close(err.message||'Error NIKA')}
 });
 const stop=button(parent,t('Terminar conversación','Завершить разговор'),()=>close());stop.disabled=true;start.disabled=readOnly;
 const watch=new MutationObserver(()=>{if(!parent.isConnected){dispose()}else if((parent.hidden||!isCurrent())&&busy)close()});
 function dispose(){close();watch.disconnect();window.removeEventListener('pagehide',dispose);window.removeEventListener('mova-nika-account-change',dispose)}
 watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});window.addEventListener('pagehide',dispose,{once:true});window.addEventListener('mova-nika-account-change',dispose,{once:true});
 return {close,dispose};
}
window.MovaNikaVoice=Object.freeze({mount,stop:()=>active?.()});
})();