import { startWordSearch } from "./mova-word-search.mjs";

export function startSpanishWordSearch(options) {
  return startWordSearch({...options, language: "es"});
}
