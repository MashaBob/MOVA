export function startSpanishListenGame({gameStart, shuffle, lesson, gameBody, e, recordGame, button, listenGame, audio, stopAudio}) {
  gameStart("Услышь и выбери");
  const pool = shuffle(lesson.v).slice(0, 10);
  let idx = 0;
  function round() {
    gameBody.replaceChildren();
    if (idx >= pool.length) {
      e("h3", "✓ " + idx + " / " + pool.length, gameBody);
      recordGame("listen", idx, pool.length);
      button(gameBody, "Играть снова", listenGame);
      return;
    }
    const w = pool[idx];
    e("p", "Раунд " + (idx + 1) + " / " + pool.length, gameBody);
    button(gameBody, "🔊 Прослушать", () => audio(w[0]));
    const msg = e("p", "", gameBody);
    for (const v of shuffle([
      w[1],
      ...shuffle(lesson.v.filter((x) => x[1] !== w[1]))
        .slice(0, 3)
        .map((x) => x[1]),
    ]))
      button(gameBody, v, () => {
        stopAudio?.();
        if (v === w[1]) {
          idx++;
          round();
        } else msg.textContent = "Попробуй ещё раз";
      });
  }
  round();
}
