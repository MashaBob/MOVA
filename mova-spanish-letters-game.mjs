export function startSpanishLettersGame({gameStart, shuffle, lesson, gameBody, e, recordGame, button, lettersGame, norm, audio, initial=null, onState=()=>{}}) {
  gameStart("Собери слово");
  const available=lesson.v.filter(w=>Array.from(w[0]).length<=35);
  const pool = Array.isArray(initial?.pool)&&initial.pool.length<=10&&initial.pool.every(w=>available.some(a=>JSON.stringify(a)===JSON.stringify(w)))?initial.pool:shuffle(
    lesson.v.filter((w) => Array.from(w[0]).length <= 35),
  ).slice(0, 10);
  let idx = Math.max(0,Math.min(pool.length,Number(initial?.idx)||0)), restored=initial;
  const save=(chars=[],value='')=>onState({pool,idx,chars,value});
  function round() {
    gameBody.replaceChildren();
    if (idx >= pool.length) {
      e("h3", "✓ Все слова собраны!", gameBody);
      save();recordGame("letters", idx, pool.length);
      button(gameBody, "Играть снова", lettersGame);
      return;
    }
    const w = pool[idx];
    e("p", "Раунд " + (idx + 1) + " / " + pool.length, gameBody);
    e("h2", w[1], gameBody);
    const output = e("p", "", gameBody);
    const tileBox = e("div", "", gameBody);
    const chars = Array.isArray(restored?.chars)&&[...restored.chars].sort().join('')===Array.from(w[0]).sort().join('')?restored.chars:shuffle(Array.from(w[0]));
    let value = typeof restored?.value==='string'?restored.value:'';restored=null;
    function reset() {
      value = "";
      output.textContent = "";save(chars,value);
      tileBox
        .querySelectorAll("button")
        .forEach((b) => (b.disabled = false));
    }
    chars.forEach((ch) =>
      button(tileBox, ch === " " ? "Пробел ␣" : ch, () => {
        value += ch;
        output.textContent = value;
        eventTile(ch);save(chars,value);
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
    output.textContent=value;Array.from(value).forEach(eventTile);save(chars,value);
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
