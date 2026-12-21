export function normalizeWordSearchText(text, language = "es") {
  const upper = text.toUpperCase();
  if (language === "ru") return upper.normalize("NFC").replace(/[^А-ЯЁ]/g, "");
  return upper.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z]/g, "");
}

export function startWordSearch({language = "es", gameStart, shuffle, lesson, e, gameBody, gameGrid, button, recordGame, soupGame, initial=null, onState=()=>{}}) {
  gameStart("Sopa de letras · суп из букв");
  const clean = (text) => normalizeWordSearchText(text, language);
  const candidates = shuffle([
    ...new Set(
      lesson.v
        .flatMap((w) => w[0].split(/\s+/).map(clean))
        .filter((w) => w.length >= 3 && w.length <= 9),
    ),
  ]).slice(0, 6);
  const N = 10,
    board = Array(N * N).fill(""),
    placed = [];
  const allowed=new Set(lesson.v.flatMap(w=>w[0].split(/\s+/).map(clean)));
  const restored=Array.isArray(initial?.board)&&initial.board.length===N*N&&initial.board.every(v=>typeof v==='string'&&v.length===1)&&Array.isArray(initial.placed)&&initial.placed.length>0&&initial.placed.every(p=>allowed.has(p.word)&&Array.isArray(p.cells)&&p.cells.length===p.word.length&&p.cells.every((v,k)=>Number.isInteger(v)&&v>=0&&v<N*N&&initial.board[v]===p.word[k]));
  if(restored){board.splice(0,board.length,...initial.board);placed.push(...initial.placed);}
  for (const word of restored?[]:candidates) {
    for (let tries = 0; tries < 150; tries++) {
      const dir = shuffle([
          [0, 1],
          [1, 0],
          [1, 1],
          [0, -1],
          [-1, 0],
        ])[0],
        r = Math.floor(Math.random() * N),
        col = Math.floor(Math.random() * N),
        cells = [];
      for (let k = 0; k < word.length; k++) {
        const y = r + dir[0] * k,
          x = col + dir[1] * k;
        if (y < 0 || y >= N || x < 0 || x >= N) break;
        cells.push(y * N + x);
      }
      if (
        cells.length !== word.length ||
        cells.some((v, k) => board[v] && board[v] !== word[k])
      )
        continue;
      cells.forEach((v, k) => (board[v] = word[k]));
      placed.push({ word, cells });
      break;
    }
  }
  if (!placed.length) {
    e("p", "Для этой темы нет подходящих слов.", gameBody);
    return;
  }
  const alphabet = language === "ru" ? "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  board.forEach((v, i) => {
    if (!v)
      board[i] = alphabet[Math.floor(Math.random() * alphabet.length)];
  });
  e(
    "p",
    "Нажми первую и последнюю буквы слова. В сетке акценты не используются.",
    gameBody,
  );
  const list = e("div", "", gameBody);
  const labels = placed.map((p) => e("span", p.word + "  ", list));
  const msg = e("p", "", gameBody),
    grid = gameGrid(gameBody, N);
  grid.style.gap = "2px";
  let start = restored&&Number.isInteger(initial.start)&&initial.start>=0&&initial.start<N*N?initial.start:null;
  const found = new Set(restored&&Array.isArray(initial.found)?initial.found.filter(w=>placed.some(p=>p.word===w)):[]),
    cellsFound = new Set(placed.filter(p=>found.has(p.word)).flatMap(p=>p.cells));
  const save=()=>onState({board:[...board],placed,found:[...found],start});
  placed.forEach((p,i)=>{if(found.has(p.word))labels[i].style.textDecoration='line-through'});
  msg.textContent='✓ '+found.size+' / '+placed.length;
  const buttons = board.map((letter, i) => {
    const btn = button(grid, letter, () => {
      if (start === null) {
        start = i;
        btn.style.background = "#b8e9ee";
        msg.textContent = "Выбери последнюю букву";save();
        return;
      }
      const p = placed.find(
        (x) =>
          !found.has(x.word) &&
          ((x.cells[0] === start && x.cells.at(-1) === i) ||
            (x.cells.at(-1) === start && x.cells[0] === i)),
      );
      if (p) {
        found.add(p.word);
        p.cells.forEach((x) => cellsFound.add(x));
        labels[placed.indexOf(p)].style.textDecoration = "line-through";
        msg.textContent = "✓ " + found.size + " / " + placed.length;
        if (found.size === placed.length) {
          msg.textContent += " · Все слова найдены!";
          recordGame("soup", found.size, placed.length);
        }
      } else msg.textContent = "Попробуй ещё раз";
      start = null;save();
      buttons.forEach(
        (b, k) =>
          (b.style.background = cellsFound.has(k)
            ? "#bcebd4"
            : "transparent"),
      );
    });
    btn.style.cssText =
      "padding:0!important;min-width:0!important;width:100%;min-height:28px!important;aspect-ratio:1;border:1px solid #9acbd1;border-radius:5px!important;font-size:12px;background:transparent";
    return btn;
  });
  buttons.forEach((b,k)=>b.style.background=k===start?"#b8e9ee":cellsFound.has(k)?"#bcebd4":"transparent");save();
  button(gameBody, "Новая сетка", ()=>soupGame(true));
}
