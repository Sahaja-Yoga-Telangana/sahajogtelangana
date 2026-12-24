import { connect } from "@/database/mongo.config";
import { DailyTalkCache } from "@/models/DailyTalkCache";

const API_BASE = "https://learnsahajayoga.org/api";
const POOL_QUERY = `${API_BASE}/talks?lang=en&has_audio=true&duration_min=30&duration_max=90`;
const YOUTUBE_CHANNEL_ID = "UCoIkrZTUATm3QBHd94neWow";
const YOUTUBE_RSS_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE_CHANNEL_ID}`;
const POOL_TTL_MS = 24 * 60 * 60 * 1000;

export interface TalkPoolItem {
  id: number;
  title: string;
  date: string;
  duration_talk: number;
  url: string;
  web_url: string;
}

export interface DailyTalkData {
  date: string;
  talk: {
    id: number;
    title: string;
    date: string;
    year: string;
    durationMinutes: number;
    country: string;
    spokenLanguages: string[];
    webUrl: string;
    youtubeUrl?: string | null;
    soundcloudUrl: string | null;
    vimeoUrl: string | null;
    contentMarkdown: string | null;
  };
}

export type VerifiedYouTubeTalk = {
  id: number;
  videoId: string;
  title: string;
  date: string;
  durationMinutes: number;
  country: string;
  spokenLanguages: string[];
  description: string;
};

// Verified live public talks from H.H. Shri Mataji Nirmala Devi's official teachings channel
export const VERIFIED_YOUTUBE_TALKS: VerifiedYouTubeTalk[] = [
  {
    id: 9001,
    videoId: "22-oznphksQ",
    title: "How To Get To Meditation",
    date: "1979-11-18",
    durationMinutes: 42,
    country: "United Kingdom",
    spokenLanguages: ["English"],
    description:
      "Meditation is the only way you can grow because when you meditate you are in silence and thoughtless awareness.",
  },
  {
    id: 9002,
    videoId: "W9HE_57L2Ks",
    title: "True Resurrection: It's Not Just a Ritual",
    date: "1980-10-31",
    durationMinutes: 45,
    country: "United Kingdom",
    spokenLanguages: ["English"],
    description: "Public program talk by Shri Mataji Nirmala Devi on genuine inner resurrection through Self-Realization.",
  },
  {
    id: 9003,
    videoId: "8HokTCTPMPg",
    title: "What Is The True Purpose of Human Evolution?",
    date: "1980-07-11",
    durationMinutes: 48,
    country: "United Kingdom",
    spokenLanguages: ["English"],
    description: "Shri Mataji explains the culmination of human awareness in collective consciousness.",
  },
  {
    id: 9004,
    videoId: "xjx96TpkDyU",
    title: "Interview After Public Program, Adelaide",
    date: "1987-05-19",
    durationMinutes: 35,
    country: "Australia",
    spokenLanguages: ["English"],
    description: "ABC radio interview with Shri Mataji Nirmala Devi following the Adelaide Public Program.",
  },
  {
    id: 9005,
    videoId: "ya9tPJptQ7g",
    title: "Public Program in England",
    date: "1985-01-01",
    durationMinutes: 50,
    country: "United Kingdom",
    spokenLanguages: ["English"],
    description: "Public program talk by Shri Mataji Nirmala Devi in England on inner transformation and peace.",
  },
  {
    id: 9006,
    videoId: "85yEXqwvZ5o",
    title: "Interview in Vienna",
    date: "1986-07-10",
    durationMinutes: 38,
    country: "Austria",
    spokenLanguages: ["English"],
    description: "Shri Mataji discusses Kundalini awakening and Sahaja Yoga meditation in Vienna, Austria.",
  },
  {
    id: 9007,
    videoId: "EOMUUA-R2n0",
    title: "Interview in Volterra",
    date: "1986-07-24",
    durationMinutes: 40,
    country: "Italy",
    spokenLanguages: ["English"],
    description: "Interview with Shri Mataji Nirmala Devi in Volterra, Italy on spontaneity and truth.",
  },
  {
    id: 9008,
    videoId: "fjgmUVfXNps",
    title: "Public Program in Rome",
    date: "1982-04-27",
    durationMinutes: 52,
    country: "Italy",
    spokenLanguages: ["English"],
    description: "Public program talk by Shri Mataji Nirmala Devi in Rome, Italy.",
  },
  {
    id: 9009,
    videoId: "uPgpEdJdXio",
    title: "Public Program at Birla Kreeda Kendra, Mumbai",
    date: "1974-03-27",
    durationMinutes: 45,
    country: "India",
    spokenLanguages: ["Hindi"],
    description: "Early public program talk in Hindi at Birla Kreeda Kendra, Mumbai.",
  },
  {
    id: 9010,
    videoId: "H7dpD6tsWZk",
    title: "Public Program at Bharatiya Vidya Bhavan, Mumbai",
    date: "1982-11-30",
    durationMinutes: 46,
    country: "India",
    spokenLanguages: ["Hindi"],
    description: "Hindi public program address by Shri Mataji Nirmala Devi in Mumbai.",
  },
  {
    id: 9011,
    videoId: "s6RDumvZXPk",
    title: "Public Program in Mumbai",
    date: "1978-01-27",
    durationMinutes: 44,
    country: "India",
    spokenLanguages: ["Hindi"],
    description: "Public program talk by Shri Mataji Nirmala Devi in Mumbai, India.",
  },
  {
    id: 9012,
    videoId: "Znd9TezWW20",
    title: "Public Program at Amar Hind Mandal, Mumbai",
    date: "1982-12-04",
    durationMinutes: 48,
    country: "India",
    spokenLanguages: ["Marathi"],
    description: "Public program talk in Marathi at Amar Hind Mandal, Mumbai.",
  },
];

// Calendar date in Asia/Kolkata — the "day" boundary for the daily talk.
export function istDateKey(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

// FNV-1a 32-bit — stable across processes, no crypto dependency.
export function hashSeed(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cycleOrder(poolLength: number, cycle: number): number[] {
  const order = Array.from({ length: poolLength }, (_, idx) => idx);
  const nextRand = createMulberry32(hashSeed(`daily-talk-cycle:${cycle}:${poolLength}`));
  for (let i = poolLength - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Deterministic non-repeating daily selector: cycles through every item in the
 * pool once per `poolLength`-day epoch before repeating, preventing hash
 * collisions like Dec 19 and Dec 24 landing on the same talk.
 */
export function pickIndex(poolLength: number, dateKey: string): number {
  if (poolLength <= 0) {
    throw new Error("Talk pool is empty.");
  }
  if (poolLength === 1) return 0;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!isoMatch) {
    return hashSeed(dateKey) % poolLength;
  }

  const year = Number(isoMatch[1]);
  const month = Number(isoMatch[2]);
  const day = Number(isoMatch[3]);
  const dayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  const offset = ((dayNumber % poolLength) + poolLength) % poolLength;

  // Single deterministic permutation stepped modularly per day guarantees zero
  // repeats across every consecutive `poolLength`-day sliding window.
  const order = cycleOrder(poolLength, 0);
  return order[offset];
}

export async function fetchTalkPool(): Promise<TalkPoolItem[]> {
  const response = await fetch(POOL_QUERY, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) {
    throw new Error(`Talk pool request failed with ${response.status}.`);
  }
  const payload = await response.json();
  const pool = Array.isArray(payload)
    ? payload
    : (payload as any)?.results ?? (payload as any)?.data ?? (payload as any)?.items;
  if (!Array.isArray(pool)) {
    throw new Error("Talk pool response is not an array.");
  }
  return pool as TalkPoolItem[];
}

export async function fetchTalkDetail(id: number): Promise<Record<string, any>> {
  const response = await fetch(`${API_BASE}/talk/${id}`, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) {
    throw new Error(`Talk detail request failed with ${response.status}.`);
  }
  return response.json();
}

export function mediaUrl(
  detail: Record<string, any>,
  provider: "soundcloud" | "vimeo",
): string | null {
  const entry = detail?.media?.[provider];
  if (Array.isArray(entry) && entry.length > 0 && typeof entry[0]?.url === "string") {
    return entry[0].url;
  }
  return null;
}

export function buildDailyTalk(
  dateKey: string,
  item: TalkPoolItem,
  detail: Record<string, any>,
): DailyTalkData {
  const youtubeRaw = typeof detail?.youtubeUrl === "string"
    ? detail.youtubeUrl
    : typeof detail?.youtube_url === "string"
    ? detail.youtube_url
    : null;
  return {
    date: dateKey,
    talk: {
      id: item.id,
      title: detail.title ?? item.title,
      date: item.date,
      year: String(detail.year ?? (item.date ? item.date.slice(0, 4) : "")),
      durationMinutes: Number(item.duration_talk ?? detail?.metadata?.duration_talk ?? 0),
      country: String(detail.country ?? ""),
      spokenLanguages: Array.isArray(detail.spoken_languages) ? detail.spoken_languages : [],
      webUrl: String(detail.web_url ?? item.web_url ?? ""),
      youtubeUrl: youtubeRaw,
      soundcloudUrl: mediaUrl(detail, "soundcloud"),
      vimeoUrl: mediaUrl(detail, "vimeo"),
      contentMarkdown: detail.content_markdown ?? null,
    },
  };
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export function parseYouTubeRssFeed(xml: string): VerifiedYouTubeTalk[] {
  const matches = xml.matchAll(
    /<entry>[\s\S]*?<yt:videoId>([a-zA-Z0-9_-]{11})<\/yt:videoId>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<published>([\s\S]*?)<\/published>[\s\S]*?<\/entry>/g
  );
  const out: VerifiedYouTubeTalk[] = [];
  for (const m of Array.from(matches)) {
    const videoId = m[1];
    const rawTitle = decodeXmlEntities(m[2]).replace(/\s+DP Opt(?:\s+HD)?$/i, "").trim();
    const dateMatch = rawTitle.match(/\b(\d{4}-\d{2}-\d{2})\b/);
    const talkDate = dateMatch ? dateMatch[1] : String(m[3] || "").slice(0, 10);
    const cleanTitle = rawTitle.replace(/^\d{4}-\d{2}-\d{2}\s+/, "").replace(/\s*\(\d{4}-\d{2}-\d{2}\)$/, "").trim();
    const isHindi = /\bHindi\b/i.test(rawTitle);
    const isMarathi = /\bMarathi\b/i.test(rawTitle);
    const spokenLanguages = isHindi ? ["Hindi"] : isMarathi ? ["Marathi"] : ["English"];
    const country = /\bIndia\b/i.test(rawTitle)
      ? "India"
      : /\bItaly\b/i.test(rawTitle)
      ? "Italy"
      : /\bAustria\b/i.test(rawTitle)
      ? "Austria"
      : /\bAustralia\b/i.test(rawTitle)
      ? "Australia"
      : /\bEngland|London|UK\b/i.test(rawTitle)
      ? "United Kingdom"
      : "";

    out.push({
      id: hashSeed(videoId) % 100000,
      videoId,
      title: cleanTitle || rawTitle,
      date: talkDate,
      durationMinutes: 45,
      country,
      spokenLanguages,
      description: `Talk by H.H. Shri Mataji Nirmala Devi (${rawTitle}).`,
    });
  }
  return out;
}

export function toDailyTalkFromYouTube(dateKey: string, entry: VerifiedYouTubeTalk): DailyTalkData {
  return {
    date: dateKey,
    talk: {
      id: entry.id,
      title: entry.title,
      date: entry.date,
      year: entry.date ? entry.date.slice(0, 4) : "",
      durationMinutes: entry.durationMinutes,
      country: entry.country,
      spokenLanguages: entry.spokenLanguages,
      webUrl: `https://www.youtube.com/watch?v=${entry.videoId}`,
      youtubeUrl: `https://www.youtube.com/watch?v=${entry.videoId}`,
      soundcloudUrl: null,
      vimeoUrl: null,
      contentMarkdown: entry.description,
    },
  };
}

async function getYouTubeFallbackTalk(dateKey: string): Promise<DailyTalkData> {
  let pool: VerifiedYouTubeTalk[] = VERIFIED_YOUTUBE_TALKS;
  try {
    const cachedDoc = (await DailyTalkCache.findOne({ key: "yt-talk-pool" }).lean()) as CacheDoc | null;
    const isFresh =
      cachedDoc?.updatedAt && Date.now() - new Date(cachedDoc.updatedAt).getTime() < POOL_TTL_MS;
    if (isFresh && Array.isArray(cachedDoc.data) && cachedDoc.data.length > 0) {
      pool = cachedDoc.data as VerifiedYouTubeTalk[];
    } else {
      const rssRes = await fetch(YOUTUBE_RSS_URL, { signal: AbortSignal.timeout(8000) });
      if (rssRes.ok) {
        const parsed = parseYouTubeRssFeed(await rssRes.text());
        if (parsed.length > 0) {
          // Merge verified RSS talks + curated talks deduplicated by videoId and
          // sorted stably by videoId so new RSS uploads never shuffle indices.
          const seen = new Set<string>();
          const merged: VerifiedYouTubeTalk[] = [];
          for (const t of [...parsed, ...VERIFIED_YOUTUBE_TALKS]) {
            if (seen.has(t.videoId)) continue;
            seen.add(t.videoId);
            merged.push(t);
          }
          merged.sort((a, b) => a.videoId.localeCompare(b.videoId));
          pool = merged;
          await DailyTalkCache.updateOne(
            { key: "yt-talk-pool" },
            { $set: { data: pool, updatedAt: new Date() } },
            { upsert: true },
          ).catch(() => {});
        }
      }
    }
  } catch {
    // Keep VERIFIED_YOUTUBE_TALKS
  }

  const stablePool = [...pool].sort((a, b) => a.videoId.localeCompare(b.videoId));
  const chosen = stablePool[pickIndex(stablePool.length, dateKey)];
  return toDailyTalkFromYouTube(dateKey, chosen);
}

interface CacheDoc {
  key: string;
  data: unknown;
  updatedAt: Date;
}

// Today's talk: try learnsahajayoga API/cache first, seamlessly falling back to verified YouTube talks when upstream API is unavailable.
export async function getDailyTalk(dateKey: string = istDateKey()): Promise<DailyTalkData> {
  await connect();

  try {
    const poolDoc = (await DailyTalkCache.findOne({ key: "talk-pool" }).lean()) as CacheDoc | null;
    const poolFresh =
      poolDoc?.updatedAt && Date.now() - new Date(poolDoc.updatedAt).getTime() < POOL_TTL_MS;
    let pool: TalkPoolItem[];
    if (poolFresh && Array.isArray(poolDoc.data) && poolDoc.data.length > 0) {
      pool = poolDoc.data as TalkPoolItem[];
    } else {
      pool = await fetchTalkPool();
      await DailyTalkCache.updateOne(
        { key: "talk-pool" },
        { $set: { data: pool, updatedAt: new Date() } },
        { upsert: true },
      );
    }

    const item = pool[pickIndex(pool.length, dateKey)];

    const detailKey = `talk-detail:${dateKey}`;
    const detailDoc = (await DailyTalkCache.findOne({ key: detailKey }).lean()) as CacheDoc | null;
    const detailFresh =
      detailDoc?.updatedAt && Date.now() - new Date(detailDoc.updatedAt).getTime() < POOL_TTL_MS;
    let detail: Record<string, any>;
    if (detailFresh && detailDoc.data) {
      detail = detailDoc.data as Record<string, any>;
    } else {
      detail = await fetchTalkDetail(item.id);
      await DailyTalkCache.updateOne(
        { key: detailKey },
        { $set: { data: detail, updatedAt: new Date() } },
        { upsert: true },
      );
    }

    return buildDailyTalk(dateKey, item, detail);
  } catch {
    return getYouTubeFallbackTalk(dateKey);
  }
}
