'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  FiCalendar,
  FiHome,
  FiMapPin,
  FiSun,
  FiUser,
  FiUsers,
} from 'react-icons/fi';
import { CustomUser } from '@/app/api/auth/[...nextauth]/options';
import { AppTabId, getActiveBottomTab, getBottomTabs } from '@/lib/navigation';

function TabIcon({ id }: { id: AppTabId }) {
  switch (id) {
    case 'home':
      return <FiHome className="h-[18px] w-[18px]" aria-hidden="true" />;
    case 'seekers':
      return <FiUsers className="h-[18px] w-[18px]" aria-hidden="true" />;
    case 'centers':
      return <FiMapPin className="h-[18px] w-[18px]" aria-hidden="true" />;
    case 'events':
      return <FiCalendar className="h-[18px] w-[18px]" aria-hidden="true" />;
    case 'meditate':
      return <FiSun className="h-[18px] w-[18px]" aria-hidden="true" />;
    case 'profile':
    default:
      return <FiUser className="h-[18px] w-[18px]" aria-hidden="true" />;
  }
}

export default function AppBottomNav() {
  const pathname = usePathname() || '/';
  const { data: session, status } = useSession();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  const isAuthenticated = status === 'authenticated' && Boolean(session?.user);
  const role = (session?.user as CustomUser | undefined)?.role || null;
  const tabs = getBottomTabs(role, isAuthenticated);
  const activeTab = getActiveBottomTab(pathname);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-[color:var(--border)] bg-[color:var(--surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] transition-colors ${
              isActive
                ? 'font-semibold text-[color:var(--primary-600)]'
                : 'font-medium text-[color:var(--muted)] hover:text-[color:var(--ink)]'
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                isActive ? 'bg-[color:var(--accent-200)] text-[color:var(--primary-600)]' : ''
              }`}
            >
              <TabIcon id={tab.id} />
            </span>
            <span className="truncate">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
