// Server-only login handler. Never log request bodies or tokens.
module.exports = async function(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).end();
 const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_ANON_KEY, service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key||!service)return res.status(503).json({error:'monitor_not_configured'});
 if(req.headers.origin!=='https://heymova.com')return res.status(403).end();
 const {email,password}=req.body||{};
 if(typeof email!=='string'||email.length>320||!email.includes('@')||typeof password!=='string'||password.length>1024)return res.status(400).json({error:'invalid_input'});
 // Do not activate until trusted client-IP forwarding and rate limiting are verified.
 if(process.env.MOVA_AUTH_MONITOR_ENABLED!=='true')return res.status(503).json({error:'monitor_not_enabled'});
 try{
 const ip=req.headers['x-vercel-forwarded-for'];
 const secret=process.env.MOVA_AUTH_RATE_SECRET;
 if(typeof ip!=='string'||!require('node:net').isIP(ip.trim())||!secret||secret.length<32)return res.status(503).json({error:'rate_limit_unavailable'});
 const hash=require('node:crypto').createHmac('sha256',secret).update(ip.trim()).digest('hex');
 const limit=await fetch(url+'/rest/v1/rpc/mova_auth_rate_check',{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify({p_source_hash:hash}),signal:AbortSignal.timeout(3000)});
 if(!limit.ok)return res.status(503).json({error:'rate_limit_unavailable'});
 if(await limit.json()!==true){res.setHeader('Retry-After','60');return res.status(429).json({error:'rate_limit_exceeded'});}
 const response=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email,password}),signal:AbortSignal.timeout(10000)});
 const data=await response.json();
 const successful=response.ok&&!!data.access_token;
 const code=typeof data.error_code==='string'&&/^[a-z_]{1,80}$/.test(data.error_code)?data.error_code:'unknown';
 try{const audit=await fetch(url+'/rest/v1/mova_auth_attempts',{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({email:email.trim(),successful,error_code:successful?null:code}),signal:AbortSignal.timeout(3000)});if(!audit.ok)console.error('MOVA_AUTH_MONITOR_WRITE_FAILED');}catch{console.error('MOVA_AUTH_MONITOR_WRITE_FAILED');}
 return res.status(response.status).json(data);
 }catch{return res.status(502).json({error:'auth_unavailable'});}
};