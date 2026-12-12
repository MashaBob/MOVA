import {installSpanishCourse} from './mova-spanish-course.mjs?v=32';
import {installUniversalCourses} from './mova-universal-courses.mjs?v=32';

export const learningSession=Object.freeze({
 resumeKey:(userId,courseId)=>'mova-resume:'+userId+':'+courseId,
 isNewer:(incoming,current)=>Boolean(incoming?.saved_at)&&String(incoming.saved_at)>String(current?.saved_at||'')
});
// One installation boundary; legacy renderers remain until their data contracts match.
export function installCourseEngine(context){
 const shared=Object.create(context,{learningSession:{value:learningSession}});
 const spanish=installSpanishCourse(shared);
 const universal=installUniversalCourses(Object.create(shared,{spanishCourseId:{value:spanish.ES_COURSE}}));
 return Object.freeze({...spanish,...universal});
}
