/** Общий редактор учебных материалов: интерфейс, сохранение и история версий. */
(()=>{
'use strict';
function fields(parent,{label,fields,snapshot,apply,save,redraw,allowed}){
 if(!allowed())return;
 const {e,b}=window.MovaLessonCore;
 const box=e('details','',parent);e('summary','✎ '+label,box);window.MovaLessonUI.markEditor(box,label);
 const inputs=fields.map(([label,value])=>{const l=e('label',label,box);l.style.display='block';const t=e('textarea','',l);t.value=value??'';t.style.cssText='display:block;width:100%;box-sizing:border-box;min-height:64px;font:inherit;margin:5px 0 10px;padding:8px';return t});
 const status=e('p','',box);const submit=b(box,'Guardar cambios',async()=>{if(!allowed()||submit.disabled)return;submit.disabled=true;try{const next=snapshot();apply(next,inputs.map(t=>t.value));const saved=await save(next);if(saved===false)throw Error('No se pudo guardar');if(box.isConnected&&allowed()){status.textContent='✓ Guardado';redraw?.()}}catch(err){status.textContent=err.message||'Error'}finally{submit.disabled=false}});
 return box;
}
async function update(client,course,day,content){const q=await client.from('mova_language_lessons').update({content}).eq('course_id',course).eq('day',day).select('day').single();if(q.error)throw q.error;return true}
function history(parent,{client,course,day,snapshot,save,redraw,allowed,language}){
 if(!allowed())return;
 const {e,b}=window.MovaLessonCore;const panel=e('details','');panel.className='mova-editor-history';panel.dataset.russianEditor='1';if(language==='ru'){panel.dataset.russianHistory='1';panel.classList.add('lesson-block');parent.prepend(panel)}else parent.append(panel);
 e('summary','История версий и резервная копия',panel);
 const status=e('p','',panel);
 b(panel,'Скачать урок JSON',()=>{if(!allowed())return;const u=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='MOVA-'+language+'-day-'+day+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)});
 const list=e('div','',panel);const load=b(panel,'Загрузить историю',async()=>{if(!allowed()||load.disabled)return;load.disabled=true;try{const db=await client();const q=await db.from('mova_lesson_revisions').select('revision_id,created_at,content').eq('course_id',course).eq('day',day).order('revision_id',{ascending:false}).limit(30);if(q.error)throw q.error;if(!allowed()||!panel.isConnected)return;list.replaceChildren();if(!q.data.length)e('p','Нет предыдущих версий',list);for(const row of q.data){const line=e('div','',list);e('p',new Date(row.created_at).toLocaleString(),line);const restore=b(line,'Восстановить',async()=>{if(!allowed()||restore.disabled||!confirm('Восстановить эту версию урока?'))return;restore.disabled=true;try{if(await save(row.content)!==false&&allowed()&&panel.isConnected)redraw?.()}catch(err){status.textContent=err.message||'Error'}finally{restore.disabled=false}})}}catch(err){status.textContent=err.message||'Error'}finally{load.disabled=false}});
 return panel;
}
window.MovaLessonEditor=Object.freeze({fields,update,history});
})();
