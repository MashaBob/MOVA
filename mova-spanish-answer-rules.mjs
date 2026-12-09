import { norm } from "./mova-spanish-lesson-rules.mjs";
export function spanishAnswerNormalizer(personal) {
  return personal
              ? (value) => {
                  const raw = String(value).trim();
                  if (raw === "__MOVA_PERSONAL__") return "";
                  const prefix = personal[0].toLowerCase();
                  const cleaned = norm(raw);
                  const tail = cleaned.startsWith(prefix + " ")
                    ? cleaned.slice(prefix.length).trim()
                    : cleaned;
                  return /^[\p{L}][\p{L}\p{M}\s'’-]*$/u.test(tail) &&
                    cleaned !== prefix &&
                    !/^(soy|me llamo|soy de|vivo en)$/i.test(tail)
                    ? ""
                    : raw
                      ? "invalid"
                      : "empty";
                }
              : norm;
}
