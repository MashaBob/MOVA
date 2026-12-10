export function renderSpanishPracticeInput({ personal, mode, grammar, thematic, override, expected, lines, question, pool, w, stage, tokenize, words, review, previous, save, button, e, shuffle }) {
  const kind = personal
    ? "write"
    : mode === 8 && !grammar && !thematic
      ? "order"
      : thematic ||
          mode === 0 ||
          mode === 3 ||
          mode === 5 ||
          mode === 9 ||
          grammar
        ? "choice"
        : "write";
  const options =
    kind === "choice"
      ? override?.options?.length
        ? override.options
        : thematic
          ? thematic.options
          : grammar
            ? grammar[2]
            : mode === 9
              ? [
                  expected,
                  ...lines
                    .filter((x) => x !== expected && x !== question)
                    .slice(0, 3),
                ]
              : [
                  expected,
                  ...pool
                    .filter((x) => x !== w)
                    .slice(0, 3)
                    .map((x) =>
                      mode === 0 || mode === 5 ? x[1] : x[0],
                    ),
                ]
      : [];
  window.MovaLessonCore.renderPracticeInput({
    parent: stage,
    kind,
    options,
    words: kind === "order" ? (tokenize(expected).length === 1 ? Array.from(tokenize(expected)[0]) : tokenize(expected)) : words,
    previous: review ? previous : null,
    readOnly: review,
    onAnswer: save,
    labels: {
      placeholder: "Ответ",
      check: "Проверить",
      reset: "Сбросить",
      space: "Пробел ␣",
      letterMode: kind === "order" && tokenize(expected).length === 1,
    },
    button,
    element: e,
    shuffle,
  });
}
