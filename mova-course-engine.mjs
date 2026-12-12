import {installLearningSync} from './mova-learning-sync.mjs?v=8';
import {installSpanishCourse} from './mova-spanish-course.mjs?v=32';
import {installUniversalCourses} from './mova-universal-courses.mjs?v=32';

// One installation boundary; legacy renderers remain until their data contracts match.
export function installCourseEngine(context){
 const spanish=installSpanishCourse(context);
 const universal=installUniversalCourses(Object.create(context,{spanishCourseId:{value:spanish.ES_COURSE}}));
 return Object.freeze({...spanish,...universal});
}

// Initialize the legacy Russian adapter before account and UI modules, preserving storage identities.
export function installRussianCourseAdapter(context){
 return installLearningSync(context);
}
