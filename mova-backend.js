/** Единое подключение Supabase для авторизации, NIKA и аудио. */
(()=>{
 const base='https://mtxkuijgvygclgubttgz.supabase.co',key='sb_publishable_JWY-g0DxnT2xf2mGp9dV3A_JmDtku2g';
 let pending;
 function getClient(){return pending??=(import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm').then(({createClient})=>createClient(base,key)).catch(error=>{pending=null;throw error}));}
 async function getSession(){const client=await getClient();const {data,error}=await client.auth.getSession();if(error)throw error;return data.session;}
 window.MovaBackend=Object.freeze({base,key,getClient,getSession});
})();
