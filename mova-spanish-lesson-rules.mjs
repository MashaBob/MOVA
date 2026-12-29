import { spanishTaskIdentity } from './mova-course-identity.mjs';
// Stable Spanish lesson rules and persisted task identifiers.
export const norm = (s) =>
  String(s)
    .trim()
    .toLocaleLowerCase("es")
    .replace(/[¿?¡!.,]/g, "")
    .replace(/\s+/g, " ");
export const counts = [
  17, 17, 17, 17, 25, 30, 28, 28, 26, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  68, 30, 30, 38, 34, 34, 34, 34, 56, 20, 16, 38,
];
export const count = (d) => counts[d - 1];
export const rounds = (d) => (d === 30 ? 1 : 6);
export const taskKey = spanishTaskIdentity;


// Keep lesson rendering resilient when database content has incomplete grammar_details.
export function normalizeGrammarRules(supplied, fallback) {
  const defaults = Array.isArray(fallback) ? fallback : [];
  const values = Array.isArray(supplied) ? supplied : [];
  return Array.from({ length: 5 }, (_, index) => {
    const value = values[index];
    if (typeof value === "string" && value.trim()) return value;
    const safeDefault = defaults[index];
    return typeof safeDefault === "string" ? safeDefault : "";
  });
}
