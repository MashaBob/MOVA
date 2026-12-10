import { count, rounds, taskKey } from './mova-spanish-lesson-rules.mjs';

export function createSpanishLessonState({ core, answers, lessons }) {
  const lessonState = (d) =>
    core.roundState({
      count: count(d),
      rounds: rounds(d),
      key: (i, j) => taskKey(d, i, j),
      read: (k) => answers.get(d + ":" + k),
    });
  const blockDone = (d, i) => lessonState(d).blockDone(i);
  const completed = (d) => lessonState(d).finished();
  const nextDay = () => lessons.find((x) => !completed(x.day))?.day || 30;
  return { lessonState, blockDone, completed, nextDay };
}
