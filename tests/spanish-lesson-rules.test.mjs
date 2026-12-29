import test from "node:test";
import assert from "node:assert/strict";
import { norm, counts, count, rounds, taskKey, normalizeGrammarRules } from "../mova-spanish-lesson-rules.mjs";

test("Spanish lesson counts and round counts remain stable", () => {
  assert.deepEqual(counts, [17,17,17,17,25,30,28,28,26,30,30,30,30,30,30,30,30,30,68,30,30,38,34,34,34,34,56,20,16,38]);
  for (let day=1; day<=30; day++) {
    assert.equal(count(day), counts[day-1]);
    assert.equal(rounds(day), day===30 ? 1 : 6);
    const keys = new Set();
    for (let i=0; i<count(day); i++) for(let j=0; j<rounds(day); j++) {
      const key=taskKey(day,i,j);
      assert.equal(key,j===0?i:1000+i*6+j);
      assert.ok(!keys.has(key));
      keys.add(key);
    }
  }
});
test("Spanish normalization preserves accents and removes punctuation", () => {
  assert.equal(norm("  ¡HÓLA,   qué tal? "), "hóla qué tal");
});

test("Spanish grammar rules fill missing or malformed fields from day defaults", () => {
  const fallback = ["Tema", "Regla", "Construcción", "Hola — Привет", "Error frecuente"];
  assert.deepEqual(normalizeGrammarRules(undefined, fallback), fallback);
  assert.deepEqual(
    normalizeGrammarRules(["Mi tema", null, "Construcción", undefined], fallback),
    ["Mi tema", "Regla", "Construcción", "Hola — Привет", "Error frecuente"]
  );
  assert.deepEqual(normalizeGrammarRules(["  ", 42, {}, null, false], fallback), fallback);
  assert.deepEqual(normalizeGrammarRules([], []), ["", "", "", "", ""]);
});
