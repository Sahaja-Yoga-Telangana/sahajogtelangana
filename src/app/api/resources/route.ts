import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { Resource } from "@/models/Resource";
import {
  PROPAGATION_CATEGORIES,
  ResourceCategory,
  ensureSeededResources,
} from "@/data/resources";

export const dynamic = "force-dynamic";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  try {
    await connect();
    await ensureSeededResources();

    const { searchParams } = request.nextUrl;
    const categoryId = searchParams.get("category")?.trim() || "";
    const queryText = searchParams.get("q")?.trim() || "";
    const typeFilter = searchParams.get("type")?.trim() || "";

    const filter: Record<string, any> = { isActive: true };
    if (categoryId) filter.category = categoryId;
    if (typeFilter) filter.type = typeFilter;
    if (queryText) {
      const rx = new RegExp(escapeRegex(queryText), "i");
      filter.$or = [
        { title: rx },
        { description: rx },
        { language: rx },
        { tags: rx },
      ];
    }

    const docs = await Resource.find(filter)
      .sort({ order: 1, createdAt: 1 })
      .lean();

    const groupedMap = new Map<string, any[]>();
    for (const d of docs as any[]) {
      const cat = d.category || "books-works";
      if (!groupedMap.has(cat)) groupedMap.set(cat, []);
      groupedMap.get(cat)!.push({
        id: String(d._id),
        slug: d.slug,
        driveId: d.driveId || undefined,
        title: d.title,
        description: d.description || "",
        url: d.url,
        downloadUrl: d.downloadUrl || "",
        type: d.type,
        fileSize: d.fileSize || undefined,
        fileSizeBytes: d.fileSizeBytes || undefined,
        language: d.language || "English",
        tags: Array.isArray(d.tags) ? d.tags : [],
        category: cat,
      });
    }

    const categories: ResourceCategory[] = [];
    for (const meta of PROPAGATION_CATEGORIES) {
      if (categoryId && meta.id !== categoryId) continue;
      const items = groupedMap.get(meta.id) || [];
      if (queryText && items.length === 0) continue;
      categories.push({ ...meta, items });
      groupedMap.delete(meta.id);
    }

    // Any extra custom categories added by Admin
    for (const [customCatId, items] of Array.from(groupedMap.entries())) {
      if (items.length === 0) continue;
      categories.push({
        id: customCatId,
        title: customCatId
          .replace(/-/g, " ")
          .replace(/\b\w/g, (c: string) => c.toUpperCase()),
        subtitle: "Additional community resources",
        icon: "folder-outline",
        items,
      });
    }

    return NextResponse.json(
      {
        status: 200,
        message: "Resources fetched successfully",
        totalCount: docs.length,
        data: categories,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching resources:", error);
    return NextResponse.json(
      { status: 500, error: "Failed to fetch resources" },
      { status: 500 }
    );
  }
}
