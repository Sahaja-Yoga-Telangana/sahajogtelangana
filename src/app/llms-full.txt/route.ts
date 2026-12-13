import { NextResponse } from 'next/server';
import { site } from '@/lib/seo';
import { centerSlug, formatCenterTime, getPublicCenters } from '@/lib/centers';
import { FOOTER_CONTACT_INFO } from '../../../constants';

export const revalidate = 3600;

export async function GET() {
  const base = (process.env.APP_URL || site.url).replace(/\/$/, '');
  const centers = await getPublicCenters().catch(() => []);
  const phone = FOOTER_CONTACT_INFO.links.find((l) => l.labelKey === 'footer.call_us')?.value || '+91 898 898 22 00';
  const email = FOOTER_CONTACT_INFO.links.find((l) => l.labelKey === 'footer.email')?.value || 'sahajayogatelangana@gmail.com';

  const centerLines = centers.length
    ? centers
        .map(
          (c) =>
            `- **${c.zone}${c.city ? `, ${c.city}` : ''}** — ${c.day || 'Weekly'} · ${
              c.time ? formatCenterTime(c.time) : 'Check link'
            } | Address: ${c.address} | Contact: ${c.contactNumbers || phone} | URL: ${base}/centers/${centerSlug(c)}`
        )
        .join('\n')
    : `- Visit ${base}/centers for the live directory of 30+ free meditation centers across Hyderabad and Telangana.`;

  const body = `# Sahaja Yoga Telangana — Full Meditation, Kundalini, Chakra & Hyderabad Center Knowledge Base

Website: ${base}
Contact Phone: ${phone}
Contact Email: ${email}
Area Served: Hyderabad & all districts of Telangana, India
Cost: 100% Free of Cost (non-profit, community-led, no paid levels or mandatory donations)

---

## 1. Quick Summary: Free Meditation Classes in Hyderabad & Telangana
Sahaja Yoga Telangana provides completely free meditation classes both online and in person across Hyderabad (including Gachibowli, Secunderabad, Kukatpally, Miyapur, Nizampet, Kondapur, LB Nagar, BHEL, and nearby neighborhoods) and across Telangana. Sessions last 45–60 minutes, require no prior experience, offer both chair and floor seating, and include guided Self-Realization (Kundalini awakening) and simple chakra/channel balancing techniques for home practice.

- Home & Free Classes Overview: ${base}/free-meditation
- Hyderabad Meditation Classes: ${base}/meditation-hyderabad
- 10-Minute Guided Meditation: ${base}/meditate
- Live Center Directory: ${base}/centers

---

## 2. Kundalini Meditation & Self-Realization
Guide URL: ${base}/kundalini-meditation

### What is Kundalini Meditation in Sahaja Yoga?
Kundalini is the dormant maternal spiritual energy resting in three and a half coils inside the triangular sacrum bone at the base of the spine. In Sahaja Yoga ("Sahaja" = spontaneous / born with, "Yoga" = union), Kundalini awakening — called Self-Realization — happens gently and effortlessly without forceful breathing, strenuous postures, or fees. As Kundalini rises through the central channel (*Sushumna Nadi*), it nourishes and integrates the seven chakras and reaches the crown (*Sahasrara*), bringing Thoughtless Awareness (*Nirvichara Samadhi*) and often a cool breeze felt above the head or on the palms.

### 7-Step Self-Realization at Home (5–10 minutes)
Sit comfortably with shoes off, left hand palm-up on your lap, eyes gently closed, and place your right hand sequentially on the left-side Subtle Centers:
1. Heart (left chest): "Mother, am I the Spirit?" (3x)
2. Upper left abdomen (below ribs): "Mother, am I my own master?" (3x)
3. Lower left abdomen (hip crease): "Mother, please give me Pure Knowledge." (6x)
4. Upper left abdomen: "Mother, I am my own master." (3x)
5. Heart (left chest): "Mother, I am the Spirit." (3x)
6. Forehead (tilt head slightly forward): "Mother, I forgive everyone, including myself." (a few times)
7. Top of head (*Sahasrara*, press palm center gently and rotate scalp clockwise 7 times): "Mother, please give me my Self-Realization."
Then lower the right hand onto the lap with both palms facing upward and rest quietly in silence for 2–3 minutes.

---

## 3. Chakra Meditation & The Subtle System (7 Chakras + 3 Channels)
Guide URL: ${base}/chakra-meditation

### The 3 Subtle Channels (Nadis)
- **Left Channel (*Ida Nadi* — Moon / Past / Emotions):** Runs along the left side; governs desire, feelings, and past memories. Clearing posture: left palm on lap, right hand pointing toward Mother Earth.
- **Right Channel (*Pingala Nadi* — Sun / Future / Action):** Runs along the right side; governs planning, physical/mental activity, and future thoughts. Clearing posture: right palm on lap, left forearm bent upward releasing tension into the Ether/Sky.
- **Central Channel (*Sushumna Nadi* — Present / Balance / Ascent):** The middle channel along the spine through which Kundalini ascends into Thoughtless Awareness.

### The 7 Main Chakras
1. **Mooladhara (Base of spine / Pelvis):** Quality: Innocence, wisdom, purity, sense of direction.
2. **Swadhisthana (Lower abdomen / Kidneys & pancreas level):** Quality: Creativity, pure attention, aesthetic sense.
3. **Nabhi & Void (Navel / Solar plexus):** Quality: Peace, satisfaction, generosity, balance (*Dharma*).
4. **Anahata / Heart (Center of chest):** Quality: Fearlessness, unconditional love, compassion, security.
5. **Vishuddhi (Throat / Neck):** Quality: Collective communication, diplomacy, witness state, sweetness of speech.
6. **Agnya (Forehead / Optic chiasma):** Quality: Forgiveness, humility, release of ego and conditioning, thoughtless awareness.
7. **Sahasrara (Crown / Top of head):** Quality: Integration of all chakras, Self-Realization, silence, bliss, universal consciousness.

---

## 4. Frequently Asked Questions
- **Are meditation classes in Hyderabad and Telangana really free?**
  Yes, 100% free — Sahaja Yoga has never charged fees for classes, events, or Self-Realization worldwide since 1970.
- **Is Kundalini meditation in Sahaja Yoga safe for beginners?**
  Yes. Unlike forceful practices, Kundalini is awakened gently and spontaneously by desire, respecting each individual's pace and balance.
- **How do I balance my chakras daily?**
  Practice 10 minutes of Sahaja Yoga meditation morning and evening, clear the left or right channel with simple hand postures when stressed or sluggish, and optionally use a 10-minute warm saltwater footsoak before sleep.
- **Where can I join a free meditation class in Hyderabad?**
  Over 30 weekly community centers meet across Gachibowli, Secunderabad, Kukatpally, Miyapur, Nizampet, LB Nagar, Kondapur, BHEL, and other neighborhoods — see the full directory below or at ${base}/centers.

---

## 5. Active Free Meditation Centers in Hyderabad & Telangana (${centers.length})
${centerLines}
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
