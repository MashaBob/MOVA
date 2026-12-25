// Standalone handoff for a reviewer without a Vercel account. Always build with zero settings.
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from './build.mjs';

export function portable(){
 const tmp=mkdtempSync(join(tmpdir(),'mova-offline-'));
 const dir=join(tmp,'sandbox');
 try{
  if(build(dir,{})!=='sandbox')throw Error('Offline build required');
  const read=file=>readFileSync(join(dir,file),'utf8').replace(/\r\n?/g,'\n');
  // Give each module a bare name. Relative imports cannot resolve inside data URLs.
  const imports={};
  for(const file of readdirSync(dir,{recursive:true}).sort()){
   if(!file.endsWith('.mjs'))continue;
   const name=file.replaceAll('\\','/');
   const source=read(file).replace(/\bfrom\s*['"](\.[^'"?]+\.mjs)(?:\?[^'"]*)?['"]/g,(_,dependency)=>{
    const url=new URL(dependency,'https://sandbox.invalid/'+name);
    return 'from "mova'+url.pathname+'"';
   });
   imports['mova/'+name]='data:text/javascript;charset=utf-8;base64,'+Buffer.from(source).toString('base64');
  }
  const hashes=new Set();
  function inline(source,type=''){
   if(/<\/script/i.test(source))throw Error('Unsafe inline script');
   hashes.add("'sha256-"+createHash('sha256').update(source).digest('base64')+"'");
   return '<script'+(type?' type="'+type+'"':'')+'>'+source+'</script>';
  }
  let html=read('index.html').replace('href="./"','href="?course=ru"')
   .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>'+read(file)+'</style>')
   .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
    let source=read(file);
    if(file==='mova-special-exercises.js'&&existsSync(join(dir,'nika-v1.png'))){
     const image=readFileSync(join(dir,'nika-v1.png')).toString('base64');
     source="const movaPreviewImage='data:image/png;base64,"+image+"';\n"+source.replaceAll("'nika-v1.png'",'movaPreviewImage');
    }
    return inline(source);
   })
   .replace('<script type="module" src="staging/sandbox.mjs"></script>',()=>
    inline(JSON.stringify({imports}),'importmap')+inline('import "mova/staging/sandbox.mjs";','module'));
  if(/<script[^>]+ src=|<link rel="stylesheet"/.test(html))throw Error('Unbundled asset');
  return html.replace("script-src 'self'","script-src data: "+[...hashes].join(' '));
 }finally{
  rmSync(tmp,{recursive:true,force:true});
 }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=fileURLToPath(new URL('../dist/',import.meta.url));
 mkdirSync(dir,{recursive:true});
 writeFileSync(join(dir,'MOVA-staging.html'),portable());
}
