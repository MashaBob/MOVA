import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deployment} from './environment.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const input=file=>readFileSync(join(root,file),'utf8');

function stagingPage(source,base){
 const socket=base.replace('https://','wss://');
 const policy=[
  "default-src 'self'", "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' https://fonts.gstatic.com data:",
  "connect-src 'self' https://cdn.jsdelivr.net "+base+' '+socket,
  "img-src 'self' blob: data: "+base, "media-src 'self' blob: data: "+base,
  "frame-src 'self'", "object-src 'none'", "form-action 'self'", "base-uri 'self'"
 ].join('; ');
 const charset=/<meta charset="utf-8">/i;
 if(!charset.test(source))throw Error('Missing charset for staging policy');
 return source.replace(charset,'$&<meta name="robots" content="noindex,nofollow">'+
  '<meta http-equiv="Content-Security-Policy" content="'+policy+'">')
  .replace(/<title>/i,'<title>STAGING · ')
  .replace(/<body([^>]*)>/i,'<body$1><div style="background:#fff1b8;color:#512f02;text-align:center;padding:6px;position:relative;z-index:10000;font:600 14px sans-serif">STAGING · Только тестовые аккаунты · Платежи отключены</div>');
}

export function build(output,env){
 const config=deployment(env);
 const sandbox=config.environment==='sandbox';
 if(existsSync(output))throw Error('Use an empty output path');
 mkdirSync(output,{recursive:true});
 const copy=file=>{
  const target=join(output,file);
  mkdirSync(dirname(target),{recursive:true});
  cpSync(join(root,file),target,{recursive:true});
 };
 const write=(file,source)=>writeFileSync(join(output,file),source);
 if(config.environment!=='production')write('robots.txt','User-agent: *\nDisallow: /\n');
 if(sandbox){
  // Publish only the offline lesson shell and its dependencies. No login page or SDK.
  const page=input('staging/sandbox.html');
  const included=new Set();
  function include(file){
   if(included.has(file))return;
   if(!/^(?:staging\/|content\/(?:ru|es)\/|styles\/)?[\w.-]+\.(?:m?js|css)$/.test(file))
    throw Error('Unexpected sandbox asset: '+file);
   included.add(file);
   copy(file);
   if(file.endsWith('.mjs')){
    for(const [,dependency] of input(file).matchAll(/\bfrom\s*['"](\.[^'"?]+\.mjs)(?:\?[^'"]*)?['"]/g)){
     const child=new URL(dependency,'https://sandbox.invalid/'+file);
     include(child.pathname.slice(1));
    }
   }
  }
  for(const [,file] of page.matchAll(/<(?:script|link) [^>]*(?:src|href)="([^"?]+)(?:\?[^"]*)?"/g))include(file);
  if(existsSync(join(root,'nika-v1.png')))copy('nika-v1.png');
  write('index.html',page);
 }else{
  for(const file of ['audio','content','styles'])copy(file);
  for(const file of readdirSync(root)){
   if(!/^[\w.-]+\.(?:m?js|css|html|png|mp3)$/.test(file))continue;
   if(file==='mova-backend.js'){
    write(file,'window.MovaDeployment=Object.freeze('+JSON.stringify(config)+');\n'+input(file));
   }else if(config.environment==='staging'&&file.endsWith('.html')){
    write(file,stagingPage(input(file),config.base));
   }else copy(file);
  }
 }
 return config.environment;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=join(root,'dist');
 rmSync(dir,{recursive:true,force:true});
 console.log('MOVA deployment mode:',build(dir,process.env));
}
