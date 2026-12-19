import {createProgressService} from './mova-progress-service.mjs?v=2';
import {installKidsAdmin} from './mova-kids-admin.mjs?v=3';
import {adaptRussianLessons} from './mova-russian-data-adapter.mjs';
import {installSpanishCourse} from './mova-spanish-course.mjs?v=44';
import {installUniversalCourses} from './mova-universal-courses.mjs?v=51';

import {installLearningSync} from './mova-learning-sync.mjs?v=16';

// Shared installation boundary for Russian, Spanish and universal courses.
// Keep Russian storage identities and renderers intact during migration.
export function installCourseEngine(context){
 context=Object.create(context,{progressService:{value:createProgressService(context)}});
 const recover=()=>context.progressService.recoverDrafts()?.catch(e=>console.warn('MOVA draft recovery',e.message));window.addEventListener('online',recover);window.addEventListener('mova-course-access',recover);
 const russian=installLearningSync(context);
 // Kids is a specialized renderer installed by the shared engine, not a Russian lesson.
 installKidsAdmin(context);
 const spanish=installSpanishCourse(context);
 const russianId='f2ed520b-e3e5-4401-b695-0e5ac4495eb8';
 const openCourse=async(course,{day,owner=false,remember=()=>{},student=null}={})=>{
  if(course.id===spanish.ES_COURSE)return spanish.openSpanish();
  if(course.id===russianId){
   if(!owner&&window.movaCourseLanguage!=='ru')await window.movaChooseLanguage('ru');
   remember(russianId);activeCourse=0;activeDay=day??window.movaNextDay?.()??1;renderLesson();show('lesson');return;
  }
  return universal.openUniversalCourse(course,student);
 };
 const universal=installUniversalCourses(Object.create(context,{spanishCourseId:{value:spanish.ES_COURSE},openCourse:{value:openCourse}}));
 const readRussianLessons=()=>adaptRussianLessons(window.MovaRussianData);
 return Object.freeze({...russian,...spanish,...universal,readRussianLessons,openCourse});
}
