export function createSpanishPracticePosition({ day, count, rounds, taskKey, current, artifacts }) {
  const practicePositionKey = day + ":practice:cursor";
  function firstPendingPosition() {
    for (let i = 0; i < count(day); i++) {
      for (let j = 0; j < rounds(day); j++) {
        if (!current(taskKey(day, i, j))?.correct) return [i, j];
      }
    }
    return [0, 0];
  }
  function savedPracticePosition() {
    const p = artifacts.get(practicePositionKey);
    if (p && Number.isInteger(p.block) && Number.isInteger(p.round) &&
        p.block >= 0 && p.block < count(day) &&
        p.round >= 0 && p.round < rounds(day) && !current(taskKey(day,p.block,p.round))?.correct) return [p.block, p.round];
    return firstPendingPosition();
  }
  return { practicePositionKey, savedPracticePosition, firstPendingPosition };
}
