import {createUniversalMedia} from './mova-universal-media.mjs';
import {renderSpeech} from './mova-universal-speech.mjs';
import {practiceHint} from './mova-practice-hints.mjs';
import {createSpanishPracticeContent} from './mova-spanish-practice-content.mjs';
import {formatSpanishPracticeProgress} from './mova-spanish-practice-progress.mjs';
import {createSpanishPracticePosition} from './mova-spanish-practice-position.mjs';
import {createSpanishVocabulary} from './mova-spanish-vocabulary.mjs';
import {createSpanishDialogues} from './mova-spanish-dialogues.mjs';
import {renderLessonTheory} from './mova-lesson-theory.mjs';
import {startWordSearch} from './mova-word-search.mjs';
import {startSpanishLettersGame} from './mova-spanish-letters-game.mjs';
import {startSpanishListenGame} from './mova-spanish-listen-game.mjs';
import {startSpanishMemoryGame} from './mova-spanish-memory-game.mjs';
import {startSpanishTranslationGame} from './mova-spanish-translation-game.mjs';
import {createProgressService} from './mova-progress-service.mjs';
import {installKidsAdmin} from './mova-kids-admin.mjs?v=3';
import {adaptRussianLessons} from './mova-russian-data-adapter.mjs';
import {installSpanishCourse} from './mova-spanish-course.mjs?v=41';
import {installUniversalCourses} from './mova-universal-courses.mjs?v=48';

import {installLearningSync} from './mova-learning-sync.mjs?v=13';

// Shared installation boundary for Russian, Spanish and universal courses.
// Keep Russian storage identities and renderers intact during migration.
export function installCourseEngine(context){
 const games=Object.freeze({wordSearch:startWordSearch,letters:startSpanishLettersGame,listening:startSpanishListenGame,memory:startSpanishMemoryGame,translation:startSpanishTranslationGame});
 const lessonComponents=Object.freeze({vocabulary:createSpanishVocabulary,dialogues:createSpanishDialogues,theory:renderLessonTheory,practiceHint,practiceContent:createSpanishPracticeContent,practiceProgress:formatSpanishPracticeProgress,practicePosition:createSpanishPracticePosition,speech:renderSpeech,mountNika:options=>window.MovaNikaVoice.mount(options)});
 context=Object.create(context,{progressService:{value:createProgressService(context)},games:{value:games},lessonComponents:{value:lessonComponents},media:{value:Object.freeze(createUniversalMedia(context))},validator:{get:()=>window.MovaUniversalEngine}});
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
 return Object.freeze({...russian,...spanish,...universal,readRussianLessons,openCourse,games,lessonComponents, get validator(){return context.validator}});
}
