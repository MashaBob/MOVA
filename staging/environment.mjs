// These are the existing public browser settings. No privileged API keys belong here.
const production=Object.freeze({
 environment:'production',
 base:'https://mtxkuijgvygclgubttgz.supabase.co',
 key:'sb_publishable_JWY-g0DxnT2xf2mGp9dV3A_JmDtku2g'
});

export function deployment(env){
 const branch=env.VERCEL_GIT_COMMIT_REF;
 if(env.VERCEL_ENV==='production'){
  if(branch!=='main')throw Error('Only main may build the MOVA production deployment.');
  return production;
 }
 const url=env.MOVA_STAGING_SUPABASE_URL;
 const key=env.MOVA_STAGING_SUPABASE_PUBLISHABLE_KEY;
 if(!url&&!key)return {environment:'sandbox'};
 if(env.VERCEL||env.VERCEL_ENV||branch){
  if(env.VERCEL_ENV!=='preview'||branch!=='staging'){
   throw Error('Scope the two MOVA_STAGING variables to Preview on staging only.');
  }
 }
 if(!/^https:\/\/[a-z]{20}\.supabase\.co\/?$/.test(url||'')||!/^sb_publishable_[a-zA-Z0-9_-]{20,}$/.test(key||'')){
  throw Error('Expected the staging project URL and a publishable key. Never provide a secret or service role key.');
 }
 const base=new URL(url).origin;
 if(base===production.base||key===production.key)throw Error('Production Supabase settings rejected for staging.');
 return {environment:'staging',base,key};
}
