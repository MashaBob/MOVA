export function startSpanishTranslationGame({gameStart, shuffle, lesson, gameBody, e, recordGame, button, matchGame}) {
  gameStart("Найди перевод");
  let i = 0;
  const pool = shuffle(lesson.v).slice(0, 12);
  function round() {
    gameBody.replaceChildren();
    if (i >= pool.length) {
      e("h3", "✓ " + i + " / " + pool.length, gameBody);
      recordGame("translation", i, pool.length);
      button(gameBody, "Играть снова", matchGame);
      return;
    }
    const w = pool[i];
    e("p", "Раунд " + (i + 1) + " / " + pool.length, gameBody);
    e("h2", w[1], gameBody);
    const msg = e("p", "", gameBody);
    for (const v of shuffle([
      w[0],
      ...shuffle(lesson.v.filter((x) => x[0] !== w[0]))
        .slice(0, 3)
        .map((x) => x[0]),
    ]))
      button(gameBody, v, () => {
        if (v === w[0]) {
          i++;
          round();
        } else msg.textContent = "Попробуй ещё раз";
      });
  }
  round();
}
