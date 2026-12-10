import { taskKey } from './mova-spanish-lesson-rules.mjs';
export function createSpanishPracticeContent({ day: d, block: bi, round: ri, lesson, examPool, examGrammar }) {
  const i = bi,
    j = ri,
    k = taskKey(d, i, j),
    pool = d === 30 ? examPool : lesson.v;
  const w =
    d === 30
      ? pool[(i * 13 + 7) % pool.length]
      : pool[(i + j) % pool.length];
  const grammar =
    d === 30 && i >= 12 && i < 22 ? examGrammar[i - 12] : null;
  const thematic =
    d !== 30 && i === 9 ? lesson.grammar_practice?.[j] : null;
  const oldMode =
    i < 17 ? (i < 6 ? 0 : i < 12 ? 1 : i < 15 ? 2 : 3) : i % 5;
  const types = [0, 5, 1, 2, 3, 2, 0, 1, 5, 7, 0, 8, 9, 3, 1, 7, 9];
  const mode =
    d === 30
      ? i < 12
        ? 0
        : i < 22
          ? 4
          : i < 30
            ? 2
            : 1
      : j === 0
        ? oldMode
        : types[i % types.length];
  const lines = (lesson.dialogs || [lesson.dialog]).flatMap((x) =>
    x.map((t) => (Array.isArray(t) ? t[0] : t)),
  );
  const tokenize = (t) =>
    String(t || "")
      .replace(/[¿?¡!.,]/g, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  const contextualPairs = pool.filter(
    (t) => tokenize(t[0]).length >= 3 && String(t[1] || "").trim(),
  );
  const clozePair =
    contextualPairs[(i * 6 + j) % contextualPairs.length] || w;
  const phrase =
    mode === 7
      ? clozePair[0]
      : lines[(i * 6 + j) % lines.length] || w[0];
  const words = tokenize(phrase);
  const missing = words[(i + j) % words.length];
  const blank = words
    .map((v, z) => (z === (i + j) % words.length ? "___" : v))
    .join(" ");
  const dialogue = (lesson.dialogs || [lesson.dialog])[
    (i + j) % (lesson.dialogs || [lesson.dialog]).length
  ];
  const lineIndex =
    (Math.floor(j / 2) * 2) % Math.max(2, dialogue.length - 1);
  const plain = (t) => (Array.isArray(t) ? t[0] : t);
  const question = plain(dialogue[lineIndex]);
  const reply = plain(dialogue[lineIndex + 1]) || phrase;
  let expected = thematic
    ? thematic.expected
    : grammar
      ? grammar[1]
      : mode === 0 || mode === 5
        ? w[1]
        : mode === 7
          ? words.length >= 3
            ? missing
            : w[0]
          : mode === 8
            ? words.join(" ")
            : mode === 9
              ? reply
              : w[0];
  const override = lesson.exercise_edits?.[k];
  if (override?.expected) expected = override.expected;
  const personal =
    d === 1 && i === 15 && !override
      ? [
          ["Soy", "Напиши своё имя. Soy ___"],
          ["Me llamo", "Представься: Me llamo ___"],
          ["Soy de", "Напиши, откуда ты: Soy de ___"],
          ["Vivo en", "Напиши, где ты живёшь: Vivo en ___"],
          ["Soy", "Напиши своё имя или профессию: Soy ___"],
          ["Me llamo", "Напиши своё имя: Me llamo ___"],
        ][j] || null
      : null;
  if (personal) expected = "__MOVA_PERSONAL__";
  const promptText =
    personal?.[1] ||
    override?.prompt ||
    (thematic
      ? thematic.prompt
      : grammar
        ? grammar[0]
        : mode === 0
          ? "Выбери перевод: " + w[0]
          : mode === 1
            ? "Напиши по-испански: " + w[1]
            : mode === 2
              ? "Прослушай и напиши"
              : mode === 3
                ? "Найди испанское соответствие: " + w[1]
                : mode === 4
                  ? "Собери слово или фразу: " +
                    w[0]
                      .split(" ")
                      .map((t) => t.split("").reverse().join(""))
                      .join(" / ") +
                    " · " +
                    w[1]
                  : mode === 5
                    ? "Прослушай и выбери перевод"
                    : mode === 7
                      ? words.length >= 3
                        ? "Вставь пропущенное слово: " +
                          blank +
                          " · " +
                          clozePair[1]
                        : "Переведи на испанский: " + w[1]
                      : mode === 8
                        ? (words.length <= 1 ? "Собери слово из букв" : "Собери предложение из слов")
                        : mode === 9
                          ? "Продолжи диалог: " + question
                          : "Запиши по-испански: " + w[1]);
  return { i, j, k, pool, w, grammar, thematic, mode, clozePair, phrase, words, missing, blank, dialogue, lineIndex, plain, question, reply, expected, override, personal, promptText, tokenize, lines, contextualPairs, oldMode, types };
}
