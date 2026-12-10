export function createSpanishVocabulary({ block, e, button, audio, lesson, editFields, getKeepPos, setKeepPos, review, artifacts, day: d, saveArtifact, onDialogues }) {
  const vocab = block("02 · Слова и выражения");
  let pos = Math.min(getKeepPos(), lesson.v.length - 1),
    hideEs = false,
    hideRu = false;
  const vc = e("div", "", vocab);
  button(vocab, "Скрыть / показать испанский", () => {
    hideEs = !hideEs;
    drawCard();
  });
  button(vocab, "Скрыть / показать русский", () => {
    hideRu = !hideRu;
    drawCard();
  });
  const card = e("article", "", vocab);
  card.className = "word-card";
  card.style.cssText =
    "width:100%;box-sizing:border-box;padding:24px;text-align:center;border:1px solid #9acbd1;border-radius:16px";
  const pict = {
    Agua: "💧",
    Pan: "🍞",
    Arroz: "🍚",
    Pollo: "🍗",
    Manzana: "🍎",
    Jugo: "🧃",
    Banco: "🏦",
    Parque: "🌳",
    Farmacia: "💊",
    Hospital: "🏥",
    Escuela: "🏫",
    Mercado: "🛒",
    Autobús: "🚌",
    Taxi: "🚕",
    Tren: "🚆",
    Avión: "✈️",
    Boleto: "🎫",
    Llave: "🔑",
    Habitación: "🛏️",
    "Un café": "☕",
    "Un té": "🍵",
    "El gato": "🐈",
    "La gata": "🐈",
    "La mesa": "🪑",
    "El libro": "📕",
    "La ventana": "🪟",
  };
  const colors = {
    Rojo: "#e74c3c",
    Azul: "#307bcc",
    Verde: "#369554",
    Blanco: "#fff",
    Negro: "#222",
    Amarillo: "#edce37",
  };
  function drawCard() {
    setKeepPos(pos);
    vc.textContent = "Карточка " + (pos + 1) + " / " + lesson.v.length;
    card.replaceChildren();
    const [es, ru] = lesson.v[pos];
    if (pict[es]) e("p", pict[es], card).style.fontSize = "54px";
    if (colors[es])
      e("div", "", card).style.cssText =
        "width:90px;height:70px;margin:auto;border:1px solid #9acbd1;border-radius:16px;background:" +
        colors[es];
    if (!hideEs) e("h2", es, card);
    if (!hideRu) e("p", ru, card);
    button(card, "🔊 Прослушать", () => audio(es));
    if (!review) {
      const saveWord = button(
        card,
        artifacts.has(d + ":dictionary:" + pos)
          ? "✓ В словаре"
          : "＋ В мой словарь",
        async () => {
          try {
            if (
              await saveArtifact(d, "dictionary", String(pos), { es, ru })
            )
              saveWord.textContent = "✓ В словаре";
          } catch (err) {
            saveWord.textContent = "Ошибка сохранения";
          }
        },
      );
    }
    const idx = pos;
    editFields(
      card,
      "Editar tarjeta",
      [
        ["Español", es],
        ["Русский", ru],
      ],
      (n, v) => {
        if (v.some((x) => !x.trim()))
          throw Error("Completa ambos campos");
        n.v[idx] = v;
      },
      drawCard,
    );
  }
  button(vocab, "← Назад", () => {
    pos = (pos + lesson.v.length - 1) % lesson.v.length;
    drawCard();
  });
  button(vocab, "Далее →", () => {
    pos = (pos + 1) % lesson.v.length;
    drawCard();
  });
  button(vocab, "Перейти к диалогам →", onDialogues);
  drawCard();
  return { vocab, isTranslationHidden: () => hideRu };
}
