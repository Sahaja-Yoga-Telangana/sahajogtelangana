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
let cachedCount = -1;
let cachedAt = 0;

async function getBhajanSearchIndex(): Promise<IndexedBhajan[]> {
  const count = await Bhajan.countDocuments();
  const now = Date.now();
  if (
    cachedIndex &&
    cachedCount === count &&
    now - cachedAt < CACHE_TTL_MS &&
    process.env.NODE_ENV !== "test"
  ) {
    return cachedIndex;
  }

  const docs = (await Bhajan.find({})
    .select(
      "songKey bookKey bookName bookShort lang priority title altTitle hasLyrics printedPage pdfPageStart pdfPageEnd groupId order lyrics"
    )
    .sort({ priority: 1, order: 1 })
    .lean()) as unknown as RawBhajanDoc[];

  cachedIndex = docs.map(indexBhajanDoc);
  cachedCount = count;
  cachedAt = now;
  return cachedIndex;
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
    await connect();
    await ensureSeededBhajans();

    const { searchParams } = request.nextUrl;
    const rawQuery = searchParams.get("q")?.trim() || "";
    const book = searchParams.get("book")?.trim() || "";
    const hasLyricsParam = searchParams.get("hasLyrics");
    const limitParam = parseInt(searchParams.get("limit") || "50", 10);
    const offsetParam = parseInt(searchParams.get("offset") || "0", 10);

    const limit = Math.min(Math.max(Number.isFinite(limitParam) ? limitParam : 50, 1), 200);
    const offset = Math.max(Number.isFinite(offsetParam) ? offsetParam : 0, 0);

    let total = 0;
    let items: any[] = [];

    const bookCountsPromise = Bhajan.aggregate([
      {
        $group: {
          _id: "$bookKey",
          count: { $sum: 1 },
          lyricsCount: { $sum: { $cond: ["$hasLyrics", 1, 0] } },
        },
      },
    ]);

    if (rawQuery) {
      const [index, bookCounts] = await Promise.all([
        getBhajanSearchIndex(),
        bookCountsPromise,
      ]);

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
          headers: { "Cache-Control": "no-store" },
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
