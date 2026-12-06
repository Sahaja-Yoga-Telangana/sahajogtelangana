import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { Bhajan } from "@/models/Bhajan";
import { ensureSeededBhajans } from "@/data/bhajans";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    await connect();
    await ensureSeededBhajans();

    const idParam = decodeURIComponent(context.params.id || "").trim();
    if (!idParam) {
      return NextResponse.json({ error: "Missing bhajan id" }, { status: 400 });
    }

    const query: Record<string, any> = mongoose.Types.ObjectId.isValid(idParam)
      ? { $or: [{ _id: idParam }, { songKey: idParam }] }
      : { songKey: idParam };

    const doc: any = await Bhajan.findOne(query).lean();
    if (!doc) {
      return NextResponse.json({ error: "Bhajan not found" }, { status: 404 });
    }

    let relatedVersions: any[] = [];
    if (doc.groupId) {
      const peers: any[] = await Bhajan.find({
        groupId: doc.groupId,
        songKey: { $ne: doc.songKey },
      })
        .sort({ priority: 1, order: 1 })
        .lean();
      relatedVersions = peers.map((p) => ({
        id: p.songKey,
        songKey: p.songKey,
        bookKey: p.bookKey,
        bookName: p.bookName,
        bookShort: p.bookShort || p.bookName,
        lang: p.lang,
        title: p.title,
        altTitle: p.altTitle || "",
        lyrics: p.lyrics || "",
        hasLyrics: !!p.hasLyrics,
        printedPage: p.printedPage ?? null,
        pdfPageStart: p.pdfPageStart ?? null,
        pdfPageEnd: p.pdfPageEnd ?? null,
      }));
    }

    return NextResponse.json(
      {
        status: 200,
        bhajan: {
          id: doc.songKey,
          mongoId: String(doc._id),
          songKey: doc.songKey,
          bookKey: doc.bookKey,
          bookName: doc.bookName,
          bookShort: doc.bookShort || doc.bookName,
          lang: doc.lang,
          title: doc.title,
          altTitle: doc.altTitle || "",
          lyrics: doc.lyrics || "",
          hasLyrics: !!doc.hasLyrics,
          printedPage: doc.printedPage ?? null,
          pdfPageStart: doc.pdfPageStart ?? null,
          pdfPageEnd: doc.pdfPageEnd ?? null,
          groupId: doc.groupId || null,
        },
        relatedVersions,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching bhajan detail:", error);
    return NextResponse.json(
      { status: 500, error: "Failed to fetch bhajan" },
      { status: 500 }
    );
  }
}
