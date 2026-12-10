/** Resolve private lesson media and guard asynchronous attachment by account. */
export function createUniversalMedia(context){
const mediaPrefix='https://mtxkuijgvygclgubttgz.supabase.co/storage/v1/object/authenticated/mova-studio-media/';
async function resolveMedia(url){if(!url.startsWith(mediaPrefix))return url;const q=await context.client.storage.from('mova-studio-media').createSignedUrl(url.slice(mediaPrefix.length),3600);if(q.error)throw q.error;return q.data.signedUrl}
function attachMedia(node,url,attribute='src'){if(!url.startsWith(mediaPrefix)){node[attribute]=url;return}const uid=context.currentUser;resolveMedia(url).then(src=>{if(node.isConnected&&uid===context.currentUser)node[attribute]=src}).catch(()=>{if(node.isConnected&&uid===context.currentUser){const msg=document.createElement('p');msg.textContent='No se pudo cargar el archivo.';node.after(msg)}})}

return { resolveMedia, attachMedia };
}
