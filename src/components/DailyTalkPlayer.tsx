'use client';

import { useState } from 'react';
import { FiPlay } from 'react-icons/fi';

type DailyTalkPlayerProps = {
  embedUrl: string;
  youtubeId?: string | null;
  title: string;
  meta?: string;
};

export default function DailyTalkPlayer({ embedUrl, youtubeId, title, meta }: DailyTalkPlayerProps) {
  const [playing, setPlaying] = useState(false);

  if (!youtubeId || playing) {
    const activeSrc =
      playing && youtubeId
        ? `${embedUrl}${embedUrl.includes('?') ? '&' : '?'}autoplay=1`
        : embedUrl;

    return (
      <div className="relative z-0 overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
        <div className="aspect-video w-full">
          <iframe
            src={activeSrc}
            title={title}
            className="h-full w-full"
            loading="lazy"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play ${title}`}
      className="group relative block w-full overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-3)] text-left shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--focus)]"
    >
      <div className="relative aspect-video w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          loading="lazy"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(24,18,12,0.14)_0%,rgba(24,18,12,0.58)_100%)] transition-opacity duration-300 group-hover:opacity-90"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[color:var(--surface)] text-[color:var(--primary)] shadow-panel transition-transform duration-300 group-hover:scale-105 sm:h-20 sm:w-20">
            <FiPlay className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
          </span>
          {meta ? (
            <span className="mt-4 rounded-full bg-black/45 px-3.5 py-1 text-xs font-medium tracking-wide text-white backdrop-blur-sm">
              {meta}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}
