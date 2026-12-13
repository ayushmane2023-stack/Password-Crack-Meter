const SETS = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lower: "abcdefghijkmnpqrstuvwxyz",
  numbers: "23456789",
  symbols: "!@#$%^&*()-_=+[]{}?"
};
function randomIndex(max) {
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure random generation requires HTTPS or localhost.");
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  do { crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
  return buffer[0] % max;
}
export function generatePassword(length = 20, options = {}) {
  const enabled = Object.entries(SETS).filter(([key]) => options[key] !== false).map(([, chars]) => chars);
  if (!enabled.length) throw new Error("Select at least one character type.");
  const len = Math.max(8, Math.min(64, Number(length) || 20));
  if (len < enabled.length) throw new Error("Password length is too short for selected character types.");
  const all = enabled.join("");
  const chars = enabled.map(set => set[randomIndex(set.length)]);
  while (chars.length < len) chars.push(all[randomIndex(all.length)]);
  for (let i=chars.length-1;i>0;i--) { const j=randomIndex(i+1); [chars[i],chars[j]]=[chars[j],chars[i]]; }
  return chars.join("");
}
export function buildWhatsAppShareUrl(crackTimeText, appUrl = window.location.href) {
  const text = `My estimated password crack time is ${crackTimeText}. Test yours: ${appUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
