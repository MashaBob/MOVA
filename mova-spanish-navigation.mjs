export function createSpanishNavigation({pages,menu,button,day,review,getSelectedPage,setSelectedPage,isPracticeReady,startPractice,onPage=()=>{}}) {
 function page(n) {
  setSelectedPage(n);
  window.MovaLessonCore.bindPageNavigation(pages,menu.querySelectorAll("button"),n);
  if(n === 3 && isPracticeReady()) startPractice();
  onPage();
 }
 ["01 · Начало","02 · Слова","03 · Диалоги","04 · Практика","05 · Игры","Аудио"].forEach((t,i)=>{const tab=button(menu,t,()=>page(i));tab.style.minHeight="48px";tab.style.padding="12px 18px";tab.style.fontSize="15px";tab.style.border="1px solid #72c9cf";tab.style.borderRadius="12px";});
 page(day === 30 && getSelectedPage() === 0 ? 3 : Math.min(getSelectedPage(),pages.length-1));
 window.MovaLessonUI?.attach(menu,day,{review,language:"es"});
 return page;
}
