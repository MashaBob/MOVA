export function createSpanishGameGrid(e, p, n) {
  const grid = e("div", "", p);
  grid.style.cssText =
    "display:grid;grid-template-columns:repeat(" +
    n +
    ",minmax(0,1fr));gap:6px;margin:12px 0";
  return grid;
}
