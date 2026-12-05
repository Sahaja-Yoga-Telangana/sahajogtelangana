'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { FiExternalLink, FiX } from 'react-icons/fi';
import { PublicYuvaProfile } from '@/lib/yuva';
import YuvaProfileDetail from './YuvaProfileDetail';

export default function YuvaDetailSheet({
  profile,
  isPreview = false,
  onClose,
}: {
  profile: Partial<PublicYuvaProfile> | null;
  isPreview?: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!profile) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [profile, onClose]);

  if (!profile) return null;

  return (
    <div
      className="fixed inset-0 z-[60]"
      role="dialog"
      aria-modal="true"
      aria-label={profile.fullName || 'Yuva profile'}
    >
      <div
        className="absolute inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-2xl lg:inset-y-0 lg:left-auto lg:right-0 lg:max-h-none lg:w-[440px] lg:rounded-none lg:rounded-l-[32px]">
        <YuvaProfileDetail
          profile={profile}
          isPreview={isPreview}
          headerAction={
            <div className="absolute right-3 top-3 flex items-center gap-2">
              {!isPreview && profile.username ? (
                <Link
                  href={`/yuva-shakti/${encodeURIComponent(profile.username)}`}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-white/90 px-3 text-xs font-semibold text-[color:var(--ink)] shadow-sm transition hover:bg-white"
                  title="Open profile page"
                >
                  <FiExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open</span>
                </Link>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[color:var(--ink)] shadow-sm transition hover:bg-white"
              >
                <FiX className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          }
        />
      </div>
    </div>
  );
}
