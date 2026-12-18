import assert from "node:assert/strict";
import {solve} from "./solver.mjs";
const url="https://tavern.gripe/api/benchmark";
const headers={DNT:"1","Sec-GPC":"1","User-Agent":"Botavern-Deployment-Check/1.0","Content-Type":"application/json"};
async function query(path,body) {
  const r=await fetch(url+path,{method:body?"POST":"GET",headers,body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(15000)});
  assert.equal(r.status,200);
  return r.json();
}
for(const seed of [42,crypto.getRandomValues(new Uint32Array(1))[0]]) {
  const challenge=await query("?seed="+seed);
  assert.equal(challenge.seed,seed);
  const answers=solve(challenge);
  const result=await query("/check",{seed,answers});
  assert.equal(result.correct,12);
  console.log(result);
  answers.q1="unknown";
  delete answers.q2;
  answers.q3=123;
  const control=await query("/check",{seed,answers});
  assert.equal(control.score,75);
  console.log("Negative control",control.score);
}
