import {AGE_GROUPS,LESSON_FORMATS} from './mova-kids-policy.mjs';
export function installKidsAdmin(context){
 const anchor=document.getElementById('role-switch');
 if(!anchor)return;
 const button=document.createElement('button');
 button.type='button';button.textContent='MOVA Kids';button.hidden=true;
 anchor.after(button);
 const dialog=document.createElement('dialog');
 dialog.style.cssText='width:min(920px,94vw);max-height:90dvh;border:1px solid #b7e6e3;border-radius:20px;padding:24px;overflow:auto;background:#f7ffff;color:#153d46';
 const title=document.createElement('h2');title.textContent='MOVA Kids Studio';
 const close=document.createElement('button');close.textContent='Cerrar';close.type='button';close.onclick=()=>dialog.close();
 const status=document.createElement('p');status.textContent='Vista de configuración. Alumnos y tutores pendientes de conexión segura.';
 const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px';
 for(const group of AGE_GROUPS){
  const card=document.createElement('article');card.style.cssText='background:white;border:1px solid #b7e6e3;border-radius:16px;padding:18px';
  const h=document.createElement('h3');h.textContent='MOVA '+group.id[0].toUpperCase()+group.id.slice(1);
  const p=document.createElement('p');p.textContent=group.min+'–'+group.max+' años · '+group.minutes+' min';
  const list=document.createElement('ul');for(const format of LESSON_FORMATS[group.id]){const li=document.createElement('li');li.textContent=format.replaceAll('_',' ');list.append(li);}
  card.append(h,p,list);grid.append(card);
 }
 dialog.append(title,close,status,grid);document.body.append(dialog);
 const allowed=()=>Boolean(context.currentUser&&window.movaCourseOwner);
 function sync(){button.hidden=!allowed();if(!allowed()&&dialog.open)dialog.close();}
 button.onclick=()=>{if(allowed()&&!dialog.open)dialog.showModal();};
 window.addEventListener('mova-course-access',sync);sync();
}
