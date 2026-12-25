/** Единое подключение Supabase для авторизации, NIKA и аудио. */
(()=>{
 // Populated only by the static build. A raw checkout cannot connect to Supabase.
 const {base='',key='',environment='unconfigured'}=window.MovaDeployment||{};
 let pending;
 function getClient(){
  if(!base||!key)return Promise.reject(Error('Build the site before opening it.'));
  return pending??=(import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm').then(({createClient})=>createClient(base,key)).catch(error=>{pending=null;throw error}));}
 async function getSession(){const client=await getClient();const {data,error}=await client.auth.getSession();if(error)throw error;return data.session;}
 window.MovaBackend=Object.freeze({base,key,environment,getClient,getSession});
})();
