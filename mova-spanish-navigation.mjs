export function createSpanishNavigation({pages,menu,button,day,review,getSelectedPage,setSelectedPage,isPracticeReady,startPractice,onPage=()=>{}}) {
 function page(n) {
  setSelectedPage(n);
  window.MovaLessonCore.bindPageNavigation(pages,menu.querySelectorAll("button"),n);
  if(n === 3 && isPracticeReady()) startPractice();
  onPage();
 }
 ["01 · Начало","02 · Слова","03 · Диалоги","04 · Практика","05 · Игры","Аудио"].forEach((t,i)=>button(menu,t,()=>page(i)));
 page(day === 30 && getSelectedPage() === 0 ? 3 : Math.min(getSelectedPage(),pages.length-1));
 window.MovaLessonUI?.attach(menu,day,{review,language:"es"});
 return page;
}
