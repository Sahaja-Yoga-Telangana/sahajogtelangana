import fs from "fs";
import path from "path";
import { Resource } from "@/models/Resource";

export type ResourceItemType =
  | "pdf"
  | "video"
  | "image"
  | "doc"
  | "presentation"
  | "link"
  | "drive-folder";

export type ResourceItem = {
  id: string;
  slug?: string;
  driveId?: string;
  title: string;
  description?: string;
  url: string;
  downloadUrl?: string;
  type: ResourceItemType;
  fileSize?: string;
  fileSizeBytes?: number;
  language?: string;
  tags?: string[];
  category?: string;
};

export type ResourceCategory = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  items: ResourceItem[];
};

export const PROPAGATION_CATEGORIES: ResourceCategory[] = [
  {
    id: "introduction-seekers",
    title: "Introduction & Seekers",
    subtitle: "Introductory booklets, videos & guides for new seekers",
    icon: "book-outline",
    items: [],
  },
  {
    id: "books-works",
    title: "Books & Spiritual Works",
    subtitle: "Literature on chakras, Sahaja philosophy & Shri Mataji's works",
    icon: "library-outline",
    items: [],
  },
  {
    id: "treatments-health",
    title: "Treatments & Subtle System",
    subtitle: "Foot soak, balancing techniques & subtle body remedies",
    icon: "medkit-outline",
    items: [],
  },
  {
    id: "puja-mantras-navaratri",
    title: "Puja, Mantras & Navaratri",
    subtitle: "Mantra books, Devi Mahatmyam, kavach & Navaratri discourses",
    icon: "flower-outline",
    items: [],
  },
  {
    id: "bhajans-prayers",
    title: "Prayer Books & Music",
    subtitle: "Songbooks, collective prayer collections & music articles",
    icon: "musical-notes-outline",
    items: [],
  },
  {
    id: "children-family",
    title: "Children & Family",
    subtitle: "Bedtime stories, coloring books & parenting guides",
    icon: "happy-outline",
    items: [],
  },
  {
    id: "testimonials-letters",
    title: "Testimonials & Letters",
    subtitle: "Academic, police, ministry & institutional appreciation records",
    icon: "ribbon-outline",
    items: [],
  },
  {
    id: "permissions-outreach",
    title: "Permission Letters & Drafts",
    subtitle: "Ready templates for schools, colleges & institutions",
    icon: "document-text-outline",
    items: [],
  },
  {
    id: "exhibitions-presentations",
    title: "Exhibitions, Posters & PPTs",
    subtitle: "Charts, program schedules, slides & NSYS branding assets",
    icon: "easel-outline",
    items: [],
  },
];

let seedPromise: Promise<void> | null = null;

export async function ensureSeededResources(): Promise<void> {
  const existing = await Resource.countDocuments();
  if (existing > 0) return;

  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const recheck = await Resource.countDocuments();
        if (recheck > 0) return;
        const seedPath = path.join(process.cwd(), "src/data/resources-seed.json");
        if (!fs.existsSync(seedPath)) return;
        const raw = JSON.parse(fs.readFileSync(seedPath, "utf8"));
        if (Array.isArray(raw) && raw.length > 0) {
          await Resource.insertMany(raw, { ordered: false }).catch(() => {});
        }
      } finally {
        seedPromise = null;
      }
    })();
  }
  await seedPromise;
}
