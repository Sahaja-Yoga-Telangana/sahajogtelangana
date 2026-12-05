import { describe, it, expect } from 'vitest';
import {
  getActiveBottomTab,
  getBottomTabs,
  getVisibleSidebarGroups,
} from '@/lib/navigation';
import {
  YUVA_USERNAME_RE,
  computeYuvaCompletion,
  sanitizeAvatarUrl,
  sanitizeStringList,
} from '@/lib/yuva';

describe('App navigation & role gating', () => {
  it('shows Centers and Sign in for Guest', () => {
    const tabs = getBottomTabs(null, false);
    expect(tabs.map((t) => t.id)).toEqual(['home', 'centers', 'events', 'meditate', 'profile']);
    expect(tabs[4].label).toBe('Sign in');
  });

  it('shows Centers and Profile for ordinary User and Yogi', () => {
    for (const role of ['User', 'Yogi']) {
      const tabs = getBottomTabs(role, true);
      expect(tabs.map((t) => t.id)).toEqual(['home', 'centers', 'events', 'meditate', 'profile']);
      expect(tabs[4].label).toBe('Profile');
    }
  });

  it('shows Seekers and Profile for Volunteer and Admin only', () => {
    for (const role of ['Volunteer', 'volunteer', 'Admin']) {
      const tabs = getBottomTabs(role, true);
      expect(tabs.map((t) => t.id)).toEqual(['home', 'seekers', 'events', 'meditate', 'profile']);
    }
  });

  it('maps sub-routes to the correct bottom tab', () => {
    expect(getActiveBottomTab('/')).toBe('home');
    expect(getActiveBottomTab('/seekers')).toBe('seekers');
    expect(getActiveBottomTab('/add-seeker')).toBe('seekers');
    expect(getActiveBottomTab('/add-seeker/upload')).toBe('seekers');
    expect(getActiveBottomTab('/dashboard/seeker-followups')).toBe('seekers');
    expect(getActiveBottomTab('/centers')).toBe('centers');
    expect(getActiveBottomTab('/events')).toBe('events');
    expect(getActiveBottomTab('/meditate')).toBe('meditate');
    expect(getActiveBottomTab('/profile')).toBe('profile');
    expect(getActiveBottomTab('/profile/yuva-shakti')).toBe('profile');
    expect(getActiveBottomTab('/yuva-shakti')).toBe('profile');
    expect(getActiveBottomTab('/yuva-shakti/meera.s')).toBe('profile');
    expect(getActiveBottomTab('/dashboard/event-registrations')).toBe('profile');
  });

  it('filters sidebar groups by role', () => {
    for (const role of ['User', 'Yogi']) {
      const visible = getVisibleSidebarGroups(role, true);
      const groups = visible.map((g) => g.title);
      const keys = visible.flatMap((g) => g.items.map((i) => i.key));
      expect(groups).toContain('Yuva Shakti');
      expect(groups).not.toContain('Seeker management');
      expect(groups).not.toContain('Admin');
      // Everyone signed in can add seekers, but not see the seeker list.
      expect(keys).toContain('add-seeker');
      expect(keys).not.toContain('seekers');
    }
    const guestKeys = getVisibleSidebarGroups(null, false).flatMap((g) => g.items.map((i) => i.key));
    expect(guestKeys).not.toContain('add-seeker');

    const volGroups = getVisibleSidebarGroups('Volunteer', true).map((g) => g.title);
    expect(volGroups).toContain('Seeker management');
    expect(volGroups).not.toContain('Admin');

    const adminGroups = getVisibleSidebarGroups('Admin', true).map((g) => g.title);
    expect(adminGroups).toContain('Seeker management');
    expect(adminGroups).toContain('Admin');
  });
});

describe('Yuva Shakti helpers', () => {
  it('validates usernames properly', () => {
    expect(YUVA_USERNAME_RE.test('meera.s')).toBe(true);
    expect(YUVA_USERNAME_RE.test('rohan_k9')).toBe(true);
    expect(YUVA_USERNAME_RE.test('ab')).toBe(false);
    expect(YUVA_USERNAME_RE.test('Meera.S')).toBe(false);
    expect(YUVA_USERNAME_RE.test('user name')).toBe(false);
  });

  it('sanitizes string lists with max cap and deduplication', () => {
    const result = sanitizeStringList(['Design', 'design', ' Video ', '', 'Tech / IT'], 2);
    expect(result).toEqual(['Design', 'Video']);
  });

  it('restricts avatar URLs to same-origin paths unless allow-listed', () => {
    expect(sanitizeAvatarUrl('/images/avatar.png')).toBe('/images/avatar.png');
    expect(sanitizeAvatarUrl('//evil.com/avatar.png')).toBe('');
    expect(sanitizeAvatarUrl('https://evil.com/pixel.png')).toBe('');
    expect(sanitizeAvatarUrl('javascript:alert(1)')).toBe('');
  });

  it('computes profile completion percentage', () => {
    expect(computeYuvaCompletion({})).toBe(0);
    expect(
      computeYuvaCompletion({
        fullName: 'Ayush',
        username: 'ayush.c',
        city: 'Hyderabad',
        ageGroup: '25-30',
        studyingOrProfession: 'Engineer',
        bio: 'Jai Shri Mataji',
        skills: ['Tech / IT'],
        languages: ['Hindi'],
      })
    ).toBe(100);
  });
});
