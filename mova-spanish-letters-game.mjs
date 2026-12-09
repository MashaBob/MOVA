export function startSpanishLettersGame({gameStart, shuffle, lesson, gameBody, e, recordGame, button, lettersGame, norm, audio}) {
  gameStart("Собери слово");
  const pool = shuffle(
    lesson.v.filter((w) => Array.from(w[0]).length <= 35),
  ).slice(0, 10);
  let idx = 0;
  function round() {
    gameBody.replaceChildren();
    if (idx >= pool.length) {
      e("h3", "✓ Все слова собраны!", gameBody);
      recordGame("letters", idx, pool.length);
      button(gameBody, "Играть снова", lettersGame);
      return;
    }
    const w = pool[idx];
    e("p", "Раунд " + (idx + 1) + " / " + pool.length, gameBody);
    e("h2", w[1], gameBody);
    const output = e("p", "", gameBody);
    const tileBox = e("div", "", gameBody);
    const chars = shuffle(Array.from(w[0]));
    let value = "";
    function reset() {
      value = "";
      output.textContent = "";
      tileBox
        .querySelectorAll("button")
        .forEach((b) => (b.disabled = false));
    }
    chars.forEach((ch) =>
      button(tileBox, ch === " " ? "Пробел ␣" : ch, () => {
        value += ch;
        output.textContent = value;
        eventTile(ch);
      }),
    );
    function eventTile(ch) {
      const tile = [...tileBox.querySelectorAll("button")].find(
        (b) =>
          !b.disabled &&
          b.textContent === (ch === " " ? "Пробел ␣" : ch),
      );
      if (tile) tile.disabled = true;
    }
    const msg = e("p", "", gameBody);
    button(gameBody, "Сбросить", reset);
    button(gameBody, "Проверить", () => {
      if (norm(value) === norm(w[0])) {
        audio(w[0]);
        idx++;
        round();
      } else msg.textContent = "Попробуй ещё раз";
    });
  }
  round();
}
