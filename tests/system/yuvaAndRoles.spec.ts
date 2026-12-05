import { test, expect, Page } from '@playwright/test';

async function signInAs(page: Page, email: string) {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill('password123');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
}

test.describe('Role-based navigation, Yuva Shakti & Admin Moderation Smoke Tests', () => {
  test.describe('Mobile viewport (390x844)', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('Guest sees Centers + Sign in, gets sign-in card on /profile, and redirects from /seekers', async ({ page }) => {
      await page.goto('/');
      const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
      await expect(mobileNav).toBeVisible();
      await expect(mobileNav.getByRole('link', { name: 'Centers' })).toBeVisible();
      await expect(mobileNav.getByRole('link', { name: 'Sign in' })).toBeVisible();
      await expect(mobileNav.getByRole('link', { name: 'Seekers' })).toHaveCount(0);

      await page.goto('/profile');
      await expect(page.getByText('Sign in to your Sadhak account')).toBeVisible();

      await page.goto('/seekers');
      await expect(page).toHaveURL(/\/login/);
    });

    test('User sees Centers + Profile, redirects /seekers -> /centers, and can browse Find Yuva Shakti', async ({ page }) => {
      await signInAs(page, 'user@test.local');

      const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
      await expect(mobileNav.getByRole('link', { name: 'Centers' })).toBeVisible();
      await expect(mobileNav.getByRole('link', { name: 'Profile' })).toBeVisible();
      await expect(mobileNav.getByRole('link', { name: 'Seekers' })).toHaveCount(0);

      await page.goto('/seekers');
      await expect(page).toHaveURL(/\/centers/);

      await page.goto('/profile');
      await expect(page.getByRole('link', { name: 'Edit', exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Seeker management' })).toHaveCount(0);

      await page.goto('/yuva-shakti');
      await expect(page.getByText('Meera Sharma')).toBeVisible();
      await expect(page.getByText('Rohan Kulkarni')).toHaveCount(0);

      // Clicking Meera opens bottom sheet detail
      await page.getByRole('button', { name: /Meera Sharma/i }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.getByText('@meera.s')).toBeVisible();
    });

    test('Yogi sees Centers (not Seekers) and redirects /seekers -> /centers', async ({ page }) => {
      await signInAs(page, 'yogi@test.local');

      const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
      await expect(mobileNav.getByRole('link', { name: 'Centers' })).toBeVisible();
      await expect(mobileNav.getByRole('link', { name: 'Seekers' })).toHaveCount(0);

      await page.goto('/seekers');
      await expect(page).toHaveURL(/\/centers/);
    });

    test('Volunteer sees Seekers tab, loads /seekers, and cannot open /admin/yuva-profiles', async ({ page }) => {
      await signInAs(page, 'volunteer@test.local');

      const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
      await expect(mobileNav.getByRole('link', { name: 'Seekers' })).toBeVisible();
      await expect(mobileNav.getByRole('link', { name: 'Centers' })).toHaveCount(0);

      await page.goto('/seekers');
      await expect(page).toHaveURL(/\/seekers/);
      await expect(page.getByRole('heading', { name: 'Seekers' })).toBeVisible();

      await page.goto('/admin/yuva-profiles');
      await expect(page).toHaveURL(/\/login/);
    });

    test('Admin sees Seekers tab, Admin row on /profile, and can moderate on /admin/yuva-profiles', async ({ page }) => {
      await signInAs(page, 'admin@test.local');

      const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
      await expect(mobileNav.getByRole('link', { name: 'Seekers' })).toBeVisible();

      await page.goto('/profile');
      await expect(page.getByRole('link', { name: /Admin dashboard/i })).toBeVisible();

      await page.goto('/admin/yuva-profiles');
      await expect(page.getByRole('heading', { name: 'Yuva Shakti moderation' })).toBeVisible();
      await expect(page.getByText('Meera Sharma')).toBeVisible();
    });
  });

  test.describe('Desktop viewport (1280x800)', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('User sees desktop sidebar without Seeker management and sticky preview on /profile/yuva-shakti', async ({ page }) => {
      await signInAs(page, 'user@test.local');
      await page.goto('/profile');

      const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
      await expect(mobileNav).not.toBeVisible();

      const sidebar = page.getByRole('navigation', { name: 'Sadhak navigation' });
      await expect(sidebar).toBeVisible();
      await expect(sidebar.getByRole('heading', { name: 'Yuva Shakti' })).toBeVisible();
      await expect(sidebar.getByText('Seeker management')).toHaveCount(0);

      await page.goto('/profile/yuva-shakti');
      await expect(page.getByRole('paragraph').filter({ hasText: /^Preview$/ })).toBeVisible();
    });

    test('Volunteer sees Seeker management in desktop sidebar without Admin', async ({ page }) => {
      await signInAs(page, 'volunteer@test.local');
      await page.goto('/profile');

      const sidebar = page.getByRole('navigation', { name: 'Sadhak navigation' });
      await expect(sidebar.getByText('Seeker management')).toBeVisible();
      await expect(sidebar.getByText('Admin dashboard')).toHaveCount(0);
    });

    test('Admin can filter and toggle moderation visibility on /admin/yuva-profiles', async ({ page }) => {
      await signInAs(page, 'admin@test.local');
      await page.goto('/profile');

      const sidebar = page.getByRole('navigation', { name: 'Sadhak navigation' });
      await expect(sidebar.getByText('Admin dashboard')).toBeVisible();

      await page.goto('/admin/yuva-profiles');
      await expect(page.getByText('Meera Sharma')).toBeVisible();

      // Hide Meera Sharma from directory
      const meeraCard = page.locator('article', { hasText: 'Meera Sharma' });
      await meeraCard.getByRole('button', { name: 'Hide from directory' }).click();
      await expect(meeraCard.getByText('Hidden by admin')).toBeVisible();

      // Verify hidden profile no longer appears in Find Yuva Shakti
      await page.goto('/yuva-shakti');
      await expect(page.getByText('No yuvas found')).toBeVisible();

      // Restore visibility so seeded state stays clean
      await page.goto('/admin/yuva-profiles');
      const restoredCard = page.locator('article', { hasText: 'Meera Sharma' });
      await restoredCard.getByRole('button', { name: 'Restore as Public' }).click();
      await expect(restoredCard.getByText('Public', { exact: true })).toBeVisible();
    });
  });
});
