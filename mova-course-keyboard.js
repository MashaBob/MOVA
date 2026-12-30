(()=> {
 const selector='#lesson-view,#mova-es-panel,#mova-universal-panel';
 const layouts={ru:['й ц у к е н г ш щ з х ъ','ф ы в а п р о л д ж э','я ч с м и т ь б ю ё'],es:['q w e r t y u i o p','a s d f g h j k l ñ','z x c v b n m','á é í ó ú ü ¿ ¡']};
 let target=null,lang='ru',upper=false,keyScale=1,panelScale=1,drag=null;
 const panel=document.createElement('section'),toggle=document.createElement('button');
 panel.id='mova-course-keyboard-panel';
 panel.setAttribute('aria-label','Teclado virtual MOVA');
 toggle.type='button';toggle.textContent='⌨';toggle.setAttribute('aria-label','Abrir teclado MOVA');toggle.setAttribute('aria-expanded','false');
 panel.hidden=true;toggle.hidden=true;
 panel.style.cssText='position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:96vw;max-width:1050px;min-width:300px;height:auto;max-height:52vh;overflow:auto;box-sizing:border-box;padding:12px;background:var(--card,#fff);color:#222;border:2px solid #58bfc1;border-radius:16px;box-shadow:0 4px 24px #0004;z-index:100000';
 toggle.style.cssText='position:fixed;left:14px;bottom:max(14px,env(safe-area-inset-bottom));z-index:99999;padding:12px 16px;border-radius:12px;font-size:22px;background:#e8fbfc;border:2px solid #168f9b;color:#123;box-shadow:0 3px 12px #0003;touch-action:manipulation';
 const css=document.createElement('style');css.textContent='body.mova-keyboard-open #nika-float,body.mova-keyboard-open .nika-float{display:none!important}body.mova-keyboard-open #nika-panel{display:none!important}';document.head.append(css);document.body.append(toggle,panel);
 function eligible(n){return n?.matches('textarea,input:not([type]),input[type=text],input[type=search]')&&!n.readOnly&&!n.disabled&&!!n.closest(selector)&&!n.closest('[role=dialog],.studio-block');}
 function close(){panel.hidden=true;document.body.classList.remove('mova-keyboard-open');toggle.setAttribute('aria-expanded','false')}
 function insert(value){if(!eligible(target)||!target.isConnected)return;const a=target.selectionStart??target.value.length,b=target.selectionEnd??a;target.setRangeText(value==='DEL'?'':value,value==='DEL'&&a===b?Math.max(0,a-1):a,b,'end');target.dispatchEvent(new Event('input',{bubbles:true}));}
 function clampPanel(){if(panel.hidden)return;const r=panel.getBoundingClientRect();panel.style.left=Math.max(0,Math.min(r.left,innerWidth-r.width))+'px';panel.style.top=Math.max(0,Math.min(r.top,innerHeight-r.height))+'px';panel.style.bottom='auto';}
 function render(){
  panel.style.width='min('+Math.round(96*panelScale)+'vw, '+Math.round(1050*panelScale)+'px)';
  panel.style.maxHeight=Math.round(52*panelScale)+'vh';
  panel.replaceChildren();
  const head=document.createElement('div');head.style.cssText='display:flex;align-items:center;gap:8px;touch-action:pan-y;user-select:none;padding:4px 2px 10px';
  const grip=document.createElement('div');grip.textContent='⠿ MOVA · Переместить';grip.style.cssText='flex:1;text-align:center;color:#167b80;font-size:15px;font-weight:600;touch-action:none;padding:8px';
  grip.onpointerdown=e=>{e.preventDefault();const r=panel.getBoundingClientRect();drag={x:e.clientX-r.left,y:e.clientY-r.top};grip.setPointerCapture(e.pointerId);panel.style.transform='none';panel.style.left=r.left+'px';panel.style.top=r.top+'px';panel.style.bottom='auto'};
  grip.onpointermove=e=>{if(!drag)return;panel.style.left=(e.clientX-drag.x)+'px';panel.style.top=(e.clientY-drag.y)+'px';clampPanel()};
  grip.onpointerup=grip.onpointercancel=()=>{drag=null};
  function headButton(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-width:42px;min-height:42px;font-size:20px;border-radius:9px';b.onclick=fn;return b}
  head.append(grip,headButton('−',()=>{panelScale=Math.max(.72,panelScale-.1);keyScale=Math.max(.75,keyScale-.05);render()}),headButton('+',()=>{panelScale=Math.min(1.18,panelScale+.1);keyScale=Math.min(1.6,keyScale+.05);render()}),headButton('×',close));panel.append(head);
  function row(keys){const line=document.createElement('div');line.style.cssText='display:flex;gap:5px;margin:5px 0';for(const [label,action] of keys){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='flex:1;min-width:0;min-height:'+Math.round(48*keyScale)+'px;padding:8px 0;font-size:'+Math.round(20*keyScale)+'px;font-weight:500;border:1px solid #9ab5b7;border-radius:8px;background:#f2f8f8;color:#172b2d;touch-action:manipulation';b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=action;line.append(b)}panel.append(line)}
  row([['RU',()=>{lang='ru';render()}],['ES',()=>{lang='es';render()}]]);\n  row('1 2 3 4 5 6 7 8 9 0'.split(' ').map(k=>[k,()=>insert(k)]));
  for(const line of layouts[lang])row(line.split(' ').map(c=>{const k=upper?c.toUpperCase():c;return [k,()=>insert(k)]}));
  row([['⇧',()=>{upper=!upper;render()}],['.',()=>insert('.')],[',',()=>insert(',')],['Пробел',()=>insert(' ')],['⌫',()=>insert('DEL')]]);
 }
 document.addEventListener('focusin',e=>{if(panel.contains(e.target)||e.target===toggle)return;if(!eligible(e.target)){target=null;toggle.hidden=true;close();return}target=e.target;target.setAttribute('inputmode','none');const root=target.closest(selector);lang=root.id==='mova-es-panel'?'es':root.dataset.keyboardLanguage==='es'?'es':'ru';upper=false;toggle.hidden=false;panel.hidden=false;document.body.classList.add('mova-keyboard-open');toggle.setAttribute('aria-expanded','true');render()});
 toggle.addEventListener('pointerdown',e=>e.preventDefault());toggle.onclick=()=>{if(!eligible(target))return;panel.hidden=!panel.hidden;document.body.classList.toggle('mova-keyboard-open',!panel.hidden);toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)render()};
 window.addEventListener('resize',()=>{if(!panel.hidden)clampPanel()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 new MutationObserver(()=>{if(target&&(!target.isConnected||!target.closest(selector))){target=null;toggle.hidden=true;close()}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
})();