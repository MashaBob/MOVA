export function refreshSpanishGameBadges(gameButtons, artifacts, d) {
  for (const [id, { btn, label }] of gameButtons) {
    const result = artifacts.get(d + ":game:" + id);
    const complete =
      !!result && result.total > 0 && result.score >= result.total;
    btn.textContent = (complete ? "✓ " : "") + label;
    btn.style.borderColor = complete ? "#239b70" : "";
    btn.style.color = complete ? "#125c32" : "";
    btn.style.background = complete ? "#d5f5df" : "";
    btn.style.fontWeight = complete ? "700" : "";
    btn.setAttribute(
      "aria-label",
      label + (complete ? " — пройдено" : ""),
    );
  }
}
