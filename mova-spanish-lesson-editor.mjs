export function createSpanishLessonEditor({ context, courseId: ES_COURSE, day: d, lesson, editAllowed, valid, draw }) {
  async function persistLesson(next) {
    if (!editAllowed || !valid()) return false;
    await window.MovaLessonEditor.update(
      context.client,
      ES_COURSE,
      d,
      next,
    );
    if (!valid()) return false;
    Object.assign(lesson, next);
    return true;
  }
  function addRevisionTools(parent) {
    return window.MovaLessonEditor.history(parent, {
      client: () => context.client,
      course: ES_COURSE,
      day: d,
      snapshot: () => ({ course_id: ES_COURSE, day: d, content: lesson }),
      save: persistLesson,
      redraw: () => draw(d),
      allowed: () => editAllowed && valid(),
      language: "es",
    });
  }
  function editFields(parent, label, fields, apply, redraw) {
    return window.MovaLessonEditor.fields(parent, {
      label,
      fields,
      snapshot: () => JSON.parse(JSON.stringify(lesson)),
      apply,
      save: persistLesson,
      redraw,
      allowed: () => editAllowed && valid(),
    });
  }
  return { persistLesson, addRevisionTools, editFields };
}
