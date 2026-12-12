(()=>{'use strict';
const renderers=new Map();
const base=renderLesson;
window.MovaRussianRender=Object.freeze({
 register(day,renderer){if(!Number.isInteger(day)||day<2||day>30||typeof renderer!=='function'||renderers.has(day))throw Error('Invalid Russian renderer '+day);renderers.set(day,renderer);},
 days(){return [...renderers.keys()].sort((a,b)=>a-b);}
});
renderLesson=function(...args){
 const result=base.apply(this,args);
 if(activeCourse===0)renderers.get(activeDay)?.();
 return result;
};
})();
