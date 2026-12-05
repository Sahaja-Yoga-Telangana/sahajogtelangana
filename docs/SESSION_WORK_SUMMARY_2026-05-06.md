# Session Work Summary — 2026-05-06

## Scope
This session covered four workstreams:
1. Sadhak/Sahaja Yoga seeker-database board communication (board brief + presentation).
2. Diagnosis of a reported volunteer-role/auth issue.
3. Yuva Shakti profile/directory feature planning.
4. App UI structure handoff for Opus (integrated mobile/desktop navigation).

---

## 1. Board Brief (Problem/Solution)

### Deliverable
- `docs/BOARD_BRIEF_SEEKER_DATABASE_MANAGEMENT.md`
- PDF copy: `~/Downloads/BOARD_BRIEF_SEEKER_DATABASE_MANAGEMENT.pdf` (rendered from the markdown/HTML preview)

### What was done
- Drafted a board-of-directors brief for the Sadhak seeker database / seeker follow-up management system.
- Iterated on tone/content per feedback:
  - Removed “Odisha” framing; used global **Sahaja Yoga / Sadhak** framing.
  - Removed “business” language; replaced with “problems we are solving” / neutral language.
  - Removed “dictation”.
  - Added a **Sahaja Yoga perspective** section (authentic information, right language/location, collective ownership, respectful contact, journey-based measures).
- Added 5 Mermaid diagrams (problem flow, solution flow, operating model, matching/routing, rollout path).
- Rendered/opened HTML preview and produced PDF.

### Notes
- Matching/follow-up architecture described in the brief is partly planned/next-phase (based on `docs/SEEKER_FOLLOWUP_ARCHITECTURE.md`), while current app already supports capture/assignment/follow-up basics.

---

## 2. Sadhak Presentation (HTML Slide Deck)

### Deliverable
- `~/Downloads/seeker-database-presentation.html` (self-contained HTML)

### What was done
- Created a presentation for the seeker database system, initially 15 slides, then rebuilt to an 18-slide visual deck.
- Rebranded presentation to **Sadhak** (no “Sahaja” branding in that presentation).
- Embedded screenshots as base64 from local files:
  - `/Users/manish/Downloads/1.jpeg` … `/Users/manish/Downloads/7.jpeg`
- Added matching-algorithm explanation slides based on approved design in `docs/SEEKER_FOLLOWUP_ARCHITECTURE.md` (language + geo-ring matching, queue/expiry/state machine concept).
- Referenced Claude presentation tutorial URL only as guidance; did not use Claude Slides.

### Constraints / caveats
- Screenshot image contents could not be visually inspected by the model; gallery captions were kept neutral.
- Presentation should be reviewed in browser for visual accuracy/cropping.

---

## 3. Reported Volunteer Role/Auth Bug (Diagnosis)

### Reported symptom
- Volunteer logged in but app treated them as normal `User`.
- User also reported “everyday getting the same speech” (symptom unclear; not tied to a specific code path).

### Code-path diagnosis (verified)
Created: `docs/YUVA_SHAKTI_AND_ROLE_BUG_PLAN.md`

#### Likely/real causes identified
1. **Stale JWT role (design issue):**
   - Role is set at sign-in in `src/app/api/auth/[...nextauth]/options.ts` (JWT/session callbacks).
   - Middleware checks JWT role (`src/middleware.ts`).
   - `src/lib/auth.ts` trusts token/session role.
   - Result: role changes in DB may not reflect until re-login/token refresh.

2. **Admin approval email mismatch (real defect):**
   - `src/app/api/auth/admin/volunteer-requests/[id]/route.ts` updates `User` by exact lowercased email.
   - `User.email` is not normalized/lowercased (`src/models/User.ts`, `src/app/api/auth/register/route.ts`).
   - `VolunteerRequest.email` is lowercased (`src/models/VolunteerRequest.ts`).
   - Result: approval can create/update `VolunteerProfile` but fail to promote the matching `User` role when email casing differs.

3. **Correct reference path:**
   - Invite accept flow is case-insensitive and updates role/profile correctly (`src/app/api/volunteer-invites/[token]/route.ts`).

4. **Secondary drift:**
   - `src/app/api/auth/mobile-session/route.ts` fallback omits role.
   - `src/app/api/auth/google-login/route.ts` uses case-insensitive lookup but can create raw-email/default-role user.

### Planned fix (not implemented)
- Normalize emails (store lowercase) for User/Volunteer flows.
- Make admin approval lookup case-insensitive and verify matched user.
- Refresh JWT/session role from DB (or force re-login) after role changes.
- Add migration/backfill for existing mixed-case emails/role mismatches.
- Fix mobile-session/google-login role/email consistency.

### Status
- Diagnosis/documented only. No runtime reproduction; no code fix applied.

---

## 4. Yuva Shakti Feature Planning

### Product direction
- Add **Yuva Shakti Profile** (personal profile) + **Find Yuva Shakti** (directory/discovery).
- Instagram-like discovery only; **no social feed/chat/likes/follow**.
- Privacy-first: no public phone/email; opt-in visibility.

### MVP fields (proposed)
- Name, username, avatar, city, age group, studying/profession, education/institution, expertise, skills, hobbies, languages, bio, public toggle.

### Prototype work
- Copilot HTML prototype saved as: `docs/yuva-shakti-prototype.html` (opened in browser).
- Updated prototype to match app language/style:
  - Naming: “Yuva Shakti Profile / Find Yuva Shakti” (removed “My Shakti”).
  - Replaced “sevak/sevaks” with “yuva/yuvas” (kept “seva” for service).
  - Aligned to Sadhak app tokens/fonts: Ysabeau + warm palette (`--bg #FBF8F4`, `--surface #FFFFFF`, `--ink #2C2A28`, `--primary #6C5A4A`, `--accent #D9B98F`, etc.).

### Missing input
- User mentioned `spec.md` from Copilot but did not provide its contents.

---

## 5. App UI Structure / Opus Handoff

### Codebase inspection (current state)
Inspected:
- `src/app/layout.tsx` (global shell)
- `src/components/NavBar.tsx` (top nav)
- `src/components/YogiDashboardShell.tsx` (authenticated dashboard shell)
- `constants/index.ts` (nav/footer links)
- `src/app/globals.css`, `tailwind.config.js` (tokens/fonts)
- `src/app/dashboard/page.tsx`
- `src/app/(auth)/add-seeker/page.tsx`
- `src/app/dashboard/seeker-followups/page.tsx`
- `src/app/events/page.tsx`
- `src/app/(auth)/meditate/page.tsx`

#### Current UI findings
- **Global:** sticky top `NavBar`, main content, footer.
- **Top nav:** Home, About (Shri Mataji/Sahaja Yoga/Meditation), Centers, Events, Programs, Contact + language + profile/sign-in.
- **Authenticated shell:** `YogiDashboardShell` has desktop left sidebar and mobile horizontal pill nav (no fixed bottom tab bar in code).
- **Dashboard nav items:** Dashboard, Add a seeker (feature access), Seeker follow-up (feature access), Event registrations, Share your experience, Volunteer with us.
- **No dedicated profile route:** `/dashboard` currently acts as profile/activity hub.

### Main handoff doc created
- `docs/APP_UI_STRUCTURE_AND_YUVA_SHAKTI_PLAN.md`

Contents:
- Current UI structure/routes/nav.
- Target mobile 5-tab IA: **Home | Seekers | Events | Meditate | Profile**.
- Role-based tab rule (Volunteer/Admin => Seekers; Guest/User => Centers; keep 5-tab consistency).
- Placement of Yuva Shakti:
  - **Profile tab** = Profile Hub.
  - **Yuva Shakti Profile** and **Find Yuva Shakti** reachable from Profile Hub / sidebar / related screens (not a 6th bottom tab).
- Screen plans, data model, file map, privacy rules, naming rules, Opus prompt.

### External UI reply integrated
- Source: `/Users/manish/StudioProjects/SahajaYogaTelangana_APP/ui-reply.md`
- Extracted prototype: `docs/yuva-shakti-integrated-prototype.html` (opened in browser).
- Appended finalized decisions to `docs/APP_UI_STRUCTURE_AND_YUVA_SHAKTI_PLAN.md` (section 11).

#### Finalized decisions from ui-reply
- Confirmed 5-tab mobile nav and role behavior.
- Desktop: grouped sidebar; Yuva edit = form + sticky preview; Find Yuva = 3-col grid; detail = mobile bottom sheet / desktop right panel; also routable detail page.
- Confirmed Profile Hub composition and Yuva profile fields/limits.
- Implementation notes: `AppBottomNav.tsx` in layout, `pb-24 lg:pb-0`, shared nav config, route guards, API shape.
- **Data-model recommendation accepted:** separate `YuvaProfile` model (not extending `VolunteerProfile`) because non-volunteer users may also have a Yuva Shakti profile.

---

## 6. Files Created/Updated in This Session

### Created/updated docs & deliverables
- `docs/BOARD_BRIEF_SEEKER_DATABASE_MANAGEMENT.md` — board brief.
- `~/Downloads/BOARD_BRIEF_SEEKER_DATABASE_MANAGEMENT.pdf` — board brief PDF.
- `~/Downloads/seeker-database-presentation.html` — Sadhak presentation.
- `docs/YUVA_SHAKTI_AND_ROLE_BUG_PLAN.md` — role-bug diagnosis + Yuva Shakti MVP + Copilot prompt.
- `docs/yuva-shakti-prototype.html` — Copilot prototype, restyled/renamed for Sadhak.
- `docs/APP_UI_STRUCTURE_AND_YUVA_SHAKTI_PLAN.md` — current UI structure + Yuva Shakti integration plan + Opus handoff + finalized decisions.
- `docs/yuva-shakti-integrated-prototype.html` — extracted integrated prototype from ui-reply.
- `docs/SESSION_WORK_SUMMARY_2026-05-06.md` — this summary.

### Source files inspected (no code changes)
- `src/app/layout.tsx`
- `src/app/globals.css`
- `src/components/NavBar.tsx`
- `src/components/YogiDashboardShell.tsx`
- `src/components/CityPicker.tsx` (context)
- `src/app/dashboard/page.tsx`
- `src/app/dashboard/seeker-followups/page.tsx`
- `src/app/(auth)/add-seeker/page.tsx`
- `src/app/(auth)/meditate/page.tsx`
- `src/app/events/page.tsx`
- `constants/index.ts`
- `src/app/api/auth/[...nextauth]/options.ts`
- `src/app/api/auth/admin/volunteer-requests/[id]/route.ts`
- `src/app/api/volunteer-invites/[token]/route.ts`
- `src/lib/auth.ts`
- `src/middleware.ts`
- `src/models/User.ts`
- `src/models/VolunteerProfile.ts`
- `src/models/VolunteerRequest.ts`
- `src/app/api/auth/mobile-session/route.ts`
- `src/app/api/auth/google-login/route.ts`
- `src/app/api/auth/register/route.ts`
- `docs/SEEKER_FOLLOWUP_ARCHITECTURE.md`

---

## 7. Open Items / Next Steps

1. **Provide missing `spec.md`** (Copilot) so Yuva Shakti field/behavior requirements can be finalized.
2. **Fix role-downgrade bug** before role-gated navigation:
   - normalize/lowercase emails consistently;
   - make admin approval case-insensitive and verified;
   - refresh JWT/session role after role change;
   - fix mobile-session/google-login role+email drift;
   - migrate existing inconsistent records.
3. **Decide product details for Yuva Shakti:**
   - separate `YuvaProfile` model (recommended) vs extend `VolunteerProfile`;
   - Find Yuva Shakti visibility (logged-in only recommended);
   - avatar upload/storage mechanism;
   - username rules and uniqueness.
4. **UI implementation (after decisions):** build `AppBottomNav`, Profile Hub, Yuva Shakti Profile, Find Yuva Shakti, role-aware nav/guards using the Opus handoff docs.
5. **Validate presentation visuals** in browser (screenshots were embedded but not visually inspected by model).
6. **Clarify “same speech” symptom** with a concrete reproduction/screen if it is separate from role downgrade.
