import { spanishProgress } from './mova-spanish-lesson-state.mjs?v=2';

export const RUSSIAN_LEGACY_COURSE_ID = 'f2ed520b-e3e5-4401-b695-0e5ac4495eb8';
export const SPANISH_LEGACY_COURSE_ID = 'cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb';

export function startTeacherProgressPolling({
  refresh, isCurrent, isVisible = () => true, intervalMs = 5000,
  setIntervalFn = setInterval, clearIntervalFn = clearInterval
}) {
  let stopped = false, busy = false, timer;
  timer = setIntervalFn(async () => {
    if (stopped) return;
    if (!isCurrent()) {
      stopped = true;
      clearIntervalFn(timer);
      return;
    }
    if (!isVisible() || busy) return;
    busy = true;
    try { await refresh(); } finally { busy = false; }
  }, intervalMs);
  return () => {
    if (stopped) return;
    stopped = true;
    clearIntervalFn(timer);
  };
}

const answerMapFor = rows => new Map(rows.map(row => [row.day + ':' + row.task, row]));
const sum = values => values.reduce((total, value) => total + (Number(value) || 0), 0);

function completedUniversalLessons(lessons, answers) {
  return lessons.filter(row => {
    const exercises = row.content?.exercises;
    return Array.isArray(exercises) && exercises.length > 0 &&
      exercises.every((_, index) => answers.get(row.day + ':' + index)?.correct === true);
  }).length;
}

/**
 * Build a teacher-only, course-scoped progress snapshot for one learner.
 * The caller supplies rows already read from Supabase; this function never writes.
 */
export function teacherCourseProgressForStudent({
  student, courses = [], enrollments = [], answers = [], blocks = [], sections = [], lessons = [],
  russianProgress = null, universalProgress = null
}) {
  const userId = student?.user_id;
  if (!userId) return [];

  const courseIds = new Set();
  for (const row of enrollments) if (row.user_id === userId && row.course_id) courseIds.add(row.course_id);
  for (const row of answers) if (row.user_id === userId && row.course_id) courseIds.add(row.course_id);
  for (const row of sections) if (row.user_id === userId && row.course_id) courseIds.add(row.course_id);
  if (student.language === 'ru') courseIds.add(RUSSIAN_LEGACY_COURSE_ID);
  if (student.language === 'es') courseIds.add(SPANISH_LEGACY_COURSE_ID);

  const result = [];
  for (const courseId of courseIds) {
    const course = courses.find(item => item.id === courseId && item.published === true);
    if (!course) continue;

    const courseAnswers = answers.filter(row => row.user_id === userId && row.course_id === courseId);
    const courseBlocks = blocks.filter(row => row.user_id === userId);
    const courseSections = sections.filter(row => row.user_id === userId && row.course_id === courseId);
    const courseLessons = lessons.filter(row => row.course_id === courseId).sort((a, b) => a.day - b.day);
    const enrolled = enrollments.some(row => row.user_id === userId && row.course_id === courseId);
    const hasActivity = courseAnswers.length > 0 || courseBlocks.length > 0 && courseId === RUSSIAN_LEGACY_COURSE_ID || courseSections.length > 0;
    let progress = null, done = 0, total = 0, percent = null, completedLessons = 0;

    if (courseId === RUSSIAN_LEGACY_COURSE_ID) {
      progress = russianProgress?.(courseBlocks) ?? null;
      if (!progress) continue;
      done = sum(progress.counts || []);
      total = sum(progress.totals || []);
      percent = Number(progress.percent) || 0;
      completedLessons = (progress.counts || []).filter((count, index) => count >= (progress.totals || [])[index]).length;
    } else if (courseId === SPANISH_LEGACY_COURSE_ID) {
      const days = courseLessons.length
        ? courseLessons.map(row => ({ day: row.day }))
        : Array.from({ length: Number(course.total_days) || 30 }, (_, index) => ({ day: index + 1 }));
      progress = spanishProgress(answerMapFor(courseAnswers), days);
      done = progress.done;
      total = progress.total;
      percent = total ? Math.round(done * 100 / total) : 0;
      completedLessons = [...progress.lessons.values()].filter(item => item.finished).length;
    } else {
      if (!courseLessons.length || typeof universalProgress !== 'function') continue;
      progress = universalProgress(courseLessons, answerMapFor(courseAnswers));
      if (!progress) continue;
      done = progress.done;
      total = progress.total;
      percent = progress.percent;
      completedLessons = completedUniversalLessons(courseLessons, answerMapFor(courseAnswers));
    }

    result.push({
      courseId, title: course.title, language: course.language, level: course.level || '',
      done, total, percent, completedLessons,
      lessonCount: courseLessons.length || Number(course.total_days) || 0,
      sectionsViewed: courseSections.length, enrolled, hasActivity, progress
    });
  }

  return result.sort((a, b) => a.language.localeCompare(b.language) || a.title.localeCompare(b.title));
}

/**
 * Read only one learner's progress rows for the teacher dashboard.
 * All requests are explicitly scoped by user_id and paginated.
 */
export async function loadTeacherProgressRows(client, userId) {
  if (!userId) throw new Error('A learner id is required');
  const readAll = async (table, columns, orderBy) => {
    const rows = [];
    for (let offset = 0; ; offset += 500) {
      let query = client.from(table).select(columns).eq('user_id', userId);
      for (const column of orderBy) query = query.order(column);
      query = query.range(offset, offset + 499);
      const result = await query;
      if (result.error) throw result.error;
      rows.push(...(result.data || []));
      if (!result.data || result.data.length < 500) return rows;
    }
  };
  const [blocks, sections, answers] = await Promise.all([
    readAll('mova_completed_blocks', 'user_id,day_number,block_number', ['day_number','block_number']),
    readAll('mova_section_progress', 'user_id,course_id,day,section_key', ['course_id','day','section_key']),
    readAll('mova_language_answers', 'user_id,course_id,day,task,correct', ['course_id','day','task'])
  ]);
  return { blocks, sections, answers };
}
