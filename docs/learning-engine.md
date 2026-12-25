# MOVA learning engine

## Reference implementation
Russian A1 is the tested reference. Preserve its day scripts, existing local storage keys, cloud draft keys and completion records. Spanish A1 uses database-backed content and the shared core. The courses share interactive components. Course adapters still select the layout, language, content and storage format.

## Shared runtime
`mova-lesson-core.js` exports `window.MovaLessonCore`.
- `evaluateAnswer(value, expected, normalize)`: exact normalized equality; language-specific normalization belongs in the adapter.
- `createAnswerChecker`: legacy Russian validation and draft restoration.
- `createLessonState`: legacy Russian block progress and navigation.
- `roundState({count, rounds, key, read})`: completion of all rounds, independent of storage.
- `createGuidedCursor({count, rounds, onChange, onFinish})`: bounded navigation between blocks and rounds.
- `renderPracticeInput`: choice, written response and word ordering controls; delegates saving and validation to the caller.
- `bindPageNavigation`, `renderRoundHeader`: shared presentation helpers.

## Storage contracts
Russian: retain existing mova_completed_blocks and mova_exercise_drafts keys and local-storage adapters. Spanish: mova_language_lessons (course_id, day, content); mova_language_answers (user_id, course_id, day, task); mova_language_artifacts and mova_language_reviews. Keep stable task identifiers when editing content. Never reuse a task ID for a different exercise without defining a progress migration policy.
Owner content edits are protected by database RLS. mova_lesson_revisions archives prior database lesson content automatically. Russian static content is versioned in GitHub, not yet exposed through this revision interface.

## Safe development
New courses should use course_id and language, data-defined exercises, a shared renderer and explicit storage adapters. Avoid language-specific forks of validation, navigation, voice and progress logic. Do not replace existing Russian lessons with generated approximations. Migrate one exercise type at a time with regression checks for both languages. Do not conflate a successful Vercel build with authenticated browser testing.

## Release checklist
- Verify existing Russian student completion and drafts remain unchanged.
- Test Spanish choice, writing, ordering, backward navigation and reload.
- Test owner edit, revision export and restore; student cannot edit.
- Verify cross-account isolation, mobile audio, recording, NIKA quota, certificate and game progress.
- Check production alias, rollback commit and deployment readiness.
- Check course-specific content and progress on test accounts before making release or parity claims.

## Canonical course inventory and content lookup
Use public.courses as the catalogue and publication flag source. For database-backed courses, always join public.mova_language_lessons on course_id and count distinct day values; inspect content.format, exercises, vocabulary and dialogues before judging readiness. The legacy public.lessons table is not authoritative for universal courses; an empty result there does not mean a course is empty. Russian legacy static content must be checked in its existing adapters as well. Preserve all course IDs and task indexes. Do not publish solely on a row count: validate content and renderer compatibility first. Realtime synchronization must cover all course IDs, not a language-specific allowlist. Existing tables remain intact until an audited migration is complete.

## Stage 1 — shared section navigation and basic exercise controls
The existing `MovaLessonCore` is the canonical implementation, not another parallel
engine. All four active section-navigation paths (Russian day 1, Russian day 2–30,
Spanish A1 and universal courses such as Mexican Spanish) now use:
- `createSectionProgress`, `createSectionMeter`, `renderSectionButton` for section
  identities, progress state, labels, current-section state and visual feedback.
- `readSectionViews`, `saveSectionView` for the same section-progress database
  contract. Numeric legacy IDs and named universal section IDs remain unchanged.
- `renderPracticeInput` for common written and multiple-choice exercises in the
  Russian standard/early renderers as well as Spanish and universal practice.
  Legacy Russian answer validation, draft storage, prompt/option content and task
  indexes remain in their adapters. Enter/Check use a single keyboard binding.

Mexican Spanish uses the universal course path; switching its sections via pager
or Continue now updates the selected tab and viewed status. Universal review
mode reads the reviewed student's cache and does not write section progress.
No schema migration, content rewrite or student data deletion is required.

## Stage 2 — day one and listening

The guided Russian day one lesson, its additional questions, and the written
alternative to speech recognition use the same practice controls as other lessons.
Ordered answers can return the original sequence of tiles for exact grading,
including repeated letters, spaces and single words. Keep the title and feedback
paragraph positions in the extra questions stable because they form the draft ID.

Use `renderListeningQuestion` for listening choices and dictation. It shares the
Enter and Check handling, retry behaviour, accessible status and review mode.
Adapters supply the expected answers, normalization, labels and any storage hooks.
`matchesAnswer` checks only the supplied variants. Russian listening continues
to store answers under `listening-exercises-v1`.

Russian day one uses one five-page menu. Its stored keys 0 through 4 still mean
Intro, Words, Dialogues, Practice and Results. Audio settings remain a toggle.
The old secondary local array used an extra index for audio settings. Read it
using its original numbering without rewriting it. Remote rows have no source
marker, so keys 1 through 4 retain their primary meanings and 5 means Results.
No remote history is renumbered.

`MovaSpecialExercises.recording` owns the record and stop buttons, media
lifecycle and timeout. Only the Spanish course adapter uploads the blob to
`es-recording-main` and saves the existing recording artifact. Russian and
universal activities keep their existing local playback and completion rules.

Run `node --test tests/*.test.mjs`. The Chrome scenario runs on GitHub Actions
and skips locally when the browser is missing. It opens real lesson modules with
a temporary profile and in-memory records. It covers the day one menu, Russian
dictation, Spanish practice, Mexican Spanish games, retry, resume and review.
Recording checks use simulated microphone events and in-memory storage.
Production login, real devices and the live database need separate acceptance tests.

## Stage 3 — games, lesson results and resume

`MovaSpecialExercises.matching` uses the original row index as the pair ID.
Russian day one retains the three-pair guided round and the fixed order and
`game-day1-pairs` draft in additional practice. Universal matching and flashcards
can replay in place after completion. A failed completion can retry saving.
Translation, listening and letter games share `mova-vocabulary-game.mjs`.
They still record `translation`, `listen` and `letters` with the same round limits.

The shared progress snapshot counts only defined tasks. `renderLessonResult`
displays the activity count and `renderGameResults` lists optional scores
separately. Russian activities retain their day-specific denominators. Spanish
lesson results require every round of each block, while course progress counts
individual rounds. The final exam has one round per task. Universal lessons use
the original exercise index, including required games. The new `results:0`
section is outside the exercise array and does not change content or grading.

`createProgressService` caches the current position before writing the existing
resume artifact. Writes are serialized by learner and course. A course adapter
validates restored positions and review mode only uses the reviewed learner's
remote data. Russian day changes still save legacy drafts. Spanish and universal
courses also check learner, course, task and timestamp on incoming answers.

The browser test exercises replay, interrupted saves, restoration of Spanish
results, and changes delivered through simulated realtime callbacks. The
database and device checks in the release checklist remain separate.

## Stage 4 — voice, world missions and exams

Use the following shared components in lesson adapters.

- `MovaSpecialExercises.conversation` mounts the managed NIKA controller. Keep
  scenario prompts, languages, minimum turns and completion hooks in each course.
  The controller owns microphone access, the session timer and quota handling.
  Required Russian oral blocks, including the first 14 days, complete after
  three accepted exchanges. Optional conversations have no completion threshold.
  The mission adapter supplies the selected role and opening question.
  `speechControls` manages recognition separately, including abort and stale
  callback handling. A typed fallback still uses the original grading rules.
- `missionChoices` controls answer selection, locking, retries and advancement.
  A typed answer in a 3D mission submits through the same handler. Russian
  missions retain the explicit Continue step and numbered local storage keys.
  Data-defined dialogue exercises keep the original numeric answer task.
- `renderDialogueWorld` in `mova-dialogue-world.mjs` generates choices from
  dialogue turns and commits each checkpoint before changing scenes. Spanish
  uses the existing game entry and universal courses use the draft entry, both
  under `world-checkpoint`. The optional game score remains separate.
- `finalExam` aggregates the four objective sections by question count. Both
  30-day exams have 38 questions. Certificate access also requires the same
  student account, 80% or higher, and completed days 1–29. Russian requires
  the NIKA block. Spanish requires teacher approval unless the learner has
  independent access. Universal courses keep their authored tasks and results.
  No additional certificate type is registered.
- Russian day 30 reads existing local answers first. On a new device it can
  grade checked values from the original cloud draft keys. Keep the original
  heading and feedback paragraph positions when editing the question layouts.

The two-profile Chrome test passes only the simulated database records from
one process to the next. It covers Russian oral completion and objective answers,
Spanish and universal mission checkpoints, save failures, and an unfinished
Mexican Spanish draft. NIKA uses simulated microphone, network and WebRTC
events. The test does not require credentials. For real accounts, mobile
audio, quotas, live synchronization and certificate issuance, use the
acceptance checklist in `docs/developer-runbook.md`.
