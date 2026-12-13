export const ATTACKER_RATES = {
  fastOffline: 1e10,      // 10 billion / sec
  slowHash: 1e4,          // 10,000 / sec
  onlineThrottled: 100 / 3600 // 100 / hour
};

const LEET_MAP = {
  "@": "a", "4": "a",
  "3": "e",
  "1": "i", "!": "i", "|": "i",
  "0": "o",
  "$": "s", "5": "s",
  "7": "t"
};

const KEYBOARD_ROWS = [
  "qwertyuiop",
  "asdfghjkl",
  "zxcvbnm",
  "1234567890"
];

export function createDictionarySet(words = []) {
  const set = new Set();
  for (const w of words) {
    const clean = String(w).trim().toLowerCase();
    if (clean.length >= 3) set.add(clean);
  }
  return set;
}

export function getPoolSize(pw) {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 32;
  return Math.max(pool, 26);
}

function normalizeLeet(str) {
  let out = "";
  for (const ch of str.toLowerCase()) {
    out += LEET_MAP[ch] ?? ch;
  }
  return out;
}

function matchRepeat(pw, start) {
  const ch = pw[start];
  let end = start + 1;
  while (end < pw.length && pw[end] === ch) end++;
  const len = end - start;
  if (len < 3) return null;
  const guesses = Math.max(10, len * 10);
  return {
    type: "repeat",
    value: pw.slice(start, end),
    start,
    end,
    guesses,
    reason: `Repeated character "${ch}" (${len}x)`
  };
}

function matchSequence(pw, start) {
  const slice = pw.slice(start).toLowerCase();
  let len = 1;
  while (start + len < pw.length) {
    const prev = slice.charCodeAt(len - 1);
    const curr = slice.charCodeAt(len);
    const isAlphaSeq = prev >= 97 && prev <= 122 && curr >= 97 && curr <= 122;
    const isNumSeq = prev >= 48 && prev <= 57 && curr >= 48 && curr <= 57;
    if ((isAlphaSeq || isNumSeq) && Math.abs(curr - prev) === 1) {
      len++;
    } else {
      break;
    }
  }
  if (len < 3) return null;
  return {
    type: "sequence",
    value: pw.slice(start, start + len),
    start,
    end: start + len,
    guesses: Math.pow(26, Math.min(len, 4)),
    reason: `Sequential characters "${pw.slice(start, start + len)}"`
  };
}

function matchKeyboardWalk(pw, start) {
  const lower = pw.slice(start).toLowerCase();
  let bestLen = 0;
  for (const row of KEYBOARD_ROWS) {
    const rev = [...row].reverse().join("");
    for (const seq of [row, rev]) {
      let k = 0;
      while (k < lower.length && seq.includes(lower[k])) {
        if (k > 0 && Math.abs(seq.indexOf(lower[k]) - seq.indexOf(lower[k - 1])) !== 1) {
          break;
        }
        k++;
      }
      if (k >= 4 && k > bestLen) bestLen = k;
    }
  }
  if (bestLen < 4) return null;
  return {
    type: "keyboard",
    value: pw.slice(start, start + bestLen),
    start,
    end: start + bestLen,
    guesses: Math.pow(30, Math.min(bestLen, 5)),
    reason: `Keyboard walk "${pw.slice(start, start + bestLen)}"`
  };
}

function matchDateOrYear(pw, start) {
  const rest = pw.slice(start);
  const dateMatch = rest.match(/^(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2})/);
  if (dateMatch) {
    const len = dateMatch[0].length;
    return {
      type: "date",
      value: dateMatch[0],
      start,
      end: start + len,
      guesses: 36525,
      reason: `Date pattern "${dateMatch[0]}"`
    };
  }
  const yearMatch = rest.match(/^(19\d\d|20\d\d)/);
  if (yearMatch) {
    return {
      type: "year",
      value: yearMatch[0],
      start,
      end: start + 4,
      guesses: 120,
      reason: `Year "${yearMatch[0]}"`
    };
  }
  return null;
}

function matchPhone(pw, start) {
  const rest = pw.slice(start);
  const m = rest.match(/^(\+?\d[\d\s-]{6,13}\d)/);
  if (!m) return null;
  const digits = m[0].replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  const len = m[0].length;
  return {
    type: "phone",
    value: m[0],
    start,
    end: start + len,
    guesses: Math.pow(10, Math.min(digits.length, 10)),
    reason: `Phone-like number "${m[0]}"`
  };
}

function matchWordOrLeet(pw, start, dictSet) {
  let best = null;
  const maxLen = Math.min(20, pw.length - start);
  for (let len = 3; len <= maxLen; len++) {
    const raw = pw.slice(start, start + len);
    const norm = normalizeLeet(raw);
    if (dictSet.has(norm)) {
      const usedLeet = norm !== raw.toLowerCase();
      const candidate = {
        type: usedLeet ? "leetspeak" : "word",
        value: raw,
        start,
        end: start + len,
        guesses: usedLeet ? 5000 : 1000,
        reason: usedLeet
          ? `Leetspeak word "${raw}" (maps to "${norm}")`
          : `Dictionary word "${raw}"`
      };
      if (
        !best ||
        candidate.value.length > best.value.length ||
        (candidate.value.length === best.value.length && candidate.guesses < best.guesses)
      ) {
        best = candidate;
      }
    }
  }
  return best;
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "instant";
  if (seconds < 1) return "< 1 second";
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  const mins = seconds / 60;
  if (mins < 60) return `${Math.round(mins)} minutes`;
  const hours = mins / 60;
  if (hours < 24) return `${Math.round(hours)} hours`;
  const days = hours / 24;
  if (days < 365) return `${Math.round(days)} days`;
  const years = days / 365.25;
  if (years < 1e6) return `${Math.round(years).toLocaleString()} years`;
  return `10^${Math.floor(Math.log10(years))} years`;
}

export function analyzePassword(password, dictSet = createDictionarySet()) {
  const pw = String(password ?? "");
  if (!pw.length) {
    return {
      score: 0,
      label: "Empty",
      log10Guesses: 0,
      tokens: [],
      reasons: ["Enter a password to analyze."],
      crackTimes: {
        fastOffline: "instant",
        slowHash: "instant",
        onlineThrottled: "instant"
      }
    };
  }

  const poolSize = getPoolSize(pw);
  const tokens = [];
  let i = 0;
  let randomBuffer = "";
  let randomStart = 0;

  const flushRandom = () => {
    if (!randomBuffer.length) return;
    const len = randomBuffer.length;
    tokens.push({
      type: "random",
      value: randomBuffer,
      start: randomStart,
      end: randomStart + len,
      guesses: Math.pow(poolSize, Math.min(len, 8)),
      reason: `Random characters (${len} chars from pool of ${poolSize})`
    });
    randomBuffer = "";
  };

  while (i < pw.length) {
    const candidates = [
      matchWordOrLeet(pw, i, dictSet),
      matchKeyboardWalk(pw, i),
      matchSequence(pw, i),
      matchDateOrYear(pw, i),
      matchPhone(pw, i),
      matchRepeat(pw, i)
    ].filter(Boolean);

    candidates.sort((a, b) => {
      if (b.value.length !== a.value.length) return b.value.length - a.value.length;
      return a.guesses - b.guesses;
    });

    if (candidates.length > 0) {
      flushRandom();
      const chosen = candidates[0];
      tokens.push(chosen);
      i = chosen.end;
    } else {
      if (!randomBuffer.length) randomStart = i;
      randomBuffer += pw[i];
      i++;
    }
  }
  flushRandom();

  const log10Guesses = tokens.reduce(
    (sum, t) => sum + Math.log10(Math.max(2, t.guesses)),
    0
  );

  // Rating uses the fastest attacker scenario
  // Five reachable levels based on estimated search-space size.
  // This is a heuristic, not a guarantee of real-world cracking resistance.
  let score = 0;
  if (log10Guesses < 6) score = 0;
  else if (log10Guesses < 8) score = 1;
  else if (log10Guesses < 10) score = 2;
  else if (log10Guesses < 12) score = 3;
  else score = 4;

  const labels = ["Very Weak", "Weak", "Fair", "Strong", "Very Strong"];
  const reasons = tokens
    .filter((t) => t.type !== "random")
    .map((t) => t.reason);

  if (pw.length < 12) reasons.push("Shorter than 12 characters.");
  if (!reasons.length) reasons.push("No weak patterns detected.");

  return {
    score, // 0..4 (five levels)
    label: labels[score],
    log10Guesses,
    tokens,
    reasons,
    crackTimes: {
      fastOffline: formatDuration(Math.pow(10, log10Guesses) / ATTACKER_RATES.fastOffline),
      slowHash: formatDuration(Math.pow(10, log10Guesses) / ATTACKER_RATES.slowHash),
      onlineThrottled: formatDuration(Math.pow(10, log10Guesses) / ATTACKER_RATES.onlineThrottled)
    }
  };
}