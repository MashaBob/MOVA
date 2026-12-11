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
