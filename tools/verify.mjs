import assert from "node:assert/strict";
import { analyzePassword, createDictionarySet } from "../js/engine.js";
import { generatePassword, buildWhatsAppShareUrl } from "../js/generator.js";
const dict=createDictionarySet(["password","admin","letmein","dragon","secret","welcome"]);
let checks=0;
const check=fn=>{fn();checks++;};
check(()=>assert.ok(analyzePassword("password123",dict).tokens.some(t=>t.type==="word")));
check(()=>assert.ok(analyzePassword("P@ssw0rd!",dict).tokens.some(t=>t.type==="leetspeak")));
check(()=>assert.ok(analyzePassword("abcdef",dict).tokens.some(t=>t.type==="sequence")));
check(()=>assert.ok(analyzePassword("qwerty2024",dict).tokens.some(t=>t.type==="keyboard")));
check(()=>assert.ok(analyzePassword("zzzzzz",dict).tokens.some(t=>t.type==="repeat")));
check(()=>assert.ok(analyzePassword("hello2025",dict).tokens.some(t=>t.type==="year")));
check(()=>assert.ok(analyzePassword("+1-555-867-5309",dict).tokens.some(t=>t.type==="phone")));
check(()=>assert.equal(analyzePassword("",dict).label,"Empty"));
check(()=>assert.ok(analyzePassword("A".repeat(30),dict).score>=0));
for(let i=0;i<100;i++) check(()=>{
  const pw=generatePassword(20);
  assert.equal(pw.length,20);
  assert.match(pw,/[A-Z]/); assert.match(pw,/[a-z]/); assert.match(pw,/[0-9]/); assert.match(pw,/[^A-Za-z0-9]/);
});
check(()=>assert.equal(generatePassword(12,{upper:false,lower:true,numbers:false,symbols:false}).length,12));
check(()=>assert.throws(()=>generatePassword(16,{upper:false,lower:false,numbers:false,symbols:false})));
check(()=>{
  const url=buildWhatsAppShareUrl("100 years","https://example.test");
  assert.ok(url.startsWith("https://wa.me/")); assert.ok(url.includes("100%20years")); assert.ok(!url.includes("UniqueSecret"));
});
console.log(`Verification passed: ${checks} checks.`);
