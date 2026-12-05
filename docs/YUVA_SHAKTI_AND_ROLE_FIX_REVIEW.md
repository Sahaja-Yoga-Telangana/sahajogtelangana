# Sadhak App — Role-Bug Fix & Yuva Shakti Implementation Review

**Date:** 2026-12-05  
**Target Repo:** `/Users/manish/Documents/SahajaYogaOdisha` (Next.js 14 App Router, MongoDB/Mongoose, NextAuth v4, Tailwind CSS)  
**Source Plans Followed:**
- `docs/APP_UI_STRUCTURE_AND_YUVA_SHAKTI_PLAN.md`
- `docs/YUVA_SHAKTI_AND_ROLE_BUG_PLAN.md`
- `docs/yuva-shakti-integrated-prototype.html`
- `AGENTS.md`

---

## Executive Summary

1. **Fixed the volunteer role-downgrade / auth drift bug** caused by mixed-case emails and stale JWT session roles:
   - Normalized emails (`trim().toLowerCase()`) and applied case-insensitive `exactEmailMatch()` across registration, login, OAuth/mobile login, volunteer request submission, and admin volunteer approval.
   - Refreshed user role from MongoDB in NextAuth's `jwt` callback (on sign-in, `trigger === "update"`, or every 5 minutes via `token.roleCheckedAt`), and in `getRequiredSession()` / `/api/auth/mobile-session` for authoritative API checks, plus client `update()` after invite acceptance.
   - Added a dry-run-first backfill script (`scripts/normalize-emails-and-roles.mjs`).
2. **Implemented the integrated 5-tab mobile + grouped desktop navigation**:
   - Mobile fixed bottom bar (`AppBottomNav.tsx`): `Home | Seekers (or Centers) | Events | Meditate | Profile (or Sign in)`.
   - Restricted Tab 2 `Seekers` and all seeker-management routes/APIs (`hasFeatureAccess`) to **Volunteer and Admin only** (excluding `Yogi` and `User`).
   - Unauthorized `/seekers/*`, `/add-seeker/*`, and `/dashboard/seeker-followups` visits redirect safely to `/centers` in middleware, while real authorization continues to be enforced in API routes via `getRequiredSession()`.
   - Desktop grouped, role-filtered sidebar in `YogiDashboardShell.tsx` sharing one config (`src/lib/navigation.ts`).
3. **Implemented Profile Hub, Seekers Hub, Yuva Shakti Profile, and Find Yuva Shakti with privacy & safety hardening**:
   - Separate `YuvaProfile` Mongoose model keyed solely by `userId` (removed redundant `email` and merged `expertise` into a single `skills` field).
   - Required valid `username` whenever `isPublic === true` (`400` `"Choose a username to appear in Find Yuva Shakti"`).
   - Forced `isPublic = false` for minors (`ageGroup === "13-17"`) and admin-moderated profiles (`isModeratedHidden === true`).
   - Restricted `avatarUrl` to same-origin relative paths (or explicit `NEXT_PUBLIC_AVATAR_ALLOWED_HOSTS`) and rendered initials by default.
   - Rate-limited `GET /api/yuva-shakti`, capped search query length (`<= 50`) and `limit` (`<= 50`), escaped regex input, added `PATCH /api/auth/admin/yuva-profiles/[id]` moderation, and enforced strict `YUVA_PUBLIC_SELECT` projection.

---

## 1. Role-Downgrade & Auth Normalization Fix

| Area | Change | File |
|---|---|---|
| Schema normalization | Added `lowercase: true` on `User.email` | `src/models/User.ts` |
| NextAuth callbacks | Normalized email in `signIn` & `authorize`; refreshed `id`, `role`, `name`, `email` from DB in `jwt` callback on sign-in, `trigger === "update"`, or when `roleCheckedAt` is older than 5 minutes | `src/app/api/auth/[...nextauth]/options.ts` |
| Server session helper | `getRequiredSession()` refreshes `id` and `role` from DB when `session.user.email` exists (covers NextAuth cookies and 30-day mobile Bearer tokens) | `src/lib/auth.ts` |
| Admin volunteer approval | Matched `User` and `VolunteerProfile` case-insensitively with `exactEmailMatch(normalizeEmail(...))`; returns `userPromoted` boolean and `warning` if no `User` record matched | `src/app/api/auth/admin/volunteer-requests/[id]/route.ts` |
| Mobile & OAuth auth | Normalized emails on lookup/create; nested `user` payload in Google login JWT; refreshed live DB role in `mobile-session` (`force-dynamic`) | `src/app/api/auth/google-login/route.ts`, `src/app/api/auth/mobile-session/route.ts` |
| Register / Login / Requests | Normalized email writes and case-insensitive lookups across register, mobile-register, login, mobile-login, magic-link, forgot/reset password, create-admin, volunteer-requests, feature-requests, event-requests | `src/app/api/auth/{register,mobile-register,login,mobile-login,magic-link,magic-link/verify,forgot-password,reset-password,create-admin}/route.ts`, `src/app/api/{volunteer-requests,feature-requests,event-requests}/route.ts` |
| Invite acceptance UI | Calls `await update()` from `useSession()` after `POST /api/volunteer-invites/[token]` succeeds so the client JWT refreshes immediately | `src/app/invite/[token]/page.tsx` |

### Migration / Backfill Script
- **File:** `scripts/normalize-emails-and-roles.mjs`
- **Behavior:** Defaults to `--dry-run` (no writes). Pass `--apply` to persist changes after reviewing dry-run output (particularly any flagged `roleBackfills` for previously demoted accounts).
- **Usage:**
  ```bash
  MONGO_URL="mongodb+srv://..." node scripts/normalize-emails-and-roles.mjs
  MONGO_URL="mongodb+srv://..." node scripts/normalize-emails-and-roles.mjs --apply
  ```

---

## 2. Integrated Navigation, Role Gating & Route Guards

### Role Matrix (`src/lib/roles.ts` & `src/lib/navigation.ts`)
- `FEATURE_ACCESS_ROLES = ["Admin", "Volunteer"]` (removed `Yogi` from seeker access so Yogis and ordinary Users do not see seeker phone numbers).
- **Mobile 5-tab bar (`getBottomTabs`):**
  - `Guest`: `Home` (`/`), `Centers` (`/centers`), `Events` (`/events`), `Meditate` (`/meditate`), `Sign in` (`/profile`)
  - `User` / `Yogi`: `Home` (`/`), `Centers` (`/centers`), `Events` (`/events`), `Meditate` (`/meditate`), `Profile` (`/profile`)
  - `Volunteer` / `Admin`: `Home` (`/`), `Seekers` (`/seekers`), `Events` (`/events`), `Meditate` (`/meditate`), `Profile` (`/profile`)
- **Active tab mapping (`getActiveBottomTab`):**
  - `/seekers`, `/add-seeker*`, `/dashboard/seeker-followups` -> `seekers`
  - `/centers*` -> `centers`
  - `/events*`, `/register-event*` -> `events`
  - `/meditate*`, `/start-your-journey*`, `/meditation-hyderabad*` -> `meditate`
  - `/profile*`, `/yuva-shakti*`, `/dashboard`, `/dashboard/event-registrations`, `/dashboard/request-*`, `/volunteer`, `/share-your-experience` -> `profile`

### Layout, Shell & Guards
- `src/components/AppBottomNav.tsx`: `lg:hidden fixed bottom-0 inset-x-0 z-50 grid grid-cols-5` with `pb-[env(safe-area-inset-bottom)]` and Feather icons (`react-icons/fi`). Hidden on `/admin/*`.
- `src/app/layout.tsx`: Mounted `<AppBottomNav />` inside `NextAuthSessionProvider` and added `pb-24 lg:pb-0` to `<main>`.
- `src/components/YogiDashboardShell.tsx`: Replaced mobile horizontal pill row with `AppBottomNav`; updated desktop sidebar (`250px`) with grouped, role-filtered items from `src/lib/navigation.ts`.
- `src/components/NavBar.tsx`: Updated desktop and mobile profile dropdowns to link to `/profile` (`Profile Hub`), `/profile/yuva-shakti`, and `/yuva-shakti` (plus `/admin/dashboard` for Admins).
- `src/middleware.ts`: Treated as UX redirect guard (real checks live in API routes via `getRequiredSession()`):
  - `/admin/*`: requires `Admin`.
  - `/seekers*`, `/add-seeker*`, `/dashboard/seeker-followups*`: unauthenticated -> `/login`; non-Volunteer/Admin -> `/centers`.
  - `/dashboard` (exact): unauthenticated -> `/login`; non-Volunteer/Admin -> `/profile`.
  - `/dashboard/event-registrations`, `/dashboard/request-*`, `/profile/yuva-shakti`: requires login.
- `/api/yogi-dashboard/route.ts`: Allows any logged-in user to load their own profile, `EventRegistration`, `EventSubscription`, `Testimonial`, `CenterConnection`, and public `Event` / `Center` records (zero seeker or batch data is queried or returned).

---

## 3. Data Model: `YuvaProfile` (`src/models/YuvaProfile.ts`)

Standalone model keyed uniquely by `userId` (no `email` copy, single `skills` field):
- `userId` (`ObjectId` ref `User`, required, unique, indexed)
- `fullName` (`String`, required, max `80`)
- `username` (`String`, lowercase, trim, unique, sparse, regex `/^[a-z0-9._]{3,30}$/`)
- `avatarUrl` (`String`, same-origin relative path or allow-listed HTTPS host only, default `""`)
- `city` (`String`), `state` (`String`, derived from `INDIAN_CITIES`)
- `ageGroup` (`"" | "13-17" | "18-24" | "25-30" | "31+"`, default `""`)
- `studyingOrProfession` (`String`, max `100`), `educationOrInstitution` (`String`, max `120`)
- `skills` (`[String]`, max `8`), `hobbies` (`[String]`, max `8`), `languages` (`[String]`, max `6`)
- `bio` (`String`, max `160`)
- `isPublic` (`Boolean`, default `false`)
- `isModeratedHidden` (`Boolean`, default `false`), `moderationNote` (`String`, max `200`, internal only)
- `timestamps: true` (`createdAt`, `updatedAt`)
- **Indexes:** `{ isPublic: 1, isModeratedHidden: 1, city: 1 }`, `{ skills: 1 }`, `{ languages: 1 }`, `{ hobbies: 1 }`
- **Public Projection (`YUVA_PUBLIC_SELECT` in `src/lib/yuva.ts`):**
  `fullName username avatarUrl city state ageGroup studyingOrProfession educationOrInstitution skills hobbies languages bio updatedAt -_id`

---

## 4. API Endpoints

| Method & Route | Auth | Purpose & Safeguards | File |
|---|---|---|---|
| `GET /api/yuva-profile` | Authenticated | Loads owner's `YuvaProfile` by `userId` (or defaults prefilled from `User` `name`/`city`/`avtar`, `isPublic: false`). | `src/app/api/yuva-profile/route.ts` |
| `PUT /api/yuva-profile` | Authenticated | Requires valid `username` when `isPublic=true` (`400` `"Choose a username to appear in Find Yuva Shakti"`); enforces `409` on duplicate username; forces `isPublic=false` when `ageGroup === "13-17"` or `isModeratedHidden === true`; sanitizes `avatarUrl`; enforces max limits. | `src/app/api/yuva-profile/route.ts` |
| `GET /api/yuva-profile/username-available?u=` | Authenticated | Checks username validity & availability excluding current user. | `src/app/api/yuva-profile/username-available/route.ts` |
| `GET /api/yuva-shakti?q&city&skill&language&page&limit` | Authenticated | Rate-limited (`60/min` via `enforceJourneyRateLimit`); queries `isPublic: true`, `isModeratedHidden: { $ne: true }`, non-empty `username`; caps `q <= 50` (escaped regex) and `limit <= 50`; uses `YUVA_PUBLIC_SELECT`. | `src/app/api/yuva-shakti/route.ts` |
| `GET /api/yuva-shakti/[username]` | Authenticated | Returns `YUVA_PUBLIC_SELECT` when `isPublic: true` and not moderated-hidden; identical `404` `"This profile isn't available"` otherwise. | `src/app/api/yuva-shakti/[username]/route.ts` |
| `PATCH /api/auth/admin/yuva-profiles/[id]` | Admin | Moderation endpoint to toggle `isPublic`, `isModeratedHidden`, and `moderationNote`. | `src/app/api/auth/admin/yuva-profiles/[id]/route.ts` |

---

## 5. UI Screens & Components

- **Profile Hub (`/profile`):** `src/app/profile/page.tsx`, `src/components/ProfileHub.tsx`
- **Seekers Hub (`/seekers`):** `src/app/seekers/page.tsx`
- **Yuva Shakti Profile (`/profile/yuva-shakti`):** `src/app/profile/yuva-shakti/page.tsx`, `src/components/yuva/YuvaProfileForm.tsx` (initials avatar, minor `13-17` visibility lock notice, single `skills` selector, live sticky desktop preview, fixed mobile save bar)
- **Find Yuva Shakti (`/yuva-shakti` & `/yuva-shakti/[username]`):** `src/components/yuva/YuvaDirectory.tsx`, `src/app/yuva-shakti/page.tsx`, `src/components/yuva/YuvaDetailSheet.tsx`, `src/components/yuva/YuvaProfileDetail.tsx`, `src/app/yuva-shakti/[username]/page.tsx`
- **Supporting Entry Points:** `src/components/HomeClient.tsx` (`Connect with Yuva Shakti` card for logged-in users), `src/app/events/page.tsx` (`My registrations` button for logged-in users)

---

## 6. Verification Results

All checks below were run in `/Users/manish/Documents/SahajaYogaOdisha` after the final code edit:

| Check | Command | Result | Notes |
|---|---|---|---|
| TypeScript | `npx tsc --noEmit` | **Passed (0 errors)** | Also fixed the 4 pre-existing `TS18048` errors in `tests/integration/register.test.ts` |
| Unit tests | `npm run test:unit` | **Passed (13/13)** | 2 files: `tests/unit/yuvaAndNav.test.ts` (9 tests), `tests/unit/contactSchema.test.ts` (4 tests) |
| Integration tests | `npm run test:integration` | **Passed (5/5)** | 2 files: `tests/integration/yuvaAndRoleFix.test.ts` (3 tests using `MongoMemoryServer` with mocked NextAuth session helpers for Yuva/Admin handler tests), `tests/integration/register.test.ts` (2 tests) |
| Production build | `npx next build` | **Passed** | `✓ Compiled successfully`, `✓ Linting and checking validity of types`, `124/124` pages generated |
| ESLint | `npm run lint` | **Blocked by missing devDep** | Added `.eslintrc.json` (`next/core-web-vitals`); running `npm run lint` reports `ESLint must be installed: npm install --save-dev eslint` because `eslint` is not installed in `package.json` |

---

## 7. Remaining Pre-Merge Operational Steps

1. Run `node scripts/normalize-emails-and-roles.mjs` (dry-run) against staging/prod DB, inspect any `roleBackfills` / `duplicateEmailGroups`, then run with `--apply`.
2. Perform a manual or Playwright walkthrough (`npm run test:system`) across `Guest`, `User`, `Yogi`, `Volunteer`, and `Admin` below and above `1024px`.
3. Optionally run `npm install --save-dev eslint eslint-config-next` if CI requires `npm run lint`.
