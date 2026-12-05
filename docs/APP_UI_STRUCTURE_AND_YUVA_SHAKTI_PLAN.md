# Sadhak App — Current UI Structure & Yuva Shakti Integration Plan

**Purpose:** handoff doc for UI/UX redesign (Opus). Use this with a screenshot/doc of the current layout to produce the final app UI.
**Date:** 2026-05-06
**Context:** App is both a public Sahaja Yoga site and an internal Sadhak/seeker-management tool. New requirement: add **Yuva Shakti Profile** (personal profile) and **Find Yuva Shakti** (directory/discovery), integrated into the existing app (not a separate webpage).

---

## 1. Current UI Structure (Actual Codebase)

### 1.1 Global shell
- **Root layout:** `src/app/layout.tsx` — sticky top header (`NavBar`), main content, `Footer`, global toaster, exit-intent note.
- **Visual style:** warm neutral Sadhak theme.
  - Fonts: `Ysabeau` (`--font-sans`), `Noto_Sans_Telugu` for Telugu (`src/app/layout.tsx`).
  - Tokens (`src/app/globals.css`): `--bg:#FBF8F4 --surface:#FFFFFF --surface-2:#F6F1EA --ink:#2C2A28 --muted:#6C6A66 --border:#E8E1D7 --primary:#6C5A4A --primary-600:#5C4C3E --accent:#D9B98F --accent-200:#F1E2CE`.
  - UI patterns: rounded cards (`rounded-[28px/32px]`), `admin-input`, `admin-btn-primary`, soft borders/shadows.

### 1.2 Public/top navigation (desktop + mobile hamburger)
- **Component:** `src/components/NavBar.tsx`
- **Top links (from `constants/index.ts`):** Home (`/`), About (Shri Mataji `/shri-mataji`, Sahaja Yoga `/sahaja-yoga`, Meditation `/meditate`), Centers (`/centers`), Events (`/events`), Programs (Corporate `/corporate-register`, Schools `/school-programs`), Contact (`/contact-us`).
- **Right side:** language toggle, profile avatar/sign-in.
- **Profile menu:** Dashboard (`/dashboard`), Admin Dashboard (`/admin/dashboard` for Admin), Sign out.
- **Mobile:** hamburger opens the same links; profile avatar opens profile menu.

### 1.3 Authenticated "Sadhak" area (dashboard shell)
- **Shell:** `src/components/YogiDashboardShell.tsx` (used by dashboard/add-seeker/follow-up pages).
- **Desktop:** left sidebar card ("Sadhak Dashboard" intro + nav list with icon + description).
- **Mobile:** horizontal scrollable pill/nav row at top of content (icon + short label), same items.
- **Current nav items:**
  1. Dashboard — `/dashboard` (profile, events, centers, collective history) — all logged-in users.
  2. Add a seeker — `/add-seeker` (capture seeker follow-up details) — Volunteer/Admin only (`requiresFeatureAccess`).
  3. Seeker follow-up — `/dashboard/seeker-followups` (claim batch, update follow-up notes) — Volunteer/Admin only.
  4. Event registrations — `/dashboard/event-registrations` — all logged-in users.
  5. Share your experience — `/share-your-experience` — all logged-in users.
  6. Volunteer with us — `/volunteer` — all logged-in users.

### 1.4 Key current screens/routes
| Area | Route | Purpose |
|---|---|---|
| Public home | `/` | Landing, testimonials/events/banner. |
| Meditate | `/meditate` | Guided meditation / 21-day path / practice resources. |
| Events | `/events` | Upcoming events list + subscription. |
| Centers | `/centers` | Meditation centers. |
| Dashboard/Profile | `/dashboard` | Edit name/city, subscriptions, joined centers, testimonials, event history; FAB to add seeker (feature-access users). |
| Add seeker | `/add-seeker` | Manual seeker batch entry (name/city/phone/email/language). |
| Add seeker upload/scan | `/add-seeker/upload`, `/add-seeker/scan` | Import seekers via CSV/PDF/camera OCR. |
| Seeker follow-up | `/dashboard/seeker-followups` | Claim seekers, call, save status/notes/language. |
| Event registrations | `/dashboard/event-registrations` | User's registrations/receipts/payment trail. |
| Share experience | `/share-your-experience` | Submit testimonial/experience. |
| Volunteer | `/volunteer` | Volunteer interest form; existing volunteers see invite-link/referral section. |
| Invite accept | `/invite/[token]` | One-time volunteer invite acceptance. |
| Admin | `/admin/*` | Admin management (events, users, volunteers, centers, analytics etc.). |

### 1.5 Current "profile" reality
- There is **no dedicated profile page**; `/dashboard` is the profile + activity hub.
- Profile data is minimal: `name`, `email`, `city`, role, notification/event interest, joined centers, testimonials, event history (`/api/yogi-dashboard`).
- No public profile, no avatar upload, no username, no skills/interests, no directory.

### 1.6 Current mobile reality (important)
- The codebase currently has **no fixed bottom tab bar** component. Mobile uses top navbar + hamburger and dashboard uses a horizontal top pill nav.
- The user's intended mobile mental model: **5 bottom buttons** — Seeker management, Homepage, Events, Meditate, Profile. This plan treats that as the **target mobile app navigation** to design/implement.

---

## 2. Product/IA Direction

### Core principle
Keep **Sadhak management** primary, but make **Yuva Shakti** a natural community layer inside the same app.

- **Sadhak management** = capture seekers, assign/follow up, registrations/events/admin.
- **Yuva Shakti** = a yuva's personal profile + discovery of other yuvas for collective seva.

Do not mix seeker records into Yuva profiles. They are different objects:
- **Seeker** = person who attended/program contact; managed by volunteers/admin.
- **Yuva Shakti profile** = logged-in volunteer/yuva's own public-ish community profile (opt-in).

---

## 3. Recommended App Navigation (Target)

### 3.1 Mobile bottom bar (5 tabs) — primary
Use exactly 5 tabs for clarity:

| Tab | Icon/label | Route (target) | Who sees | Purpose |
|---|---|---|---|---|
| 1. Home | Home | `/` | Everyone | Public home / app home feed entry. |
| 2. Seekers | Seeker mgmt | `/dashboard/seeker-followups` (or `/seeker-management`) | Volunteer/Admin; hidden or replaced for normal users | Sadhak/seeker management hub. |
| 3. Events | Events | `/events` | Everyone | Browse/register events. |
| 4. Meditate | Meditate | `/meditate` | Everyone | Daily practice/guided meditation. |
| 5. Profile | Profile | `/profile` (new hub) | Logged-in users (guest sees sign-in CTA) | My profile, Yuva Shakti profile, settings/activity. |

**Role-aware behavior (tab 2):**
- **Volunteer/Admin:** show **Seekers** tab (most important work surface).
- **Normal logged-in user (non-volunteer):** replace with **Centers** or **My Activity** (or keep Seekers hidden and show 4 tabs + Profile). Recommended: show **Centers** (`/centers`) for normal users to keep 5-tab consistency.
- **Guest:** show **Centers** or hide Seekers.

### 3.2 Where "Find Yuva Shakti" lives
**Not a bottom-tab item.** It belongs under the Yuva/community area.

Recommended entry points:
1. **Profile tab → Yuva Shakti card/section → "Find Yuva Shakti" button** (primary).
2. **Yuva Shakti Profile screen → top-right / secondary action "Find Yuva Shakti"**.
3. **Dashboard shell nav (desktop/web):** add "Yuva Shakti" / "Find Yuva Shakti" item for logged-in users.
4. Optional later: Home card "Connect with Yuva Shakti".

### 3.3 Where "My Yuva Shakti Profile" lives
**Inside Profile tab**, as a distinct section.

Profile hub (`/profile`) structure:
- **Profile header:** avatar, name, role badge (Sadhak / Volunteer / Yuva Shakti / Admin), city.
- **My Yuva Shakti Profile** card (primary for volunteers/yuvas): completion %, visibility state, Edit button, Preview button.
- **Find Yuva Shakti** card/button: "Discover yuvas by city, skill, language".
- **Account/Profile details:** existing dashboard profile fields (name, city, phone/email read-only as applicable).
- **My activity:** event registrations, joined centers, testimonials/experiences.
- **Volunteer/Seva:** volunteer status, invite link (existing), referral history.
- **Settings:** language, notifications, sign out.

This keeps personal account data and Yuva community profile related but separate.

### 3.4 Desktop/web navigation mapping
Keep top NavBar for public pages. For logged-in app areas:
- Keep `YogiDashboardShell` but evolve labels to match app IA.
- Suggested sidebar items:
  - Dashboard / Home
  - Seeker management (Volunteer/Admin): Add seeker, Seeker follow-up
  - Events / My registrations
  - Yuva Shakti (new): My Yuva Shakti Profile, Find Yuva Shakti
  - Share experience
  - Volunteer / Seva

---

## 4. Screen Plan (Integrated)

### 4.1 My Yuva Shakti Profile (new)
**Route:** `/profile/yuva-shakti` (or `/dashboard/yuva-shakti-profile`)
**Access:** logged-in user; editable by owner. Public listing only if `isPublic=true`.

**Sections (mobile-first cards):**
1. Identity: avatar upload, full name, username/handle (unique, optional but recommended), city (CityPicker), age group.
2. About: short bio (max ~160), languages.
3. Education/work: studying/profession, college/company (optional), graduation year/level.
4. Seva & skills: expertise areas, skills, hobbies/interests (chips).
5. Visibility: "Show me in Find Yuva Shakti" toggle + privacy note.
6. Actions: Save profile, Preview public card.

**Privacy rule (must show in UI):** phone/email never shown publicly. Only chosen profile fields visible.

### 4.2 Find Yuva Shakti (new)
**Route:** `/yuva-shakti` or `/profile/yuva-shakti/find`
**Access:** logged-in users only (recommended for safety). Can be public later if product decides.

**Layout:**
- Search bar: name / skill / city.
- Filters: city, skill/expertise, language (chips/dropdowns).
- Result cards: avatar, name, city, role/descriptor, top skills chips, "View profile".
- Empty state: "No yuvas found" + clear filters + "Complete my Yuva Shakti profile" CTA.
- Profile detail: bottom sheet on mobile / right panel or page on desktop.

**Do not include:** follow/feed, likes, posts, messaging, phone/email.

### 4.3 Profile Hub (new/refactor)
**Route:** `/profile` (or refactor `/dashboard`)
**Purpose:** single place for "me".

Blocks:
- My Yuva Shakti Profile status card.
- Find Yuva Shakti entry.
- Personal details (existing edit name/city).
- Seeker management shortcuts (if Volunteer/Admin).
- Event registrations / joined centers / experiences.
- Volunteer invite tools (existing volunteer block).

### 4.4 Seeker Management Hub (clarify existing)
**Route:** `/seeker-management` (or keep existing routes under one hub)
**For Volunteer/Admin bottom tab / desktop section.**
Contains:
- Add seeker (manual)
- Upload/scan seekers
- Seeker follow-up queue
- Recent batches / assigned counts (future)

---

## 5. Navigation Rules / UX Rules

1. **Bottom bar is app-primary on mobile; top navbar remains for public/desktop web.**
2. **No "My Shakti" naming.** Use `Yuva Shakti Profile` and `Find Yuva Shakti`.
3. **No "sevak/sevaks" in this feature UI.** Use `yuva/yuvas`; keep `seva` only for service action.
4. **Sadhak terminology stays** for seeker management (`Add seeker`, `Seeker follow-up`, `Sadhak Dashboard` where appropriate).
5. **Profile tab = me; Find Yuva Shakti = community discovery.** Related, but different screens.
6. **Seeker data is private operational data.** Never expose seeker phone/email in public/community areas.
7. **Yuva profile visibility is opt-in.** Default private/off until user enables.
8. **Use existing app tokens/components** (`admin-input`, `admin-btn-primary`, card radii, Ysabeau, color vars).

---

## 6. Suggested Component / File Map (for implementation)

### New
- `src/app/profile/page.tsx` — profile hub.
- `src/app/profile/yuva-shakti/page.tsx` — edit own Yuva Shakti profile.
- `src/app/yuva-shakti/page.tsx` — Find Yuva Shakti directory.
- `src/app/yuva-shakti/[username]/page.tsx` — public/profile detail (optional).
- `src/components/AppBottomNav.tsx` — mobile 5-tab bottom nav.
- `src/components/yuva/YuvaProfileForm.tsx`
- `src/components/yuva/YuvaProfileCard.tsx`
- `src/components/yuva/YuvaDirectory.tsx`
- `src/models/YuvaProfile.ts` (or extend `VolunteerProfile` carefully; prefer separate model if fields diverge).
- `src/app/api/yuva-profile/route.ts` (GET/PUT current user)
- `src/app/api/yuva-shakti/route.ts` (GET directory/search)

### Reuse
- `CityPicker` for city.
- `YogiDashboardShell` patterns for desktop shell.
- Existing auth/session (`next-auth`), `hasFeatureAccess`, role checks.
- Existing volunteer invite block from `/volunteer`.

---

## 7. Data Model (MVP)

`YuvaProfile` (new, keyed by user email/userId):
- `userId` (ObjectId ref User)
- `email` (normalized lowercase)
- `fullName`
- `username` (unique, slug)
- `avatarUrl`
- `city`, `state`
- `ageGroup` (`13-17|18-24|25-30|31+` or similar)
- `studyingOrProfession`
- `educationOrInstitution`
- `expertise` (string[])
- `skills` (string[])
- `hobbies` (string[])
- `languages` (string[])
- `bio` (max 160)
- `isPublic` (boolean, default false)
- `createdAt`, `updatedAt`

**Never store/show publicly:** phone, email, seeker data, address.

---

## 8. Visual Direction for Opus (final UI)

Use this when asking Opus to design:

1. Design a **mobile-first app UI** (and responsive desktop) for Sadhak app.
2. Use existing Sadhak visual language: Ysabeau font, warm beige/stone palette, soft rounded cards, calm spiritual tone.
3. Show **fixed bottom nav (5 tabs): Home, Seekers, Events, Meditate, Profile**.
4. Profile tab opens a **Profile Hub** containing: My Yuva Shakti Profile card, Find Yuva Shakti entry, personal details, event registrations, volunteer/seva tools.
5. Yuva Shakti Profile screen = edit form + preview; Find Yuva Shakti = searchable directory + profile detail.
6. Keep seeker management prominent for volunteers/admins.
7. No social feed/no chat/no likes. Discovery + profile only.
8. Use "Yuva Shakti Profile" / "Find Yuva Shakti" / "yuva/yuvas" naming; no "My Shakti", no "sevak".

---

## 9. Handoff Prompt to Opus (copy-paste)

```text
I am sharing the current Sadhak app layout screenshot/doc and this plan: docs/APP_UI_STRUCTURE_AND_YUVA_SHAKTI_PLAN.md.

Please design the final integrated app UI (mobile-first + desktop responsive) for this existing Next.js Sadhak app. 

Constraints:
- Keep the existing Sadhak visual language (Ysabeau font, warm beige/stone colors, rounded cards, calm spiritual tone).
- The app is primarily for Sadhak/seeker management, and also needs Yuva Shakti community features.
- Mobile bottom nav must have 5 tabs: Home, Seekers, Events, Meditate, Profile.
- "Seekers" tab is for Volunteer/Admin seeker management; for normal users it can become Centers/My Activity (explain choice).
- Profile tab should be a hub: My Yuva Shakti Profile, Find Yuva Shakti, personal details, my registrations/activity, volunteer/seva tools.
- Add two new screens integrated in app: "Yuva Shakti Profile" (edit/preview, opt-in public visibility) and "Find Yuva Shakti" (search/filter directory by city/skill/language, profile detail view).
- No social feed, no chat, no followers/likes. Privacy-first: never show phone/email publicly.
- Use naming: "Yuva Shakti Profile", "Find Yuva Shakti", "yuva/yuvas" (not "My Shakti", not "sevak").
- Show where each new screen is reachable from (bottom nav, profile hub, desktop sidebar).
- Produce final UI layout with screen map, navigation behavior by role, and key screen mockups/wireframes.
```

---

## 10. Known Inputs / Gaps

- Prototype reference: `docs/yuva-shakti-prototype.html` (visual direction only; webpage-style, not integrated app nav).
- `spec.md` mentioned by user was not provided; incorporate it before implementation.
- Current code has no bottom tab bar; adding one is a UI/layout change and should be responsive (mobile fixed bottom, desktop sidebar/top).
- Role-downgrade bug (separate) is documented in `docs/YUVA_SHAKTI_AND_ROLE_BUG_PLAN.md` and should be fixed before relying on role-gated tabs.

---

## 11. Finalized Decisions (from `ui-reply.md`, 2026-05-06)

Source reviewed: `/Users/manish/StudioProjects/SahajaYogaTelangana_APP/ui-reply.md`
Prototype saved locally: `docs/yuva-shakti-integrated-prototype.html` (open in browser; Tailwind/Ysabeau load from CDN).

### Confirmed decisions
- **Bottom nav (mobile):** `Home | (Seekers or Centers) | Events | Meditate | Profile/Sign in` (5 tabs).
- **Tab 2 rule:** `hasFeatureAccess(role)` / seeker-management capability => **Seekers**; else **Centers**. (Centers chosen over My Activity because My Activity lives in Profile Hub; Centers is useful to guests.)
- **Role behavior:** Guest = Centers + Sign in; User = Centers + Profile; Volunteer/Admin = Seekers + Profile; Admin also sees Admin row in sidebar/profile.
- **Direct URL guard:** non-volunteer opening `/seekers/*` redirects to `/centers` (after role-downgrade bug is fixed).
- **Desktop:** bottom nav hidden (`lg:hidden`); top NavBar remains; logged-in pages use grouped left sidebar (`YogiDashboardShell`, ~250px). Yuva profile edit = form + sticky preview; Find Yuva Shakti = 3-col grid; detail = right-side panel (440px).
- **Yuva detail:** bottom sheet on mobile, right panel on desktop; also routable as full page `/yuva-shakti/[username]`.
- **Profile Hub contains:** header (avatar/name/role/city), Yuva Shakti Profile card (completion %, visibility, Edit/Preview), Find Yuva Shakti entry, seeker shortcuts (Volunteer/Admin), personal details, my activity, seva, settings/sign out.
- **Yuva Shakti Profile fields:** avatar, name, username, city, age group, studying/profession, education/institution, skills (max 8), hobbies (max 8), languages (max 6), bio (160), public toggle (default off). Privacy note: phone/email never shown.
- **Find Yuva Shakti:** search (debounced), city/skill/language filters, cards, skeletons, empty state, private-profile nudge.
- **Naming rules:** `Yuva Shakti Profile`, `Find Yuva Shakti`, `yuva/yuvas`; no `My Shakti`, no `sevak`. Keep `Sadhak`/`seeker` terms for seeker management.

### Implementation notes to carry into build
- Add `src/components/AppBottomNav.tsx` in `layout.tsx`; add `pb-24 lg:pb-0` to `<main>` so content clears fixed nav.
- Share one nav config for bottom nav + sidebar; highlight Profile tab for `/profile` and `/yuva-shakti/*`, Seekers tab for `/add-seeker` and `/dashboard/seeker-followups`.
- Replace dashboard mobile pill row with bottom nav; keep desktop sidebar grouped/role-filtered.
- APIs: `GET/PUT /api/yuva-profile`, `GET /api/yuva-shakti?...`, `GET /api/yuva-shakti/[username]` (public fields only via `.select()`; never return phone/email).

### Data-model decision (recommended)
- **Use a separate `YuvaProfile` model** (not extending `VolunteerProfile`) because ordinary users may have a Yuva Shakti profile without being volunteers. Key by `userId`/normalized email; unique `username`; `isPublic` default `false`.

### Open dependencies / risks
- Fix role-downgrade/stale-JWT bug before role-gated nav/redirects (`docs/YUVA_SHAKTI_AND_ROLE_BUG_PLAN.md`).
- `spec.md` still not provided; confirm field list/limits against it.
- Avatar upload/storage path needs a decision (existing upload mechanism or new).
- Confirm whether Find Yuva Shakti is logged-in-only (recommended) or public.
