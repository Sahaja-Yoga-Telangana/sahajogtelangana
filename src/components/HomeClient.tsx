import Link from "next/link";
import { FiSearch, FiStar } from "react-icons/fi";
import Hero from "@/components/Hero";
import Camp from "@/components/Camp";
import Guide from "@/components/Guide";
import Features from "@/components/Features";
import IntroButton from "@/components/IntroButton";
import VirtualTour from "@/components/VirtualTour";
import ContactUs from "@/components/ContactUs";
import LocalSeoSection from "@/components/LocalSeoSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import Marquee from "@/components/motion/Marquee";

const PEACE_WORDS = ['peace', 'silence', 'balance', 'stillness', 'love', 'awareness', 'grace', 'union'];

type TestimonialCard = {
  _id: string;
  name: string;
  city?: string;
  yearsInSahajaYoga?: string;
  experience: string;
};

export default function HomeClient({
  testimonials,
  isLoggedIn,
}: {
  testimonials: TestimonialCard[];
  isLoggedIn: boolean;
}) {
  return (
    <div className="bg-[color:var(--bg)]">
      <Hero />
      {isLoggedIn ? (
        <section className="mx-auto max-w-6xl px-4 pt-6 md:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[color:var(--accent-200)] text-[color:var(--primary-600)]">
                <FiStar className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-base font-bold text-[color:var(--ink)]">
                  Connect with Yuva Shakti
                </p>
                <p className="text-xs text-[color:var(--muted)]">
                  Find yuvas by city, skill and language, or complete your Yuva Shakti Profile.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/yuva-shakti"
                className="admin-btn-secondary inline-flex items-center gap-1.5 !py-2 text-xs font-semibold"
              >
                <FiSearch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Find Yuva Shakti</span>
              </Link>
              <Link
                href="/profile/yuva-shakti"
                className="admin-btn-primary inline-flex items-center !py-2 text-xs font-semibold"
              >
                Yuva Shakti Profile
              </Link>
            </div>
          </div>
        </section>
      ) : null}
      <hr/>
      <LocalSeoSection />
      <VirtualTour />
      <IntroButton />
      <TestimonialsSection testimonials={testimonials} isLoggedIn={isLoggedIn} />
      <Marquee
        items={PEACE_WORDS.map((word) => (
          <span key={word} className="flex items-center gap-10">
            <span className="font-display text-[clamp(28px,3vw,38px)] italic text-[color:var(--border-strong)]">
              {word}
            </span>
            <span className="h-2 w-2 rotate-45 bg-[color:color-mix(in_srgb,var(--accent)_50%,transparent)]" aria-hidden />
          </span>
        ))}
        speed="40s"
      />
      <Camp />
      <Guide />
      <Features />
      <ContactUs />
    </div>
  );
}
