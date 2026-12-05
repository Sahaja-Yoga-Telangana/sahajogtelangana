'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ReactNode } from 'react';
import {
  FiCalendar,
  FiFileText,
  FiHeart,
  FiHome,
  FiList,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
  FiPlus,
  FiSearch,
  FiShield,
  FiStar,
  FiSun,
  FiUser,
  FiUsers,
} from 'react-icons/fi';
import { CustomUser } from '@/app/api/auth/[...nextauth]/options';
import { getVisibleSidebarGroups, SidebarNavItem } from '@/lib/navigation';

function renderSidebarIcon(iconName: SidebarNavItem['iconName']) {
  const cls = 'h-[18px] w-[18px] shrink-0';
  switch (iconName) {
    case 'home':
      return <FiHome className={cls} aria-hidden="true" />;
    case 'user':
      return <FiUser className={cls} aria-hidden="true" />;
    case 'users':
      return <FiUsers className={cls} aria-hidden="true" />;
    case 'plus':
      return <FiPlus className={cls} aria-hidden="true" />;
    case 'phone':
      return <FiPhone className={cls} aria-hidden="true" />;
    case 'file':
      return <FiFileText className={cls} aria-hidden="true" />;
    case 'calendar':
      return <FiCalendar className={cls} aria-hidden="true" />;
    case 'receipt':
      return <FiList className={cls} aria-hidden="true" />;
    case 'sun':
      return <FiSun className={cls} aria-hidden="true" />;
    case 'mapPin':
      return <FiMapPin className={cls} aria-hidden="true" />;
    case 'sparkles':
      return <FiStar className={cls} aria-hidden="true" />;
    case 'search':
      return <FiSearch className={cls} aria-hidden="true" />;
    case 'heart':
      return <FiHeart className={cls} aria-hidden="true" />;
    case 'message':
      return <FiMessageSquare className={cls} aria-hidden="true" />;
    case 'shield':
      return <FiShield className={cls} aria-hidden="true" />;
  }
}

function getActiveKey(pathname: string): string {
  if (pathname === '/seekers') return 'seekers';
  if (pathname === '/add-seeker/upload' || pathname === '/add-seeker/scan') return 'upload-scan';
  if (pathname === '/add-seeker') return 'add-seeker';
  if (pathname === '/dashboard/seeker-followups') return 'seeker-followups';
  if (pathname === '/tour-management' || pathname.startsWith('/tour-management/')) return 'tour-sessions';
  if (pathname === '/dashboard/events' || pathname.startsWith('/dashboard/events/')) return 'manage-events';
  if (pathname === '/dashboard/event-registrations') return 'event-registrations';
  if (pathname === '/profile/yuva-shakti') return 'yuva-profile';
  if (pathname === '/yuva-shakti' || pathname.startsWith('/yuva-shakti/')) return 'yuva-directory';
  if (pathname === '/volunteer') return 'volunteer';
  if (pathname === '/share-your-experience') return 'share-your-experience';
  if (pathname === '/profile' || pathname === '/dashboard') return 'profile';
  if (pathname === '/events') return 'events';
  if (pathname === '/meditate') return 'meditate';
  if (pathname === '/centers') return 'centers';
  return 'home';
}

export default function YogiDashboardShell({
  children,
  memberName,
  activeKey,
  userRole,
  introTitle,
  introBody,
}: {
  children: ReactNode;
  memberName?: string;
  activeKey?: string;
  userRole?: string | null;
  introTitle?: string;
  introBody?: string;
}) {
  const pathname = usePathname() || '/';
  const { data: session, status } = useSession();

  const sessionUser = session?.user as CustomUser | undefined;
  const resolvedRole = userRole !== undefined ? userRole : sessionUser?.role || null;
  const isAuthenticated =
    Boolean(sessionUser) || status === 'authenticated' || Boolean(resolvedRole);
  const currentKey = activeKey || getActiveKey(pathname);
  const groups = getVisibleSidebarGroups(resolvedRole, isAuthenticated);

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-5 lg:px-6 lg:py-8">
        <aside className="hidden w-[250px] shrink-0 lg:block">
          <div className="sticky top-24 rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-3.5 shadow-sm">
            {memberName ? (
              <div className="mb-2 rounded-[20px] border border-[color:var(--border)] bg-[color:var(--surface-2)]/70 px-3.5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                  Sadhak
                </p>
                <p className="mt-1 truncate text-base font-semibold text-[color:var(--ink)]">
                  {memberName}
                </p>
              </div>
            ) : null}

            <nav aria-label="Sadhak navigation" className="space-y-4">
              {groups.map((group) => (
                <div key={group.title}>
                  <h6 className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                    {group.title}
                  </h6>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = item.key === currentKey;
                      return (
                        <Link
                          key={item.key}
                          href={item.href}
                          className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] transition-colors ${
                            active
                              ? 'bg-[color:var(--accent-200)] font-semibold text-[color:var(--primary-600)]'
                              : 'text-[color:var(--ink)] hover:bg-[color:var(--surface-2)]'
                          }`}
                        >
                          <span
                            className={
                              active
                                ? 'text-[color:var(--primary-600)]'
                                : 'text-[color:var(--primary)]'
                            }
                          >
                            {renderSidebarIcon(item.iconName)}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
