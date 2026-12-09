export function startSpanishMemoryGame({gameStart, shuffle, lesson, e, gameBody, memory, getGameEpoch, audio, recordGame, button, memoryGame}) {
  const epoch = gameStart("Memory · найди пары");
  const pool = shuffle(lesson.v).slice(0, 6);
  const cards = shuffle(
    pool.flatMap((w, i) => [
      { id: i, text: w[0], lang: "es" },
      { id: i, text: w[1], lang: "ru" },
    ]),
  );
  const msg = e("p", "Найди испанское слово и его перевод.", gameBody);
  memory(gameBody, {
    cards,
    total: pool.length,
    columns: 3,
    delay: 900,
    isCurrent: () => epoch === getGameEpoch() && gameBody.isConnected,
    onReveal: (card, btn) => {
      btn.style.background = "#d8f4f4";
      if (card.lang === "es") audio(card.text);
    },
    onMatch: (done, attempts, a, b) => {
      a.style.background = b.style.background = "#c8efdc";
      msg.textContent =
        done + " / " + pool.length + " пар · " + attempts + " попыток";
    },
    onFinish: (done, total) => {
      e("h3", "✓ Все пары найдены!", gameBody);
      recordGame("memory", done, total);
    },
    decorate: (btn) => {
      btn.style.cssText =
        "min-height:76px;padding:6px;white-space:normal;overflow-wrap:anywhere;font-size:14px;border:1px solid #9acbd1;border-radius:12px";
    },
  });
  button(gameBody, "Новая игра", memoryGame);
}
