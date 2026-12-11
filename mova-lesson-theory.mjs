/** Shared theory presentation; content remains lesson-specific. */
export function renderLessonTheory(parent,{language='es',purpose='',goals=[],summary='',details=''}={}){
 const doc=parent.ownerDocument;
 const ru=language==='ru';
 const add=(tag,value,root=parent)=>{const node=doc.createElement(tag);node.textContent=value;root.append(node);return node;};
 if(purpose){add('h4',ru?'¿Para qué sirve esta lección?':'Зачем нужен этот урок?');add('p',purpose);}
 if(Array.isArray(goals)&&goals.length){add('h4',ru?'Después de la lección podrás:':'После урока ты сможешь:');const list=add('ul','');for(const goal of goals)add('li',goal,list);}
 if(summary){const p=add('p',summary);p.style.whiteSpace='pre-wrap';p.style.lineHeight='1.65';}
 if(details){const disclosure=createTheoryDisclosure(parent,language);const p=add('p',Array.isArray(details)?details.join('\n\n'):details,disclosure);p.style.whiteSpace='pre-wrap';p.style.lineHeight='1.65';}
 return parent;
}

export function createTheoryDisclosure(parent,language='es'){
 const doc=parent.ownerDocument, disclosure=doc.createElement('details'), label=doc.createElement('summary');
 label.textContent=language==='ru'?'Regla gramatical detallada':'Подробное грамматическое правило';
 disclosure.append(label);parent.append(disclosure);return disclosure;
}
