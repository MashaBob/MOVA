export function createSpanishAnswerExplanation({ expected, personal, override, thematic, grammar, lesson, mode, words, phrase, clozePair, pool, norm, question, reply, w }) {
  const answerText = Array.isArray(expected)
    ? expected.join(" / ")
    : String(expected);
  const explain = () => {
    if (personal)
      return "В испанском можно представляться с помощью Soy (я —), Me llamo (меня зовут), Soy de (я из) и Vivo en (я живу в). Здесь важны твои собственные данные, а не имя из диалога.";
    if (override?.explanation) return override.explanation;
    if (thematic || grammar) {
      const p = thematic?.prompt || grammar?.[0] || "";
      const filled = p.replace(/^(?:Выбери подходящее слово|Вставь пропущенное слово|Completa la frase)\s*:\s*/i, "").replace(/_{2,}/, answerText);
      const rules = {
        madrugar: "Madrugar — рано вставать. Hay que + infinitivo выражает необходимость. Mañana tengo que madrugar porque trabajo a las siete.",
        soy: "Soy — форма ser для yo. Она обозначает происхождение, профессию или личность.",
        eres: "Eres — форма ser для tú.",
        está: "Está — форма estar для él/ella/usted. Она обозначает местоположение или состояние.",
        hay: "Hay обозначает наличие предмета или человека.",
        llamo: "Me llamo — форма llamarse для yo.",
        llamas: "Te llamas — форма llamarse для tú.",
        días: "Buenos согласуется с существительным días в мужском роде и множественном числе. Buenos días — устойчивое приветствие.",
        noches:
          "Buenas noches — устойчивое приветствие; buenas согласуется с noches.",
        gustan:
          "Gustan употребляется с подлежащим во множественном числе.",
        estudiamos: "Estudiamos — форма estudiar для nosotros.",
        libros:
          "После dos существительное ставится во множественном числе.",
        blanca:
          "Blanca согласуется с существительным camisa в женском роде и единственном числе.",
        a: "Для указания времени на часах используется a.",
        en: "Для обозначения транспорта в выражении ir en autobús используется en.",
      };
      return (
        "Полная фраза: " +
        filled +
        "\n" +
        (thematic?.explanation ||
          rules[answerText.toLowerCase()] ||
          (pool.find((x) => norm(x[0]) === norm(answerText))?.[1] ? "Значение ответа: " + pool.find((x) => norm(x[0]) === norm(answerText))[1] : "Правильный вариант для этой фразы: " + answerText))
      );
    }
    if (mode === 7 && words.length >= 3)
      return (
        "Полное предложение: " +
        phrase +
        " — " +
        clozePair[1] +
        ". Пропущенное слово «" +
        answerText +
        "» занимает это место в испанской фразе и восстанавливает её смысл."
      );
    if (mode === 8)
      return (
        "Порядок слов: " +
        words.join(" ") +
        ". " +
        (pool.find((x) => norm(x[0]) === norm(phrase))?.[1] ||
          "Собери слова в том порядке, в котором они звучат в исходном диалоге.")
      );
    if (mode === 9)
      return (
        "Вопрос: " +
        question +
        "\nОтвет: " +
        reply +
        "\nЭта реплика продолжает исходный диалог. " +
        (pool.find((x) => norm(x[0]) === norm(reply))?.[1] || "")
      );
    return (
      "Испанский: " +
      w[0] +
      "\nРусский: " +
      w[1] +
      ". " +
      (mode === 2 || mode === 5
        ? "Сопоставь услышанную испанскую фразу с её написанием и значением."
        : "Это соответствие испанской фразы и её русского значения в словаре урока.")
    );
  };
  return { answerText, explain };
}
