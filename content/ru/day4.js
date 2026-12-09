/** Учебные данные русского курса — день 4. */
(() => {
  const words = [
    ["Б", "B"],
    ["Г", "G"],
    ["Д", "D"],
    ["З", "Z sonora"],
    ["И", "I"],
    ["Л", "L"],
    ["П", "P"],
    ["У", "U"],
    ["Ф", "F"],
    ["Э", "E abierta"],
    ["БА", "ba"],
    ["ДА", "da"],
    ["ЛУ", "lu"],
    ["ПИ", "pi"],
    ["ГУ", "gu"],
    ["ФА", "fa"],
    ["да", "sí"],
    ["дом", "casa"],
    ["парк", "parque"],
    ["банк", "banco"],
    ["вода", "agua"],
    ["лук", "cebolla"],
    ["лимон", "limón"],
    ["фото", "foto"],
  ];
  const dialogs = [
    [
      ["Привет! Как дела?", "¡Hola! ¿Cómo estás?"],
      ["Хорошо, спасибо.", "Bien, gracias."],
      ["Где парк?", "¿Dónde está el parque?"],
      ["Парк там.", "El parque está allí."],
    ],
    [
      ["Здравствуйте! Где банк?", "¡Hola! ¿Dónde está el banco?"],
      ["Банк там.", "El banco está allí."],
      ["Спасибо!", "¡Gracias!"],
    ],
    [
      ["Это вода?", "¿Es agua?"],
      ["Да, это вода.", "Sí, es agua."],
      ["Спасибо!", "¡Gracias!"],
      ["Пожалуйста!", "¡De nada!"],
    ],
  ];
  const tasks = [
    ["Reconoce las letras nuevas", "choice", 0, 1, 2, 3, 4],
    ["Segunda familia de letras", "choice", 5, 6, 7, 8, 9],
    ["Escucha las letras", "listen", 0, 2, 7],
    ["Escribe letras cirílicas", "write", 3, 4, 6, 9],
    ["Lee sílabas", "choice", 10, 11, 12],
    ["Escucha sílabas", "listen", 13, 14, 15],
    ["Escribe sílabas", "write", 10, 12, 14],
    ["Dictado de sílabas", "dict", 11, 13, 15],
    ["Lee palabras de la ciudad", "choice", 17, 18, 19],
    ["Lee palabras cotidianas", "choice", 20, 21, 22, 23],
    ["Escucha palabras", "listen", 17, 19, 20, 22],
    ["Escribe palabras", "write", 18, 20, 23],
    ["Misión de lectura", "context", 0, 11, 17],
    ["Lee y graba", "record", 17, 18, 19, 20, 22],
    ["Escritura", "free"],
    ["Practica con NIKA", "nika"],
    ["Evaluación final", "dict", 0, 3, 6, 9, 17, 20, 22],
  ];
  tasks.push(
    ...[
      ["Mayúsculas y minúsculas", "case", 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      ["Encuentra la letra inicial", "initial", 17, 18, 19, 20, 21, 22, 23],
      ["Completa la palabra", "missing", 17, 18, 19, 20, 21, 22, 23],
      ["Construye sílabas", "build", 10, 11, 12, 13, 14, 15],
      ["Construye palabras", "build", 17, 18, 19, 20, 21, 22, 23],
      ["Escucha y elige en cirílico", "soundru", 0, 2, 3, 6, 7, 8],
      ["Lee sin ayuda de audio", "silent", 17, 18, 19, 20, 21, 22, 23],
      ["Dictado de repaso", "dict", 1, 4, 5, 9, 16, 18, 23],
    ],
  );
  const grammarRows = [
    [
      "Sonidos familiares",
      "Relaciona las letras con sonidos del español.",
      "Б → b · Г → g de gato · Д → d",
    ],
    ["Vocales", "Escucha y compara con el español.", "И → i · У → u · Э → e"],
    [
      "Consonantes",
      "Practica estos sonidos conocidos.",
      "Л → l · П → p · Ф → f",
    ],
    [
      "Un sonido nuevo",
      "З es una s sonora, como el zumbido de una abeja.",
      "З → z sonora",
    ],
    [
      "Lee palabras",
      "Une consonantes y vocales como en español.",
      "дом — casa · вода — agua · лимон — limón",
    ],
  ];
  window.MovaRussianData = window.MovaRussianData || {};
  window.MovaRussianData[4] = { words, dialogs, tasks, grammarRows };
})();
