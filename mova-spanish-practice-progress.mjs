export function formatSpanishPracticeProgress(completed, total) {
  return completed + " / " + total + " · " + Math.round((completed / total) * 100) + "%";
}
