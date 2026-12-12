import {universalTaskIdentity} from './mova-course-identity.mjs';
export function createSpanishAnswerStorage({ spanishAnswerNormalizer, personal, review, valid, current, k, uid, ES_COURSE, d, preview, temp, f, context, answers, refresh }) {
  const submit = window.MovaLessonCore.createAnswerSubmission({
    normalize: spanishAnswerNormalizer(personal),
    readOnly: review,
    isCurrent: valid,
    write: async ({ value, correct }) => {
      if (!correct && current(k)?.correct) return;
      const record = {
        user_id: uid,
        course_id: ES_COURSE,
        day: d,
        task: k,
        answer: value,
        correct,
        updated_at: new Date().toISOString(),
      };
      if (preview) {
        temp.set(k, record);
        return;
      }
      f.textContent = "Сохранение…";
      const result = await window.MovaLearningStore.create(
        context.client,
      ).save("answers", record);
      if (result.error) throw result.error;
      if (valid()) {
        answers.set(universalTaskIdentity(d, k), record);
        refresh();
      }
    },
  });
  return submit;
}
