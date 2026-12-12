import {adaptRussianLessons} from './mova-russian-data-adapter.mjs';
import {installSpanishCourse} from './mova-spanish-course.mjs?v=32';
import {installUniversalCourses} from './mova-universal-courses.mjs?v=32';

import {installLearningSync} from './mova-learning-sync.mjs?v=8';

// Shared installation boundary for Russian, Spanish and universal courses.
// Keep Russian storage identities and renderers intact during migration.
export function installCourseEngine(context){
 const russian=installLearningSync(context);
 const spanish=installSpanishCourse(context);
 const universal=installUniversalCourses(Object.create(context,{spanishCourseId:{value:spanish.ES_COURSE}}));
 const readRussianLessons=()=>adaptRussianLessons(window.MovaRussianData);
 return Object.freeze({...russian,...spanish,...universal,readRussianLessons});
}
