import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getRequiredSession } from "@/lib/auth";
import { User } from "@/models/User";
import { Resource } from "@/models/Resource";
import { PROPAGATION_CATEGORIES, ensureSeededResources } from "@/data/resources";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getRequiredSession();
  if (!session?.user?.email) return null;
  const dbUser: any = await User.findOne({
    email: exactEmailMatch(session.user.email),
  })
    .select("role")
    .lean();
  if (!dbUser || dbUser.role !== "Admin") return null;
  return session;
}

export async function GET() {
  try {
    await connect();
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    await ensureSeededResources();

    const items = await Resource.find({ isActive: true })
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        status: 200,
        categories: PROPAGATION_CATEGORIES.map((c) => ({
          id: c.id,
          title: c.title,
          subtitle: c.subtitle,
          icon: c.icon,
        })),
        items: (items as any[]).map((d) => ({
          id: String(d._id),
          slug: d.slug,
          driveId: d.driveId || undefined,
          category: d.category,
          title: d.title,
          description: d.description || "",
          url: d.url,
          downloadUrl: d.downloadUrl || "",
          type: d.type,
          fileSize: d.fileSize || undefined,
          language: d.language || "English",
          tags: d.tags || [],
          sourceFolder: d.sourceFolder || "admin",
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error listing admin resources:", error);
    return NextResponse.json(
      { error: "Failed to list resources" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connect();
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const title = String(body?.title || "").trim();
    const url = String(body?.url || "").trim();
    const category = String(body?.category || "").trim() || "books-works";
    const description = String(body?.description || "").trim();
    const type = String(body?.type || "pdf").trim();
    const fileSize = body?.fileSize ? String(body.fileSize).trim() : undefined;
    const language = String(body?.language || "English").trim();

    if (!title || !url) {
      return NextResponse.json(
        { error: "Title and URL are required." },
        { status: 400 }
      );
    }

    const driveMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    const driveId = driveMatch ? driveMatch[1] : undefined;
    const slug = `admin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const created: any = await Resource.create({
      slug,
      driveId,
      category,
      title,
      description,
      url,
      downloadUrl: driveId
        ? `https://drive.google.com/uc?export=download&id=${driveId}`
        : "",
      type,
      fileSize,
      language,
      tags: [category, type, language.toLowerCase()],
      sourceFolder: "admin",
      order: 0,
      isActive: true,
    });

    return NextResponse.json(
      {
        status: 201,
        message: "Resource added",
        item: {
          id: String(created._id),
          slug: created.slug,
          category: created.category,
          title: created.title,
          description: created.description,
          url: created.url,
          type: created.type,
          fileSize: created.fileSize,
          language: created.language,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error adding resource:", error);
    return NextResponse.json(
      { error: "Failed to add resource" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await connect();
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    let id = request.nextUrl.searchParams.get("id")?.trim() || "";
    if (!id) {
      try {
        const body = await request.json();
        id = String(body?.id || "").trim();
      } catch {
        // ignore empty body
      }
    }

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid resource id required" }, { status: 400 });
    }

    const updated = await Resource.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Resource removed" });
  } catch (error) {
    console.error("Error removing resource:", error);
    return NextResponse.json(
      { error: "Failed to remove resource" },
      { status: 500 }
    );
  }
}
