import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { Bhajan } from "@/models/Bhajan";
import {
  BHAJAN_BOOKS,
  buildQueryTokens,
  ensureSeededBhajans,
} from "@/data/bhajans";

export const dynamic = "force-dynamic";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

    const filter: Record<string, any> = {};
    if (book && book !== "all") {
      filter.bookKey = book;
    }
    if (hasLyricsParam === "true") {
      filter.hasLyrics = true;
    }

    if (rawQuery) {
      const isPageNum = /^\d{1,4}$/.test(rawQuery);
      const tokens = buildQueryTokens(rawQuery);
      const tokenConditions = rawQuery
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => {
          const perWord = buildQueryTokens(word);
          const rxList = perWord.map((t) => new RegExp(escapeRegex(t), "i"));
          if (rxList.length === 0) return { searchText: new RegExp(escapeRegex(word), "i") };
          return {
            $or: rxList.flatMap((rx) => [
              { title: rx },
              { altTitle: rx },
              { searchText: rx },
            ]),
          };
        });

      if (isPageNum) {
        const pageNum = parseInt(rawQuery, 10);
        filter.$or = [
          { printedPage: pageNum },
          ...(tokens.length > 0 ? [{ $and: tokenConditions }] : []),
        ];
      } else if (tokenConditions.length > 0) {
        filter.$and = tokenConditions;
      }
    }

    const [total, rawItems, bookCounts] = await Promise.all([
      Bhajan.countDocuments(filter),
      Bhajan.find(filter)
        .select(
          "songKey bookKey bookName bookShort lang priority title altTitle hasLyrics printedPage pdfPageStart pdfPageEnd groupId order lyrics"
        )
        .sort({ priority: 1, order: 1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      Bhajan.aggregate([
        { $group: { _id: "$bookKey", count: { $sum: 1 }, lyricsCount: { $sum: { $cond: ["$hasLyrics", 1, 0] } } } },
      ]),
    ]);

    const countMap = new Map(
      bookCounts.map((b: any) => [b._id, { total: b.count, lyricsCount: b.lyricsCount }])
    );

    const items = (rawItems as any[]).map((b) => ({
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
