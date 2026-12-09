// Stable legacy identities used during migration. Never renumber saved tasks.
export const LEGACY_COURSES = Object.freeze({
  ru: 'f2ed520b-e3e5-4401-b695-0e5ac4495eb8',
  es: 'cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb',
});

export function validateMigrationMap(entries) {
  if (!Array.isArray(entries) || !entries.length) throw new Error('Migration map required');
  const source = new Set();
  const target = new Set();
  for (const entry of entries) {
    const { courseId, day, legacyKey, taskIndex } = entry;
    if (!Object.values(LEGACY_COURSES).includes(courseId) ||
        !Number.isInteger(day) || day < 1 || day > 30 ||
        typeof legacyKey !== 'string' || !legacyKey.trim() ||
        !Number.isSafeInteger(taskIndex) || taskIndex < 0) {
      throw new Error('Invalid migration identity');
    }
    const oldId = JSON.stringify([courseId, day, legacyKey]);
    const newId = JSON.stringify([courseId, day, taskIndex]);
    if (source.has(oldId) || target.has(newId)) throw new Error('Duplicate migration identity');
    source.add(oldId);
    target.add(newId);
  }
  return entries;
}
