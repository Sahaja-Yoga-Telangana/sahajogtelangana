'use client';

import { FiLock, FiMapPin } from 'react-icons/fi';
import { PublicYuvaProfile } from '@/lib/yuva';
import YuvaAvatar from './YuvaAvatar';

function ChipGroup({
  title,
  items,
  highlighted = false,
}: {
  title: string;
  items?: string[];
  highlighted?: boolean;
}) {
  if (!items || items.length === 0) return null;

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
        {title}
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={item}
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${
              highlighted
                ? 'border-[color:var(--accent)] bg-[color:var(--accent-200)] font-semibold text-[color:var(--primary-600)]'
                : 'border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--ink)]'
            }`}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function YuvaProfileDetail({
  profile,
  isPreview = false,
  headerAction,
}: {
  profile: Partial<PublicYuvaProfile>;
  isPreview?: boolean;
  headerAction?: React.ReactNode;
}) {
  const skills = profile.skills || [];

  return (
    <div>
      <div
        className="relative h-24 rounded-t-[28px] lg:rounded-tl-[32px] lg:rounded-tr-none"
        style={{
          background: 'linear-gradient(135deg, var(--primary), var(--accent))',
        }}
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-white/70 pt-2 lg:hidden" />
        {headerAction}
      </div>

      <div className="-mt-10 px-5 pb-8">
        <div
          className="w-fit rounded-full"
          style={{ boxShadow: '0 0 0 4px var(--surface)' }}
        >
          <YuvaAvatar
            name={profile.fullName}
            avatarUrl={profile.avatarUrl}
            sizeClass="h-20 w-20 text-2xl"
          />
        </div>

        {isPreview ? (
          <span className="mt-3 inline-flex items-center rounded-full bg-[color:var(--accent-200)] px-3 py-1 text-xs font-semibold text-[color:var(--primary-600)]">
            Preview · how others see you
          </span>
        ) : null}

        <h2 className="mt-2 text-2xl font-bold text-[color:var(--ink)]">
          {profile.fullName || 'Yuva Sadhak'}
        </h2>

        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[color:var(--muted)]">
          {profile.username ? <span>@{profile.username}</span> : null}
          {profile.city ? (
            <span className="inline-flex items-center gap-1">
              <FiMapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {profile.city}
              {profile.state ? `, ${profile.state}` : ''}
            </span>
          ) : null}
          {profile.ageGroup ? <span>· {profile.ageGroup}</span> : null}
        </p>

        {profile.center ? (
          <p className="mt-1 text-xs font-medium text-[color:var(--primary-600)]">
            Center: {profile.center}
          </p>
        ) : null}

        {profile.studyingOrProfession || profile.educationOrInstitution ? (
          <p className="mt-2 text-sm text-[color:var(--ink)]">
            {[profile.studyingOrProfession, profile.educationOrInstitution]
              .filter(Boolean)
              .join(' · ')}
          </p>
        ) : null}

        {profile.bio ? (
          <p className="mt-4 text-sm leading-relaxed text-[color:var(--ink)]">
            {profile.bio}
          </p>
        ) : null}

        <div className="mt-5 space-y-4">
          <ChipGroup title="Skills & expertise" items={skills} highlighted />
          <ChipGroup title="Hobbies" items={profile.hobbies} />
          <ChipGroup title="Languages" items={profile.languages} />
        </div>

        <div className="mt-6 flex items-start gap-2.5 rounded-[20px] bg-[color:var(--surface-2)] p-4 text-xs leading-relaxed text-[color:var(--ink)]">
          <FiLock className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--primary)]" aria-hidden="true" />
          <span>
            Contact details are kept private. Connect through your local center coordinator.
          </span>
        </div>
      </div>
    </div>
  );
}
