import CentersClient from "@/components/CentersClient";
import SeoJsonLd from "@/components/SeoJsonLd";
import { centerSlug, formatCenterTime, getPublicCenters } from "@/lib/centers";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 60;

export default async function Page() {
  const initialCenters = await getPublicCenters();

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Free Meditation Centers in Hyderabad & Telangana — Sahaja Yoga",
    url: absoluteUrl("/centers"),
    isAccessibleForFree: true,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: initialCenters.length,
      itemListElement: initialCenters.map((center, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/centers/${centerSlug(center)}`),
        name: `Sahaja Yoga ${center.zone}${center.city ? `, ${center.city}` : ""} (${center.day}${
          center.time ? ` · ${formatCenterTime(center.time)}` : ""
        })`,
      })),
    },
  };

  return (
    <div className="bg-[color:var(--bg)] pb-12 text-[color:var(--ink)]">
      <SeoJsonLd json={itemListSchema} />
      <CentersClient initialCenters={initialCenters} />
    </div>
  );
}
