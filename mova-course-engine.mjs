import {createProgressService} from './mova-progress-service.mjs';
import {installKidsAdmin} from './mova-kids-admin.mjs?v=3';
import {adaptRussianLessons} from './mova-russian-data-adapter.mjs';
import {installSpanishCourse} from './mova-spanish-course.mjs?v=41';
import {installUniversalCourses} from './mova-universal-courses.mjs?v=48';

import {installLearningSync} from './mova-learning-sync.mjs?v=13';

// Shared installation boundary for Russian, Spanish and universal courses.
// Keep Russian storage identities and renderers intact during migration.
export function installCourseEngine(context){
 context=Object.create(context,{progressService:{value:createProgressService(context)}});
 const russian=installLearningSync(context);
 // Kids is a specialized renderer installed by the shared engine, not a Russian lesson.
 installKidsAdmin(context);
 const spanish=installSpanishCourse(context);
 const russianId='f2ed520b-e3e5-4401-b695-0e5ac4495eb8';
 const openCourse=async(course,{day,owner=false,remember=()=>{},student=null}={})=>{
  // Only explicitly migrated legacy courses may enter the universal renderer.
  if((course.id===spanish.ES_COURSE||course.id===russianId)&&course.unified_migration_verified===true){
   const rows=await context.client.from('mova_language_lessons').select('*').eq('course_id',course.id).order('day');
   if(rows.error)throw Error('No se pudo comprobar el curso migrado');
   window.MovaUniversalEngine.validateRows(course,rows.data);
   return universal.openUniversalCourse(course,student);
  }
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
