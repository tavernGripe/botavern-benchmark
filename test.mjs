import {round} from "./engine.ts";
import {solve} from "./solver.mjs";
import assert from "node:assert/strict";
for(const seed of [4294967295,...Array.from({length:1000},(_,i)=>i)]) {
  const {challenge,grade}=round(seed);
  assert.deepEqual(round(seed).challenge,challenge);
  const answers=solve(JSON.parse(JSON.stringify(challenge)));
  assert.equal(grade(answers).score,100);
  assert.equal(grade({}).score,0);
  assert.equal(grade({q1:"  "+answers.q1.toUpperCase()}).correct,1);
}
console.log("1001 seeds passed");
