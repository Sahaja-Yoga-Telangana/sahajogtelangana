'use client';

import { FiMapPin, FiMessageCircle } from 'react-icons/fi';
import { PublicYuvaProfile } from '@/lib/yuva';
import YuvaAvatar from './YuvaAvatar';

export function YuvaCardSkeleton() {
  return (
    <div className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-sm animate-pulse">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 shrink-0 rounded-full bg-[color:var(--surface-2)]" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-2/3 rounded-full bg-[color:var(--surface-2)]" />
          <div className="h-3 w-1/2 rounded-full bg-[color:var(--surface-2)]" />
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-6 w-16 rounded-full bg-[color:var(--surface-2)]" />
        <div className="h-6 w-20 rounded-full bg-[color:var(--surface-2)]" />
      </div>
    </div>
  );
}

export default function YuvaCard({
  profile,
  onClick,
}: {
  profile: Partial<PublicYuvaProfile>;
  onClick?: () => void;
}) {
  const skills = (profile.skills || []).slice(0, 3);
  const languages = (profile.languages || []).slice(0, 2);
  const locationText = profile.city || 'City not added';
  const centerSubtitle = profile.center ? ` · ${profile.center}` : '';
  const roleSubtitle = profile.studyingOrProfession ? ` · ${profile.studyingOrProfession}` : '';

  const content = (
    <>
      <div className="flex items-center gap-3">
        <YuvaAvatar name={profile.fullName} avatarUrl={profile.avatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-[color:var(--ink)]">
            {profile.fullName || 'Yuva Sadhak'}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[color:var(--muted)]">
            <FiMapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {locationText}
              {centerSubtitle}
              {roleSubtitle}
            </span>
          </p>
          {profile.educationOrInstitution ? (
            <p className="mt-0.5 truncate text-xs text-[color:var(--muted)]">
              {profile.educationOrInstitution}
            </p>
          ) : null}
        </div>
      </div>

      {skills.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center rounded-full border border-[color:var(--accent)] bg-[color:var(--accent-200)] px-2.5 py-0.5 text-xs font-semibold text-[color:var(--primary-600)]"
            >
              {skill}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[color:var(--muted)]">
        <span className="flex items-center gap-1 truncate">
          <FiMessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {languages.length > 0 ? languages.join(', ') : 'Languages not added'}
          </span>
        </span>
        {onClick ? (
          <span className="shrink-0 font-medium text-[color:var(--primary-600)] underline">
            View profile
          </span>
        ) : null}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-sm">
      {content}
    </div>
  );
}
