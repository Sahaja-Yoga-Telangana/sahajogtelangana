import fs from "fs";
import path from "path";
import { Bhajan } from "@/models/Bhajan";

export type BhajanBookMeta = {
  key: string;
  name: string;
  short: string;
  lang: "hi" | "en";
  chords: boolean;
  priority: number;
  totalCount: number;
};

export const BHAJAN_BOOKS: BhajanBookMeta[] = [
  { key: "nm", name: "Nirmalanjali", short: "Nirmalanjali", lang: "hi", chords: false, priority: 1, totalCount: 271 },
  { key: "bv", name: "Bhajanavali", short: "Bhajanavali", lang: "hi", chords: false, priority: 2, totalCount: 629 },
  { key: "sg", name: "Sahaj Geet", short: "Sahaj Geet", lang: "hi", chords: false, priority: 3, totalCount: 242 },
  { key: "sb", name: "Sahaja Yoga Songbook", short: "Songbook", lang: "en", chords: true, priority: 4, totalCount: 258 },
  { key: "sc", name: "Sahaja Yoga Songbook (Complete 2019)", short: "Complete 2019", lang: "en", chords: false, priority: 5, totalCount: 346 },
  { key: "extra", name: "अन्य भजन (More Bhajans)", short: "More Bhajans", lang: "hi", chords: false, priority: 6, totalCount: 1 },
];

const CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n",
  "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h", "ळ": "l",
};
const VOWELS: Record<string, string> = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo",
  "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
};
const MATRAS: Record<string, string> = {
  "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo",
  "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};

export function devanagariToLatinBasic(input: string): string {
  const s = String(input || "").normalize("NFC");
  let out = "";
  let pendingA = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (CONSONANTS[c]) {
      if (pendingA) out += "a";
      out += CONSONANTS[c];
      pendingA = true;
    } else if (MATRAS[c]) {
      out += MATRAS[c];
      pendingA = false;
    } else if (c === "\u094D") {
      pendingA = false;
    } else if (c === "ं" || c === "ँ") {
      if (pendingA) out += "a";
      pendingA = false;
      out += "n";
    } else if (VOWELS[c]) {
      if (pendingA) out += "a";
      pendingA = false;
      out += VOWELS[c];
    } else if (c >= "०" && c <= "९") {
      if (pendingA) out += "a";
      pendingA = false;
      out += String(c.charCodeAt(0) - 0x0966);
    } else {
      pendingA = false;
      out += c;
    }
  }
  return out;
}

export function bhajanSoundKey(word: string): string {
  let s = String(word || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
  if (!s) return "";
  if (/^\d+$/.test(s)) return s;
  const reps: Array<[RegExp, string]> = [
    [/chh/g, "c"], [/ch/g, "c"], [/sh/g, "s"], [/ph/g, "f"],
    [/kh/g, "k"], [/gh/g, "g"], [/jh/g, "j"], [/th/g, "t"],
    [/dh/g, "d"], [/bh/g, "b"], [/rh/g, "r"], [/w/g, "v"],
    [/z/g, "j"], [/q/g, "k"], [/x/g, "ks"], [/ck/g, "k"],
    [/m(?=[bpf])/g, "n"],
  ];
  for (const [re, rep] of reps) s = s.replace(re, rep);
  s = s.replace(/(.)\1+/g, "$1");
  let key = (s[0] + s.slice(1).replace(/[aeiou]/g, "")).replace(/(.)\1+/g, "$1");
  if (key.length > 1) key = key.replace(/[yh]$/, "");
  return key;
}

export function buildQueryTokens(rawQuery: string): string[] {
  const clean = String(rawQuery || "")
    .trim()
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
  if (!clean) return [];
  const tokens = clean.split(/[\s,.;:!?()\-–]+/).filter(Boolean);
  const terms = new Set<string>();
  for (const t of tokens) {
    terms.add(t.toLowerCase());
    if (/[\u0900-\u097F]/.test(t)) {
      const lat = devanagariToLatinBasic(t).trim().toLowerCase();
      if (lat) {
        terms.add(lat);
        const sk = bhajanSoundKey(lat);
        if (sk.length >= 2) terms.add(sk);
      }
    } else {
      const sk = bhajanSoundKey(t);
      if (sk.length >= 2) terms.add(sk);
    }
  }
  return Array.from(terms);
}

let bhajanSeedPromise: Promise<void> | null = null;
let bhajanSeedVerified = false;

export async function ensureSeededBhajans(): Promise<void> {
  if (bhajanSeedVerified && process.env.NODE_ENV !== "test") return;

  const existing = await Bhajan.countDocuments();
  if (existing > 0) {
    bhajanSeedVerified = true;
    return;
  }

  if (!bhajanSeedPromise) {
    bhajanSeedPromise = (async () => {
      try {
        const recheck = await Bhajan.countDocuments();
        if (recheck > 0) {
          bhajanSeedVerified = true;
          return;
        }
        const seedPath = path.join(process.cwd(), "src/data/bhajans-seed.json");
        if (!fs.existsSync(seedPath)) return;
        const raw = JSON.parse(fs.readFileSync(seedPath, "utf8"));
        if (Array.isArray(raw?.songs) && raw.songs.length > 0) {
          await Bhajan.insertMany(raw.songs, { ordered: false }).catch(() => {});
          bhajanSeedVerified = true;
        }
      } finally {
        bhajanSeedPromise = null;
      }
    })();
  }
  await bhajanSeedPromise;
}
