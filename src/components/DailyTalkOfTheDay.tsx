import { FiExternalLink } from 'react-icons/fi';
import { getDailyTalk } from '@/lib/dailyTalk';
import DailyTalkPlayer from '@/components/DailyTalkPlayer';

function resolveEmbedInfo(talk: { youtubeUrl?: string | null; soundcloudUrl: string | null; vimeoUrl: string | null }): {
  embedUrl: string | null;
  youtubeId: string | null;
} {
  if (talk.youtubeUrl) {
    const m = talk.youtubeUrl.match(/(?:v=|\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (m) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`,
        youtubeId: m[1],
      };
    }
  }
  return {
    embedUrl: talk.soundcloudUrl ?? talk.vimeoUrl,
    youtubeId: null,
  };
}

export default async function DailyTalkOfTheDay({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  let talk;
  try {
    talk = await getDailyTalk();
  } catch (error) {
    console.error('[DailyTalkOfTheDay] failed to load talk', error);
    return null;
  }

  const { embedUrl, youtubeId } = resolveEmbedInfo(talk.talk);
  if (!embedUrl) return null;

  const meta = [talk.talk.date, talk.talk.country, talk.talk.durationMinutes ? `${talk.talk.durationMinutes} min` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <section id="talk" className="scroll-mt-24 border-t border-[color:var(--border)] bg-[color:var(--surface-2)] py-12 sm:py-16">
      <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
        <div className="max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-3 font-display text-[clamp(24px,2.8vw,32px)] leading-[1.2] tracking-[-0.01em] text-[color:var(--ink)]">
            {title}
          </h2>
          <p className="mt-3 text-[15.5px] leading-[1.75] text-[color:var(--muted)]">{description}</p>
        </div>

        <div className="mt-7">
          <DailyTalkPlayer
            embedUrl={embedUrl}
            youtubeId={youtubeId}
            title={talk.talk.title}
            meta={meta || undefined}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-medium leading-7 text-[color:var(--ink)] md:text-xl">{talk.talk.title}</h3>
            <p className="mt-0.5 text-sm text-[color:var(--muted)]">{meta}</p>
          </div>
          <a
            href={talk.talk.webUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <span>Full talk</span>
            <FiExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
