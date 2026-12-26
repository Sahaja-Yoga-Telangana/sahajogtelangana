const CONSONANTS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n",
  च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n",
  ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m",
  य: "y", र: "r", ल: "l", व: "v",
  श: "sh", ष: "sh", स: "s", ह: "h", ळ: "l",
  ऱ: "r", ऩ: "n", ऴ: "l",
  "\u0958": "q", "\u0959": "kh", "\u095A": "g", "\u095B": "z",
  "\u095C": "r", "\u095D": "rh", "\u095E": "f", "\u095F": "y",
};

const NUKTA_FORMS: Record<string, string> = {
  क: "q", ख: "kh", ग: "g", ज: "z", ड: "r", ढ: "rh", फ: "f", य: "y",
};

const VOWELS: Record<string, string> = {
  अ: "a", आ: "aa", इ: "i", ई: "ee", उ: "u", ऊ: "oo",
  ऋ: "ri", ॠ: "ri", ऌ: "li", ए: "e", ऐ: "ai", ओ: "o", औ: "au",
  ऑ: "o", ऍ: "e", ऎ: "e", ऒ: "o",
};

const MATRAS: Record<string, string> = {
  "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo",
  "ृ": "ri", "ॄ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
  "ॉ": "o", "ॅ": "e", "ॆ": "e", "ॊ": "o", "ॢ": "li",
};

const VIRAMA = "\u094D";
const NUKTA = "\u093C";
const LABIALS = new Set(["प", "फ", "ब", "भ", "म"]);
const DEVANAGARI_RE = /[\u0900-\u097F]/;

const SOUND_REPLACEMENTS: Array<[RegExp, string]> = [
  [/chh/g, "c"], [/ch/g, "c"], [/sh/g, "s"], [/ph/g, "f"],
  [/kh/g, "k"], [/gh/g, "g"], [/jh/g, "j"], [/th/g, "t"],
  [/dh/g, "d"], [/bh/g, "b"], [/rh/g, "r"], [/w/g, "v"],
  [/z/g, "j"], [/q/g, "k"], [/x/g, "ks"], [/ck/g, "k"],
  [/m(?=[bpf])/g, "n"],
];

const soundMemo = new Map<string, string>();
const translitMemo = new Map<string, string>();

export function asciiDigits(s: string): string {
  return String(s || "").replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
}

export function devanagariToLatin(input: string): string {
  const key = String(input || "");
  const cached = translitMemo.get(key);
  if (cached !== undefined) return cached;

  const s = key.normalize("NFC");
  let out = "";
  let pendingA = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const next = s[i + 1];
    if (c === "ज" && next === VIRAMA && s[i + 2] === "ञ") {
      if (pendingA) out += "a";
      out += "gy";
      pendingA = true;
      i += 2;
    } else if (CONSONANTS[c] !== undefined) {
      if (pendingA) out += "a";
      if (next === NUKTA && NUKTA_FORMS[c]) {
        out += NUKTA_FORMS[c];
        i++;
      } else {
        out += CONSONANTS[c];
        if (next === NUKTA) i++;
      }
      pendingA = true;
    } else if (MATRAS[c] !== undefined) {
      out += MATRAS[c];
      pendingA = false;
    } else if (c === VIRAMA) {
      pendingA = false;
    } else if (c === "ं") {
      if (pendingA) out += "a";
      pendingA = false;
      out += LABIALS.has(next) ? "m" : "n";
    } else if (c === "ँ") {
      if (pendingA) out += "a";
      pendingA = false;
    } else if (c === "ः") {
      if (pendingA) out += "a";
      pendingA = false;
      out += "h";
    } else if (c === "़") {
      // Standalone nukta
    } else if (VOWELS[c] !== undefined) {
      if (pendingA) out += "a";
      pendingA = false;
      out += VOWELS[c];
    } else if (c >= "०" && c <= "९") {
      if (pendingA) out += "a";
      pendingA = false;
      out += String(c.charCodeAt(0) - 0x0966);
    } else if (c === "।" || c === "॥") {
      pendingA = false;
      out += " ";
    } else if (c === "ऽ" || c === "\u200C" || c === "\u200D") {
      // silent
    } else {
      pendingA = false;
      out += c;
    }
  }
  if (translitMemo.size > 40000) translitMemo.clear();
  translitMemo.set(key, out);
  return out;
}

export function soundKey(word: string): string {
  const raw = String(word || "");
  const cached = soundMemo.get(raw);
  if (cached !== undefined) return cached;

  let s = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
  if (!s) {
    soundMemo.set(raw, "");
    return "";
  }
  if (/^\d+$/.test(s)) {
    soundMemo.set(raw, s);
    return s;
  }
  for (const [re, rep] of SOUND_REPLACEMENTS) {
    s = s.replace(re, rep);
  }
  s = s.replace(/(.)\1+/g, "$1");
  let key = (s[0] + s.slice(1).replace(/[aeiou]/g, "")).replace(/(.)\1+/g, "$1");
  if (key.length > 1) key = key.replace(/[yh]$/, "");

  if (soundMemo.size > 40000) soundMemo.clear();
  soundMemo.set(raw, key);
  return key;
}

export function looseWord(w: string): string {
  return String(w || "").toLowerCase().replace(/([aeiou]{2}|[eo])n$/, "$1");
}

function tokenize(text: string): string[] {
  const s = String(text || "")
    .normalize("NFC")
    .replace(/([\u0900-\u097F]):(?=[\u0900-\u097F])/g, "$1")
    .replace(/([A-Za-z\u00C0-\u024F])\.(?=[a-z\u00C0-\u024F])/g, "$1");
  return s.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
}

export function latinWords(text: string): string[] {
  const out: string[] = [];
  for (const tok of tokenize(text)) {
    const latin = DEVANAGARI_RE.test(tok) ? devanagariToLatin(tok) : tok;
    for (const part of latin.split(/[^A-Za-z0-9\u00C0-\u024F]+/)) {
      if (part) out.push(part.toLowerCase());
    }
  }
  return out;
}

let _edPrev = new Uint16Array(64);
let _edCur = new Uint16Array(64);

function editDistance(a: string, b: string, maxDist: number): number {
  const alen = a.length;
  const blen = b.length;
  if (Math.abs(alen - blen) > maxDist) return maxDist + 1;
  if (blen + 1 > _edPrev.length) {
    _edPrev = new Uint16Array(blen + 16);
    _edCur = new Uint16Array(blen + 16);
  }
  let prev = _edPrev;
  let cur = _edCur;
  for (let j = 0; j <= blen; j++) prev[j] = j;

  for (let i = 1; i <= alen; i++) {
    cur[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= blen; j++) {
      const del = prev[j] + 1;
      const ins = cur[j - 1] + 1;
      const sub = prev[j - 1] + (ca === b.charCodeAt(j - 1) ? 0 : 1);
      const val = del < ins ? (del < sub ? del : sub) : ins < sub ? ins : sub;
      cur[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = cur;
    cur = tmp;
  }
  return prev[blen];
}

function singleTokenScore(
  qWord: string,
  qKey: string,
  qLooseKey: string,
  w: string,
  k: string,
  lk: string,
  allowTwoCharPrefix: boolean,
  allowFuzzy: boolean
): number {
  if (w === qWord) return 1.05;
  if (k === qKey || (qLooseKey && lk === qLooseKey)) return 1;
  let best = 0;
  if (qWord.length >= 2 && w.startsWith(qWord)) {
    best = 0.85;
  } else if ((allowTwoCharPrefix ? qKey.length >= 2 : qKey.length >= 3) && k.startsWith(qKey)) {
    best = 0.78;
  } else if (allowFuzzy && qKey.length >= 4) {
    const maxD = qKey.length >= 7 ? 2 : 1;
    const d = editDistance(qKey, k, maxD);
    if (d <= maxD) best = d === 1 ? 0.55 : 0.35;
  }
  return best;
}

function bestWordScore(
  qWord: string,
  qKey: string,
  qLooseKey: string,
  words: string[],
  keys: string[],
  looseKeys: string[],
  allowTwoCharPrefix: boolean,
  allowFuzzy = true,
  exactSets?: { words: Set<string>; keys: Set<string>; looseKeys: Set<string> }
): number {
  if (exactSets) {
    if (exactSets.words.has(qWord)) return 1.05;
    if (exactSets.keys.has(qKey) || (qLooseKey && exactSets.looseKeys.has(qLooseKey))) {
      return 1;
    }
  }
  let best = 0;
  const allowTwo = allowTwoCharPrefix ? qKey.length >= 2 : qKey.length >= 3;
  const checkWordPrefix = qWord.length >= 2;
  const checkFuzzy = allowFuzzy && qKey.length >= 4;
  const maxD = qKey.length >= 7 ? 2 : 1;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const k = keys[i];
    if (!exactSets) {
      if (w === qWord) return 1.05;
      if (k === qKey || (qLooseKey && looseKeys[i] === qLooseKey)) {
        best = Math.max(best, 1);
        continue;
      }
    }
    if (checkWordPrefix && w.startsWith(qWord)) {
      if (best < 0.85) best = 0.85;
      continue;
    }
    if (allowTwo && k.startsWith(qKey)) {
      if (best < 0.78) best = 0.78;
      continue;
    }
    if (checkFuzzy && best < 0.55) {
      const d = editDistance(qKey, k, maxD);
      if (d <= maxD) best = Math.max(best, d === 1 ? 0.55 : 0.35);
    }
  }
  return best;
}

const isWeakKey = (k: string) => k.length <= 1 && !/^\d+$/.test(k);

export type RawBhajanDoc = {
  _id: unknown;
  songKey: string;
  bookKey: string;
  bookName: string;
  bookShort?: string;
  lang: string;
  priority: number;
  title: string;
  altTitle?: string;
  lyrics?: string;
  hasLyrics?: boolean;
  printedPage?: number | null;
  pdfPageStart?: number | null;
  pdfPageEnd?: number | null;
  groupId?: string | null;
  order?: number;
};

type IndexedLine = {
  text: string;
  words: string[];
  keys: string[];
  looseKeys: string[];
};

export type IndexedBhajan = {
  doc: RawBhajanDoc;
  titleRawLower: string;
  titleWords: string[];
  titleKeys: string[];
  titleLooseKeys: string[];
  titleSeq: string;
  titleSeqL: string;
  titleJoined: string;
  titleJoinedL: string;
  lyricWords: string[];
  lyricKeys: string[];
  lyricLooseKeys: string[];
  lyricExactSets: {
    words: Set<string>;
    keys: Set<string>;
    looseKeys: Set<string>;
  };
  lyricSeq: string;
  lyricSeqL: string;
  lyricJoined: string;
  lyricJoinedL: string;
  lines: IndexedLine[];
  defaultPreview: string;
};

function makePreview(lyrics?: string): string {
  if (!lyrics) return "";
  return String(lyrics)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(" · ")
    .slice(0, 140);
}

export function indexBhajanDoc(doc: RawBhajanDoc): IndexedBhajan {
  const titleText = [doc.title || "", doc.altTitle || ""].filter(Boolean).join(" ");
  const titleWords = latinWords(titleText);
  const titleKeys = titleWords.map(soundKey).filter(Boolean);
  const titleLooseKeys = titleWords.map((w) => soundKey(looseWord(w))).filter(Boolean);

  const lyricWords = latinWords(doc.lyrics || "");
  const lyricKeys = lyricWords.map(soundKey).filter(Boolean);
  const lyricLooseKeys = lyricWords.map((w) => soundKey(looseWord(w))).filter(Boolean);

  const lines: IndexedLine[] = [];
  for (const rawLine of String(doc.lyrics || "").split(/\r?\n/)) {
    const t = rawLine.trim();
    if (!t || lines.length >= 400) continue;
    const words = latinWords(t);
    if (!words.length) continue;
    lines.push({
      text: t,
      words,
      keys: words.map(soundKey).filter(Boolean),
      looseKeys: words.map((w) => soundKey(looseWord(w))).filter(Boolean),
    });
  }

  return {
    doc,
    titleRawLower: String(doc.title || "").trim().toLowerCase(),
    titleWords,
    titleKeys,
    titleLooseKeys,
    titleSeq: ` ${titleKeys.join(" ")} `,
    titleSeqL: ` ${titleLooseKeys.join(" ")} `,
    titleJoined: soundKey(titleWords.join("")),
    titleJoinedL: titleLooseKeys.join(""),
    lyricWords,
    lyricKeys,
    lyricLooseKeys,
    lyricExactSets: {
      words: new Set(lyricWords),
      keys: new Set(lyricKeys),
      looseKeys: new Set(lyricLooseKeys),
    },
    lyricSeq: ` ${lyricKeys.join(" ")} `,
    lyricSeqL: ` ${lyricLooseKeys.join(" ")} `,
    lyricJoined: soundKey(lyricWords.join("")),
    lyricJoinedL: lyricLooseKeys.join(""),
    lines,
    defaultPreview: makePreview(doc.lyrics),
  };
}

function bestLineCoverage(
  lines: IndexedLine[],
  qWords: string[],
  qKeys: string[],
  qLooseKeys: string[],
  totalWeight: number
): { ratio: number; lineText: string } {
  let best = 0;
  let lineText = "";
  for (const ln of lines) {
    let got = 0;
    let from = 0;
    for (let i = 0; i < qKeys.length; i++) {
      const qk = qKeys[i];
      const lq = qLooseKeys[i] || qk;
      const qw = qWords[i] || qk;
      const wt = isWeakKey(qk) && totalWeight < qKeys.length ? 0.4 : 1;
      for (let j = from; j < ln.words.length; j++) {
        const score = isWeakKey(qk)
          ? ln.keys[j] === qk || ln.looseKeys[j] === lq
            ? 1
            : 0
          : singleTokenScore(qw, qk, lq, ln.words[j], ln.keys[j], ln.looseKeys[j], false, false);
        if (score >= 0.55) {
          got += wt * (score >= 0.78 ? 1 : 0.8);
          from = j + 1;
          break;
        }
      }
    }
    const ratio = totalWeight > 0 ? got / totalWeight : 0;
    if (ratio > best + 1e-9) {
      best = ratio;
      lineText = ln.text;
      if (best >= 0.999) break;
    }
  }
  return { ratio: best, lineText };
}

function firstMatchingLine(lines: IndexedLine[], qWords: string[], qKeys: string[], qLooseKeys: string[]): string {
  for (const ln of lines) {
    for (let i = 0; i < qKeys.length; i++) {
      const s = bestWordScore(qWords[i] || "", qKeys[i], qLooseKeys[i] || "", ln.words, ln.keys, ln.looseKeys, true, false);
      if (s >= 0.78) return ln.text;
    }
  }
  return "";
}

export type ScoredBhajanResult = {
  doc: RawBhajanDoc;
  score: number;
  matchedLine: string;
};

export function searchIndexedBhajans(
  index: IndexedBhajan[],
  rawQuery: string,
  options?: { book?: string; hasLyrics?: boolean }
): ScoredBhajanResult[] {
  const cleanRaw = asciiDigits(String(rawQuery || "").trim());
  const book = options?.book && options.book !== "all" ? options.book : "";
  const hasLyricsOnly = Boolean(options?.hasLyrics);

  const qWords = latinWords(cleanRaw);
  const qKeys = qWords.map(soundKey).filter(Boolean);
  const qLooseKeys = qWords.map((w) => soundKey(looseWord(w))).filter(Boolean);
  const qJoined = soundKey(qWords.join(""));
  const qJoinedL = qLooseKeys.join("");
  const isNumber = /^\d{1,4}$/.test(cleanRaw);
  const pageNum = isNumber ? parseInt(cleanRaw, 10) : -1;

  const strongCount = qKeys.filter((k) => !isWeakKey(k)).length;
  const allWeak = strongCount === 0;
  const totalWeight = qKeys.reduce((acc, k) => acc + (isWeakKey(k) && !allWeak ? 0.4 : 1), 0);
  const isMultiWord = qKeys.length > 1 && !isNumber;
  const lineNeed = allWeak ? 0.99 : 0.6;
  const rawLower = cleanRaw.toLowerCase();

  const results: ScoredBhajanResult[] = [];

  for (const entry of index) {
    const d = entry.doc;
    if (book && d.bookKey !== book) continue;
    if (hasLyricsOnly && !d.hasLyrics) continue;

    let titleScore = 0;
    let lyricScore = 0;
    let titleMatchedCount = 0;
    let lyricMatchedCount = 0;
    let matchedLine = "";

    if (isNumber && d.printedPage === pageNum) {
      titleScore += 5000;
    }

    if (qKeys.length > 0 && !isNumber) {
      for (let i = 0; i < qKeys.length; i++) {
        const qw = qWords[i] || "";
        const qk = qKeys[i];
        const lq = qLooseKeys[i] || qk;

        const tHit = bestWordScore(qw, qk, lq, entry.titleWords, entry.titleKeys, entry.titleLooseKeys, true);
        if (tHit > 0) {
          titleMatchedCount++;
          titleScore += tHit * 300;
          if (i === 0 && entry.titleWords.length > 0) {
            const firstHit = bestWordScore(
              qw,
              qk,
              lq,
              [entry.titleWords[0]],
              [entry.titleKeys[0]],
              [entry.titleLooseKeys[0]],
              true
            );
            if (firstHit > 0) titleScore += firstHit * 350;
          }
        }

        const lHit = bestWordScore(
          qw,
          qk,
          lq,
          entry.lyricWords,
          entry.lyricKeys,
          entry.lyricLooseKeys,
          false,
          false,
          entry.lyricExactSets
        );
        if (lHit > 0) {
          lyricMatchedCount++;
          lyricScore += lHit * 24;
        }
      }

      if (entry.titleRawLower === rawLower || (qJoinedL.length >= 3 && entry.titleJoinedL === qJoinedL)) {
        titleScore += 1500;
      } else if (
        (rawLower.length >= 2 && entry.titleRawLower.startsWith(rawLower)) ||
        (qJoinedL.length >= 3 && entry.titleJoinedL.startsWith(qJoinedL))
      ) {
        titleScore += 700;
      }

      if (qJoined.length >= 4) {
        if (entry.titleJoined.includes(qJoined) || (qJoinedL.length >= 4 && entry.titleJoinedL.includes(qJoinedL))) {
          titleScore += 320;
        } else if (
          (qJoined.length >= 6 && entry.lyricJoined.includes(qJoined)) ||
          (qJoinedL.length >= 6 && entry.lyricJoinedL.includes(qJoinedL))
        ) {
          lyricScore += 35;
        }
      }

      if (isMultiWord) {
        const phrase = ` ${qKeys.join(" ")} `;
        const phraseL = ` ${qLooseKeys.join(" ")} `;
        if (entry.titleSeq.includes(phrase) || entry.titleSeqL.includes(phraseL)) {
          titleScore += 500;
        } else if (entry.lyricSeq.includes(phrase) || entry.lyricSeqL.includes(phraseL)) {
          lyricScore += 45;
        }
      }

      if (titleMatchedCount === qKeys.length && qKeys.length > 0) {
        titleScore += 450;
      }
    }

    const hasTitleMatch = titleScore > 0;
    let covRatio = 0;

    if (isMultiWord && !hasTitleMatch) {
      const cov = bestLineCoverage(entry.lines, qWords, qKeys, qLooseKeys, totalWeight);
      covRatio = cov.ratio;
      const joinedLyricHit =
        (qJoined.length >= 6 && entry.lyricJoined.includes(qJoined)) ||
        (qJoinedL.length >= 6 && entry.lyricJoinedL.includes(qJoinedL));
      const phraseHit =
        entry.lyricSeq.includes(` ${qKeys.join(" ")} `) ||
        entry.lyricSeqL.includes(` ${qLooseKeys.join(" ")} `);

      if (covRatio < lineNeed && !(phraseHit && !allWeak) && !(joinedLyricHit && !allWeak)) {
        continue;
      }
      lyricScore += covRatio * 55;
      if (cov.lineText) matchedLine = cov.lineText.slice(0, 140);
    } else if (!hasTitleMatch && lyricMatchedCount > 0) {
      matchedLine = firstMatchingLine(entry.lines, qWords, qKeys, qLooseKeys).slice(0, 140);
    }

    // Drop low-confidence fuzzy-only hits on multi-word queries when all words failed to match cleanly
    if (isMultiWord && hasTitleMatch && titleMatchedCount === 0) continue;

    // Strictly ensure EVERY title-matching song sits in a higher tier than EVERY lyrics-only match.
    const score = hasTitleMatch ? 10000 + titleScore + Math.min(lyricScore, 150) : lyricScore;
    if (score <= 0) continue;

    results.push({
      doc: d,
      score,
      matchedLine: matchedLine || entry.defaultPreview,
    });
  }

  results.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 1) return b.score - a.score;
    const prioDiff = (a.doc.priority ?? 9) - (b.doc.priority ?? 9);
    if (prioDiff !== 0) return prioDiff;
    if (Math.abs(b.score - a.score) > 0.01) return b.score - a.score;
    return (a.doc.order ?? 0) - (b.doc.order ?? 0);
  });

  return results;
}
