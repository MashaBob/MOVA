import test from "node:test";
import assert from "node:assert/strict";
import { createSpanishArtifactSaver } from "../mova-spanish-progress.mjs";
test("preview preserves existing artifact keys without writing to database", async () => {
 const artifacts = new Map();
 const save = createSpanishArtifactSaver({valid:()=>true,review:false,preview:true,artifacts});
 assert.equal(await save(2,"voice",3,{text:"hola"}),true);
 assert.deepEqual(artifacts.get("2:voice:3"),{text:"hola"});
});
test("review and expired sessions cannot save", async () => {
 for(const [valid,review] of [[()=>false,false],[()=>true,true]]) {
  const artifacts = new Map();
  const save = createSpanishArtifactSaver({valid,review,preview:true,artifacts});
  assert.equal(await save(2,"voice",3,{}),false);
  assert.equal(artifacts.size,0);
 }
});
