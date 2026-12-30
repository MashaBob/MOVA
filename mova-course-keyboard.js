(()=> {
 const selector='#lesson-view,#mova-es-panel,#mova-universal-panel';
 const layouts={ru:['й ц у к е н г ш щ з х ъ','ф ы в а п р о л д ж э','я ч с м и т ь б ю ё'],es:['q w e r t y u i o p','a s d f g h j k l ñ','z x c v b n m','á é í ó ú ü ¿ ¡']};
 let target=null,lang='ru',upper=false;
 const panel=document.createElement('div'),toggle=document.createElement('button');
 toggle.type='button';toggle.textContent='⌨';toggle.setAttribute('aria-label','Teclado virtual / Виртуальная клавиатура');toggle.setAttribute('aria-expanded','false');
 panel.hidden=true;toggle.hidden=true;
 panel.style.cssText='position:fixed;bottom:12px;left:50%;transform:translateX(-50%);width:min(98vw,760px);min-width:320px;max-width:98vw;min-height:210px;max-height:75vh;overflow:auto;resize:both;padding:12px;background:var(--card,#fff);color:#222;border:1px solid #58bfc1;border-radius:12px;box-shadow:0 4px 24px #0003;z-index:9999';
 toggle.style.cssText='position:fixed;right:12px;bottom:12px;z-index:9998;padding:8px 12px;border-radius:10px';
 document.body.append(toggle,panel);
 function eligible(n){return n?.matches('textarea,input:not([type]),input[type=text],input[type=search]')&&!n.readOnly&&!n.disabled&&!!n.closest(selector)&&!n.closest('[role=dialog],.studio-block');}
 function close(){panel.hidden=true;toggle.setAttribute('aria-expanded','false')}
 function insert(value){if(!eligible(target)||!target.isConnected)return;const a=target.selectionStart??target.value.length,b=target.selectionEnd??a;target.setRangeText(value==='DEL'?'':value,value==='DEL'&&a===b?Math.max(0,a-1):a,b,'end');target.dispatchEvent(new Event('input',{bubbles:true}));}
 function clampPanel(){if(panel.hidden||!panel.style.top)return;const r=panel.getBoundingClientRect();panel.style.left=Math.max(0,Math.min(r.left,innerWidth-r.width))+'px';panel.style.top=Math.max(0,Math.min(r.top,innerHeight-r.height))+'px';}
 function reveal(){if(panel.hidden||!eligible(target))return;const a=target.getBoundingClientRect(),b=panel.getBoundingClientRect();if(a.bottom+80>b.top&&a.top<b.bottom&&a.right>b.left&&a.left<b.right){target.scrollIntoView({block:'center',inline:'nearest'});}}
 function render(){panel.replaceChildren();const grip=document.createElement('div');grip.textContent='⠿  Mover / Переместить';grip.style.cssText='cursor:grab;touch-action:none;user-select:none;text-align:center;padding:8px;color:#167b80;font-size:14px';panel.append(grip);let drag=null;grip.onpointerdown=e=>{e.preventDefault();const r=panel.getBoundingClientRect();drag={x:e.clientX-r.left,y:e.clientY-r.top};grip.setPointerCapture(e.pointerId);panel.style.transform='none';panel.style.bottom='auto';panel.style.left=r.left+'px';panel.style.top=r.top+'px'};grip.onpointermove=e=>{if(!drag)return;panel.style.left=(e.clientX-drag.x)+'px';panel.style.top=(e.clientY-drag.y)+'px';clampPanel()};grip.onpointerup=grip.onpointercancel=()=>{drag=null};function row(keys){const line=document.createElement('div');line.style.cssText='display:flex;gap:3px;margin:3px 0';for(const [label,action] of keys){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='flex:1;min-width:0;padding:14px 0;font-size:19px;min-height:48px;border:1px solid #aaa;border-radius:5px;background:#f2f6f6;color:#222';b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=action;line.append(b)}panel.append(line)}
 row([['RU',()=>{lang='ru';render()}],['ES',()=>{lang='es';render()}],['×',close]]);
 for(const line of layouts[lang])row(line.split(' ').map(c=>{const k=upper?c.toUpperCase():c;return [k,()=>insert(k)]}));
 row([['⇧',()=>{upper=!upper;render()}],['.',()=>insert('.')],[',',()=>insert(',')],['␣',()=>insert(' ')],['⌫',()=>insert('DEL')]]);
 }
 document.addEventListener('focusin',e=>{if(panel.contains(e.target)||e.target===toggle)return;if(!eligible(e.target)){target=null;toggle.hidden=true;close();return}if(target!==e.target){target=e.target;const root=target.closest(selector);lang=root.id==='mova-es-panel'?'es':root.dataset.keyboardLanguage==='es'?'es':'ru';upper=false;render()}toggle.hidden=false;close()});
 toggle.addEventListener('pointerdown',e=>e.preventDefault());toggle.onclick=()=>{if(!eligible(target))return;panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){render();clampPanel();requestAnimationFrame(reveal)}};
 window.addEventListener('resize',clampPanel);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 new MutationObserver(()=>{if(target&&(!target.isConnected||!target.closest(selector))){target=null;toggle.hidden=true;close()}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
})();