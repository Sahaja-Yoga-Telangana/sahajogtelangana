import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { Bhajan } from "@/models/Bhajan";
import { BHAJAN_BOOKS, ensureSeededBhajans } from "@/data/bhajans";
import {
  indexBhajanDoc,
  searchIndexedBhajans,
  type IndexedBhajan,
  type RawBhajanDoc,
} from "@/lib/bhajanSearch";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedIndex: IndexedBhajan[] | null = null;
let cachedBookCounts: Array<{ _id: string; count: number; lyricsCount: number }> | null = null;
let cachedAt = 0;

function computeBookCountsFromIndex(index: IndexedBhajan[]) {
  const map = new Map<string, { count: number; lyricsCount: number }>();
  for (const entry of index) {
    const key = entry.doc.bookKey;
    const prev = map.get(key) || { count: 0, lyricsCount: 0 };
    prev.count += 1;
    if (entry.doc.hasLyrics) prev.lyricsCount += 1;
    map.set(key, prev);
  }
  return Array.from(map.entries()).map(([key, val]) => ({ _id: key, ...val }));
}

async function getBhajanSearchIndex(): Promise<{
  index: IndexedBhajan[];
  bookCounts: Array<{ _id: string; count: number; lyricsCount: number }>;
}> {
  const now = Date.now();
  if (
    cachedIndex &&
    cachedBookCounts &&
    now - cachedAt < CACHE_TTL_MS &&
    process.env.NODE_ENV !== "test"
  ) {
    return { index: cachedIndex, bookCounts: cachedBookCounts };
  }

  const docs = (await Bhajan.find({})
    .select(
      "songKey bookKey bookName bookShort lang priority title altTitle hasLyrics printedPage pdfPageStart pdfPageEnd groupId order lyrics"
    )
    .sort({ priority: 1, order: 1 })
    .lean()) as unknown as RawBhajanDoc[];

  cachedIndex = docs.map(indexBhajanDoc);
  cachedBookCounts = computeBookCountsFromIndex(cachedIndex);
  cachedAt = now;
  return { index: cachedIndex, bookCounts: cachedBookCounts };
}

function makePreview(lyrics?: string): string {
  if (!lyrics) return "";
  const lines = String(lyrics)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.slice(0, 2).join(" · ").slice(0, 140);
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const mode = searchParams.get("mode")?.trim() || "";
    const rawQuery = searchParams.get("q")?.trim() || "";
    const book = searchParams.get("book")?.trim() || "";
    const hasLyricsParam = searchParams.get("hasLyrics");
    const limitParam = parseInt(searchParams.get("limit") || "50", 10);
    const offsetParam = parseInt(searchParams.get("offset") || "0", 10);

    const limit = Math.min(Math.max(Number.isFinite(limitParam) ? limitParam : 50, 1), 200);
    const offset = Math.max(Number.isFinite(offsetParam) ? offsetParam : 0, 0);

    const hasWarmIndex =
      cachedIndex &&
      cachedBookCounts &&
      Date.now() - cachedAt < CACHE_TTL_MS &&
      process.env.NODE_ENV !== "test";

    if (!hasWarmIndex) {
      await connect();
      await ensureSeededBhajans();
    }

    if (mode === "index") {
      const { index, bookCounts } = await getBhajanSearchIndex();
      const countMap = new Map(
        bookCounts.map((b: any) => [b._id, { total: b.count, lyricsCount: b.lyricsCount }])
      );
      const books = BHAJAN_BOOKS.map((b) => ({
        ...b,
        totalCount: countMap.get(b.key)?.total ?? b.totalCount,
        lyricsCount: countMap.get(b.key)?.lyricsCount ?? 0,
      }));
      const catalogItems = index.map(({ doc: b, defaultPreview }) => ({
        id: b.songKey || String(b._id),
        mongoId: String(b._id),
        songKey: b.songKey,
        bookKey: b.bookKey,
        bookName: b.bookName,
        bookShort: b.bookShort || b.bookName,
        lang: b.lang,
        priority: b.priority,
        order: b.order ?? 0,
        title: b.title,
        altTitle: b.altTitle || "",
        hasLyrics: !!b.hasLyrics,
        lyrics: b.lyrics || "",
        lyricsPreview: defaultPreview,
        printedPage: b.printedPage ?? null,
        pdfPageStart: b.pdfPageStart ?? null,
        pdfPageEnd: b.pdfPageEnd ?? null,
        groupId: b.groupId || null,
      }));

      return NextResponse.json(
        {
          status: 200,
          mode: "index",
          books,
          total: catalogItems.length,
          hasMore: false,
          items: catalogItems,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
          },
        }
      );
    }

    let total = 0;
    let items: any[] = [];

    if (rawQuery) {
      const { index, bookCounts } = await getBhajanSearchIndex();

      const ranked = searchIndexedBhajans(index, rawQuery, {
        book,
        hasLyrics: hasLyricsParam === "true",
      });
      total = ranked.length;
      const sliced = ranked.slice(offset, offset + limit);

      items = sliced.map(({ doc: b, matchedLine }) => ({
        id: b.songKey || String(b._id),
        mongoId: String(b._id),
        songKey: b.songKey,
        bookKey: b.bookKey,
        bookName: b.bookName,
        bookShort: b.bookShort || b.bookName,
        lang: b.lang,
        priority: b.priority,
        title: b.title,
        altTitle: b.altTitle || "",
        hasLyrics: !!b.hasLyrics,
        lyricsPreview: matchedLine || makePreview(b.lyrics),
        printedPage: b.printedPage ?? null,
        pdfPageStart: b.pdfPageStart ?? null,
        pdfPageEnd: b.pdfPageEnd ?? null,
        groupId: b.groupId || null,
      }));

      const countMap = new Map(
        bookCounts.map((b: any) => [b._id, { total: b.count, lyricsCount: b.lyricsCount }])
      );
      const books = BHAJAN_BOOKS.map((b) => ({
        ...b,
        totalCount: countMap.get(b.key)?.total ?? b.totalCount,
        lyricsCount: countMap.get(b.key)?.lyricsCount ?? 0,
      }));

      return NextResponse.json(
        {
          status: 200,
          books,
          total,
          offset,
          limit,
          hasMore: offset + items.length < total,
          items,
        },
        {
          status: 200,
          headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
        }
      );
    }

    const filter: Record<string, any> = {};
    if (book && book !== "all") {
      filter.bookKey = book;
    }
    if (hasLyricsParam === "true") {
      filter.hasLyrics = true;
    }

    const bookCountsPromise = cachedBookCounts && Date.now() - cachedAt < CACHE_TTL_MS && process.env.NODE_ENV !== "test"
      ? Promise.resolve(cachedBookCounts)
      : Bhajan.aggregate([
          {
            $group: {
              _id: "$bookKey",
              count: { $sum: 1 },
              lyricsCount: { $sum: { $cond: ["$hasLyrics", 1, 0] } },
            },
          },
        ]);

    const [docCount, rawItems, bookCounts] = await Promise.all([
      Bhajan.countDocuments(filter),
      Bhajan.find(filter)
        .select(
          "songKey bookKey bookName bookShort lang priority title altTitle hasLyrics printedPage pdfPageStart pdfPageEnd groupId order lyrics"
        )
        .sort({ priority: 1, order: 1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      bookCountsPromise,
    ]);

    total = docCount;
    const countMap = new Map(
      bookCounts.map((b: any) => [b._id, { total: b.count, lyricsCount: b.lyricsCount }])
    );

    items = (rawItems as any[]).map((b) => ({
      id: b.songKey || String(b._id),
      mongoId: String(b._id),
      songKey: b.songKey,
      bookKey: b.bookKey,
      bookName: b.bookName,
      bookShort: b.bookShort || b.bookName,
      lang: b.lang,
      priority: b.priority,
      title: b.title,
      altTitle: b.altTitle || "",
      hasLyrics: !!b.hasLyrics,
      lyricsPreview: makePreview(b.lyrics),
      printedPage: b.printedPage ?? null,
      pdfPageStart: b.pdfPageStart ?? null,
      pdfPageEnd: b.pdfPageEnd ?? null,
      groupId: b.groupId || null,
    }));

    const books = BHAJAN_BOOKS.map((b) => ({
      ...b,
      totalCount: countMap.get(b.key)?.total ?? b.totalCount,
      lyricsCount: countMap.get(b.key)?.lyricsCount ?? 0,
    }));

    return NextResponse.json(
      {
        status: 200,
        books,
        total,
        offset,
        limit,
        hasMore: offset + items.length < total,
        items,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching bhajans:", error);
    return NextResponse.json(
      { status: 500, error: "Failed to fetch bhajans" },
      { status: 500 }
    );
  }
}
