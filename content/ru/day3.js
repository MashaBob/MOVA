/** Учебные данные русского курса — день 3. */
(() => {
  const words = [
    ["А", "A"],
    ["К", "K"],
    ["М", "M"],
    ["О", "O"],
    ["Т", "T"],
    ["В", "V"],
    ["Н", "N"],
    ["Р", "R"],
    ["С", "S"],
    ["Е", "YE / E"],
    ["МА", "ma"],
    ["ТА", "ta"],
    ["КО", "ko"],
    ["НО", "no"],
    ["РА", "ra"],
    ["СО", "so"],
    ["мама", "mamá"],
    ["кот", "gato"],
    ["там", "allí"],
    ["метро", "metro"],
  ];
  const dialogs = [
    [
      ["Привет!", "¡Hola!"],
      ["Привет! Как дела?", "¡Hola! ¿Cómo estás?"],
      ["Хорошо, спасибо.", "Bien, gracias."],
    ],
    [
      ["Где метро?", "¿Dónde está el metro?"],
      ["Метро там.", "El metro está allí."],
      ["Спасибо!", "¡Gracias!"],
    ],
    [
      ["Это кот?", "¿Es un gato?"],
      ["Да, это кот.", "Sí, es un gato."],
      ["Очень приятно!", "¡Mucho gusto!"],
    ],
  ];
  const tasks = [
    ["Letras familiares", "choice", 0, 1, 2, 3, 4],
    ["Letras engañosas", "choice", 5, 6, 7, 8],
    ["Escucha las letras", "listen", 0, 2, 4],
    ["Reconoce Е", "choice", 9],
    ["Escribe letras cirílicas", "write", 5, 6, 7, 8],
    ["Lee sílabas", "choice", 10, 11, 12],
    ["Escucha sílabas", "listen", 13, 14, 15],
    ["Escribe sílabas", "write", 10, 12, 14],
    ["Dictado de sílabas", "dict", 11, 13, 15],
    ["Primeras palabras", "choice", 16, 17, 18, 19],
    ["Escucha palabras", "listen", 16, 17, 19],
    ["Escribe palabras", "write", 16, 17, 18],
    ["Misión de lectura", "context", 0, 10, 17],
    ["Lee y graba", "record", 16, 17, 18, 19],
    ["Escritura", "free"],
    ["Practica con NIKA", "nika"],
    ["Evaluación final", "dict", 5, 6, 7, 8, 16, 19],
  ];
  tasks.push(
    ...[
      ["Mayúsculas y minúsculas", "case", 0, 1, 2, 5, 6, 7, 8],
      ["Encuentra la letra inicial", "initial", 16, 17, 18, 19],
      ["Completa la palabra", "missing", 16, 17, 18, 19],
      ["Construye sílabas", "build", 10, 11, 12, 13, 14, 15],
      ["Construye palabras", "build", 16, 17, 18, 19],
      ["Escucha y elige en cirílico", "soundru", 5, 6, 7, 8, 9],
      ["Lee sin ayuda de audio", "silent", 16, 17, 18, 19],
      ["Dictado de repaso", "dict", 0, 2, 4, 10, 12, 17],
    ],
  );
  const grammarRows = [
    [
      "Letras familiares",
      "Estas letras tienen formas y sonidos parecidos al español.",
      "А · К · М · О · Т",
    ],
    [
      "Letras engañosas",
      "Parecen latinas, pero tienen otros sonidos.",
      "В → v · Н → n · Р → r · С → s",
    ],
    [
      "La letra Е",
      "Al inicio puede sonar ye. Después de consonante suele indicar suavización.",
      "Е → ye / e",
    ],
    [
      "La О sin acento",
      "Puede sonar cercana a a. Escucha y repite.",
      "О → o / a",
    ],
  ];
  window.MovaRussianData = window.MovaRussianData || {};
  window.MovaRussianData[3] = { words, dialogs, tasks, grammarRows };
})();
