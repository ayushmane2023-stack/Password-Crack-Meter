import { analyzePassword, createDictionarySet } from "./engine.js";
import { generatePassword, buildWhatsAppShareUrl } from "./generator.js";

const words = ["password","admin","letmein","welcome","monkey","dragon","baseball","football","qwerty","abc123","master","sunshine","shadow","ashley","michael","charlie","secret","trustno1","iloveyou","princess","rockyou","passw0rd","hello","computer"];
const dictionary = createDictionarySet(words);
const $ = id => document.getElementById(id);
const el = {
  input:$("pw-input"), eye:$("toggle-eye"), clear:$("clear-pw"), count:$("char-count"),
  theme:$("theme-toggle"), label:$("strength-label"), caption:$("score-caption"), score:$("score-number"),
  guesses:$("log-guesses"), gauge:$("gauge"), segments:[...document.querySelectorAll(".gauge-seg")],
  lock:$("lock-icon"), fast:$("time-fast"), slow:$("time-slow"), online:$("time-online"),
  tokens:$("token-strip"), patterns:$("pattern-count"), reasons:$("reasons-list"),
  generated:$("generated-pw"), generate:$("generate-btn"), copy:$("copy-btn"), status:$("copy-status"),
  length:$("length-range"), lengthValue:$("length-value"), share:$("whatsapp-share")
};
let visible = false;
let lastGenerated = "";

function renderList(node, items, emptyText) {
  node.replaceChildren();
  if (!items.length) {
    const span = document.createElement("span"); span.className = "empty-state"; span.textContent = emptyText; node.append(span); return;
  }
  for (const item of items) {
    const li = document.createElement("li"); li.textContent = item; node.append(li);
  }
}
function update() {
  const password = el.input.value;
  const result = analyzePassword(password, dictionary);
  el.count.textContent = `${password.length} ${password.length === 1 ? "character" : "characters"}`;
  el.label.textContent = result.label;
  el.caption.textContent = password ? (result.score >= 3 ? "This password has a stronger estimated resistance." : "Consider the recommendations below to improve it.") : "Enter a password to see your results.";
  el.score.textContent = password ? result.score : "—";
  el.guesses.textContent = password ? `Estimated search space: 10^${result.log10Guesses.toFixed(1)} guesses` : "Estimated search space: —";
  el.lock.textContent = result.score >= 3 && password ? "◆" : "◇";
  el.gauge.setAttribute("aria-valuenow", String(result.score));
  el.segments.forEach((segment, i) => {
    segment.classList.toggle("active", Boolean(password) && i <= result.score);
    segment.dataset.level = String(result.score);
  });
  el.fast.textContent = password ? result.crackTimes.fastOffline : "—";
  el.slow.textContent = password ? result.crackTimes.slowHash : "—";
  el.online.textContent = password ? result.crackTimes.onlineThrottled : "—";
  const weakTokens = result.tokens.filter(t => t.type !== "random");
  el.patterns.textContent = `${weakTokens.length} ${weakTokens.length === 1 ? "finding" : "findings"}`;
  el.tokens.replaceChildren();
  if (!password) {
    const span = document.createElement("span"); span.className="empty-state"; span.textContent="Your detected patterns will appear here."; el.tokens.append(span);
  } else {
    for (const token of result.tokens) {
      const chip = document.createElement("span"); chip.className="token-chip"; chip.dataset.type=token.type;
      const value = visible ? token.value : "•".repeat(token.value.length);
      chip.textContent = `${value} · ${token.type}`; el.tokens.append(chip);
    }
  }
  const advice = [...result.reasons];
  if (password.length && password.length < 16) advice.push("Aim for 16 or more characters when the service allows it.");
  if (password.length && !/[A-Z]/.test(password)) advice.push("Consider adding uppercase letters.");
  if (password.length && !/[0-9]/.test(password)) advice.push("Consider adding numbers if they do not create an obvious pattern.");
  if (password.length && !/[^a-zA-Z0-9]/.test(password)) advice.push("Consider adding symbols, or use a longer random passphrase.");
  if (password.length && result.score >= 3 && !weakTokens.length) advice.push("Use a different unique password for every account and enable multi-factor authentication.");
  renderList(el.reasons, [...new Set(advice)], "Use a long, unique password or passphrase.");
  el.share.href = buildWhatsAppShareUrl(password ? result.crackTimes.fastOffline : "not tested", window.location.href);
}
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  el.theme.textContent = theme === "dark" ? "☀" : "☾";
  el.theme.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} theme`);
  try { localStorage.setItem("pcm-theme", theme); } catch {}
}
el.input.addEventListener("input", update);
el.eye.addEventListener("click", () => {
  visible = !visible; el.input.type = visible ? "text" : "password";
  el.eye.textContent = visible ? "HIDE" : "SHOW"; el.eye.setAttribute("aria-label", visible ? "Hide password" : "Show password");
  update();
});
el.clear.addEventListener("click", () => { el.input.value=""; el.status.textContent=""; update(); el.input.focus(); });
document.querySelectorAll(".sample-chip").forEach(button => button.addEventListener("click", () => { el.input.value=button.dataset.sample || ""; update(); }));
el.length.addEventListener("input", () => { el.lengthValue.textContent=el.length.value; });
el.generate.addEventListener("click", () => {
  const options = { upper:$("opt-upper").checked, lower:$("opt-lower").checked, numbers:$("opt-number").checked, symbols:$("opt-symbol").checked };
  try {
    lastGenerated = generatePassword(Number(el.length.value), options);
    el.generated.textContent = lastGenerated; el.status.textContent="New password generated locally.";
    el.input.value = lastGenerated; update();
  } catch (error) { el.status.textContent = error.message; }
});
el.copy.addEventListener("click", async () => {
  if (!lastGenerated) { el.status.textContent="Generate a password first."; return; }
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(lastGenerated);
    else {
      const temp=document.createElement("textarea"); temp.value=lastGenerated; temp.style.position="fixed"; temp.style.opacity="0"; document.body.append(temp); temp.select();
      const copied=document.execCommand("copy"); temp.remove(); if(!copied) throw new Error("Copy unavailable");
    }
    el.status.textContent="Password copied to clipboard.";
  } catch { el.status.textContent="Clipboard unavailable. Select and copy the password manually."; }
});
el.theme.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
let initialTheme = "dark";
try { initialTheme = localStorage.getItem("pcm-theme") || "dark"; } catch {}
setTheme(initialTheme);
update();

function runTests() {
  if (new URLSearchParams(location.search).get("test") !== "1") return;
  const checks=[];
  const check=(name, pass)=>checks.push({name,pass:Boolean(pass)});
  check("Dictionary pattern detection", analyzePassword("password123",dictionary).tokens.some(t=>t.type==="word"));
  check("Leetspeak detection", analyzePassword("P@ssw0rd!",dictionary).tokens.some(t=>t.type==="leetspeak"));
  check("Sequence detection", analyzePassword("abcdef",dictionary).tokens.some(t=>t.type==="sequence"));
  check("Keyboard walk detection", analyzePassword("qwertyuiop",dictionary).tokens.some(t=>t.type==="keyboard"));
  check("Repeated character detection", analyzePassword("zzzzzz",dictionary).tokens.some(t=>t.type==="repeat"));
  check("Year detection", analyzePassword("hello2025",dictionary).tokens.some(t=>t.type==="year"));
  check("Phone pattern detection", analyzePassword("+1-555-867-5309",dictionary).tokens.some(t=>t.type==="phone"));
  check("Five gauge segments",el.segments.length===5);
  check("Password generator",generatePassword(20).length===20);
  check("Generator includes selected character classes",/^[A-Z].*[a-z].*\d.*[^A-Za-z0-9]/.test(generatePassword(20)));
  const url=buildWhatsAppShareUrl("5 years","https://example.test");
  check("Share URL contains no password input",!url.includes("password123"));
  const passed=checks.filter(c=>c.pass).length;
  $("test-banner").classList.add("visible"); $("test-summary").textContent=`${passed}/${checks.length} passed`;
  renderList($("test-results"),checks.map(c=>`${c.pass?"PASS":"FAIL"} — ${c.name}`),"No tests.");
}
runTests();
