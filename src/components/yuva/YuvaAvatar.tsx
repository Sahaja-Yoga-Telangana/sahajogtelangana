'use client';

import { getInitials } from '@/lib/yuva';

export default function YuvaAvatar({
  name,
  avatarUrl,
  sizeClass = 'h-12 w-12 text-base',
}: {
  name?: string | null;
  avatarUrl?: string | null;
  sizeClass?: string;
}) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name || 'Yuva avatar'}
        className={`${sizeClass} shrink-0 rounded-full object-cover border border-[color:var(--border)] bg-[color:var(--surface-2)]`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} grid shrink-0 place-items-center rounded-full bg-[color:var(--primary)] font-bold text-white`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
