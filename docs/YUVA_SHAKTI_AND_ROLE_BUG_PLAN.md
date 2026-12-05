# Sadhak — Role-Downgrade Bug + Yuva Shakti Profile Plan

**Date:** 2026-12-05  
**Status:** Analysis verified against current codebase; implementation not started.

---

## A. Volunteer role seen as "User" — verified analysis

### Confirmed root causes (code evidence)

| # | Cause | Evidence | Severity | Repro |
|---|---|---|---|---|
| 1 | **Stale JWT role (primary)** | `src/app/api/auth/[...nextauth]/options.ts:52-67` copies `role` into JWT only when `user` exists (sign-in). `:81` session returns `token.user` as-is. Middleware checks JWT role (`src/middleware.ts:16,26-27,52-53`). `getRequiredSession` also trusts token/session role (`src/lib/auth.ts:55,76,101`). | High | Admin approves volunteer (`src/app/api/auth/admin/volunteer-requests/[id]/route.ts:44-47` sets DB `role:"Volunteer"`) while volunteer is logged in -> JWT still has `"User"` until sign-out/sign-in or expiry. Same for any role promotion. |
| 2 | **Admin-approval email mismatch (real bug)** | Approval does `User.findOneAndUpdate({ email: requestRecord.email.toLowerCase() }, { $set: { role: "Volunteer" } })` (`src/app/api/auth/admin/volunteer-requests/[id]/route.ts:44-47`) — exact string equality on a lowercased value. `User.email` is not normalized (`src/models/User.ts:10-15`, no lowercase/setter). Register stores validated email as-is (`src/app/api/auth/register/route.ts:26,39`; schema only validates format `src/validator/authValidationSchema.ts:5`). Credentials/NextAuth lookups are case-sensitive (`options.ts:35,55,105`; `register.ts:26`). `VolunteerRequest.email` is lowercased (`src/models/VolunteerRequest.ts:15-20`). | High | User registered as `Name@Email.com`, volunteer request stored as `name@email.com` -> approval updates 0 rows, user stays `User`. |
| 3 | **Case drift across auth paths (secondary)** | Sign-in creates user by exact email (`options.ts:35-45`); mobile google-login finds by case-insensitive regex (`src/app/api/auth/google-login/route.ts:40-48`) but creates new user with raw email; mobile-session returns `token.user` or fallback without role (`src/app/api/auth/mobile-session/route.ts:31-37`). | Medium | Duplicate/confusing identities across login methods; role appears inconsistent. |
| 4 | **No role refresh on session use** | `jwt` callback never re-reads DB after initial sign-in. `getRequiredSession` only fills missing `id/role` when `!session.user.id` (`src/lib/auth.ts:97-104`), not when role changed. | High | Any legitimate role change is invisible until re-auth. |

### Not the cause (ruled out by code)
- Invite acceptance path is correct for case: uses `exactEmailMatch(normalizeEmail(...))` and saves role (`src/app/api/volunteer-invites/[token]/route.ts:71-89`).
- No code demotes Volunteer/Admin back to `User` except initial account creation defaults.
- Middleware `hasFeatureAccess` normalizes case (`src/lib/roles.ts`), so casing of stored role value is not the issue.

### Minimal fix plan (YAGNI)

1. **Normalize email everywhere (write + read)**
   - Add shared `normalizeEmail()` use in: register (`route.ts`), NextAuth `signIn`/`jwt`/`authorize` (`options.ts`), google-login, volunteer-requests, admin approval/rejection lookup, any user lookup by email.
   - Store `email: normalizeEmail(output.email)` on create; keep unique index.
   - Migration: lowercase all `users.email`, `volunteerprofiles.email`, `volunteerrequests.email`; detect duplicates before merge.

2. **Fix admin approval lookup**
   - Change `src/app/api/auth/admin/volunteer-requests/[id]/route.ts:44-47` to case-insensitive match (`exactEmailMatch(normalizeEmail(requestRecord.email))`) or normalized equality on normalized field.
   - Check `matchedCount`; return warning if no User row promoted (profile may still be created — decide policy).

3. **Refresh role from DB (small-app safe)**
   - In `jwt` callback: when token has email, periodically re-read `User.role` (e.g. every 5-10 min via `token.roleCheckedAt`, or on `trigger === "update"`). Update `token.user.role/id`.
   - Keep sign-in path as source of initial truth.
   - Alternative (simpler): refresh role on every `jwt` callback for this app size; measure later.
   - After admin approval / invite accept, client can call `update()` (NextAuth) to force JWT refresh.

4. **Harden identity**
   - Register: reject/normalize case-insensitively before create (already checks, but normalize stored value).
   - Consider one-time script to merge case-variant duplicate User docs (keep highest privilege role; re-point references).

5. **Observability**
   - Log when role defaulted to `User` due to missing DB user; log approval with `matchedCount`.

### Acceptance checks
- Promote a mixed-case-email user to Volunteer while they are logged in -> access works after session refresh (or next request, per chosen strategy) without manual DB edit.
- Admin approval updates the correct User record regardless of email casing.
- No duplicate User created by OAuth/mobile for existing email casing variants.
- Middleware and API role checks agree.

---

## B. Yuva Shakti profile & directory — implementation spec

### Goal
Give each volunteer (Yuva Shakti) a simple personal profile and a searchable directory so sevaks can find and connect with each other. Discovery/community, not a social feed.

### Non-goals (MVP)
No posts/feed, no DMs/chat, no likes/follow graph, no public phone/email, no DOB public display, no complex recommendation engine.

### Personas
- **Yuva Shakti / Volunteer:** creates profile, wants to be discoverable by skills/interests/city.
- **Other volunteer/sevak:** searches directory to find someone for seva (music, tech, language, local follow-up).
- **Admin:** moderates visibility/abuse, can deactivate.

### MVP data model

Extend `VolunteerProfile` (preferred, avoids parallel identity) with optional profile fields. Existing fields remain compatible.

```ts
// VolunteerProfile additions
userId: { type: ObjectId, ref: "User", index: true, unique: true, sparse: true },
username: { type: String, trim: true, lowercase: true, unique: true, sparse: true }, // /^[a-z0-9._]{3,30}$/
displayName: { type: String, trim: true, default: "" },
avatarUrl: { type: String, trim: true, default: "" },
bio: { type: String, trim: true, maxlength: 280, default: "" },
ageGroup: { type: String, enum: ["", "13-17","18-24","25-34","35-44","45+"], default: "" },
studyingAt: { type: String, trim: true, default: "" },      // college/school
graduation: { type: String, trim: true, default: "" },
expertise: { type: [String], default: [] },                    // skills
hobbies: { type: [String], default: [] },
languages: { type: [String], default: [] },
isPublic: { type: Boolean, default: false },
contactPreference: { type: String, enum: ["none","whatsapp_request"], default: "none" },
updatedAt: { type: Date, default: Date.now }
```

Indexes: `username` unique sparse, `userId` unique sparse, text index on `displayName username city expertise hobbies interests bio` (or regex search for MVP), compound `{isPublic:1, city:1}`.

Migration: backfill `userId` from `User.email` match; generate username suggestion from name+suffix.

### API design

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/api/shakti-profile/me` | Volunteer/Admin | Own profile (full) |
| PUT | `/api/shakti-profile/me` | Volunteer/Admin | Create/update own profile; validate username uniqueness |
| GET | `/api/shakti-directory` | logged-in feature access | Search/list public profiles. Query: `q, city, skill, interest, language, page, limit` |
| GET | `/api/shakti-directory/[username]` | logged-in feature access | Public profile detail |
| PATCH | `/api/auth/admin/shakti-profiles/[id]` | Admin | moderation: set `isPublic`, deactivate |

Rules:
- Never return `email`, `phone`, private fields in directory responses.
- Directory only returns `isPublic: true` and active volunteers.
- Rate-limit search endpoint.
- Validate avatar URL/domain or use controlled upload endpoint.
- Pagination default 20, max 50.

### UI (mobile-first, existing Sadhak style)

Use existing `YogiDashboardShell`, `admin-input`, CSS vars, Tailwind, `react-hot-toast`, `react-icons/fi`.

1. **My Shakti Profile** (`/dashboard/shakti-profile` or section in volunteer page)
   - Avatar, display name, username, city (CityPicker), age group, studying/graduation, expertise chips, hobbies chips, languages, bio, public toggle.
   - Preview card. Save button. Empty-state prompt: "Complete your profile so other sevaks can find you."

2. **Find Shakti** (`/dashboard/shakti-directory`)
   - Search bar (name/username/skill).
   - Filter chips: city, skill, language, interest.
   - Result cards: avatar, name, username, city, top skills/hobbies (max 3 chips).
   - Tap -> profile detail page.

3. **Profile detail** (`/dashboard/shakti-directory/[username]`)
   - Public fields only. "Request contact" only if enabled later; MVP can show no contact action.

### Privacy/safety
- Public by explicit opt-in (`isPublic` default false).
- No email/phone exposed.
- Report/moderation path (admin toggle) in v1.1.
- Content limits (bio length, max tags).

### Rollout
- **P1:** schema + migration + My Profile (save/view own).
- **P2:** directory list/search + profile detail.
- **P3:** avatar upload polish, moderation, contact-request workflow.

### Acceptance criteria
- Volunteer can create/edit profile with unique username.
- Public profiles appear in directory; private do not.
- Search by name/username/city/skill returns expected results.
- No private contact fields leak in API responses or UI.
- Non-volunteer cannot edit Shakti profile.

---

## C. Prompt to paste into Copilot (GPT-5.5) for UI/prototype/research

Use this when you want the sandbox Copilot model to produce UI/design artifacts or a deeper spec. It includes real codebase context.

```text
You are designing for "Sadhak", a Next.js 14 App Router + MongoDB/Mongoose + NextAuth v4 + Tailwind app (no shadcn). Use existing patterns: CSS vars (--ink,--muted,--primary,--surface,--border,--bg), admin-input/admin-btn-primary classes, rounded-[28px/32px] cards, react-hot-toast, react-icons/fi, SWR/axios, plain useState forms, YogiDashboardShell for dashboard pages. Roles: Admin/Yogi/Volunteer/User; feature access via hasFeatureAccess (src/lib/roles.ts). VolunteerProfile exists (src/models/VolunteerProfile.ts: name,email,phone,city,roles,assignments,availability,staffingFocus,notes,isActive). Dashboard routes live under src/app/(auth)/dashboard and src/app/dashboard.

Design a mobile-first "Yuva Shakti" feature (volunteer community directory, NOT a social feed):
1) My Shakti Profile page: avatar, username, display name, city (CityPicker), age group, studying/graduation, expertise/skills tags, hobbies tags, languages, short bio, public/private toggle, save/preview. Calm, respectful, Sahaja/Sadhak tone.
2) Find Shakti directory: search + filters (city/skill/language/interest), profile cards, empty state, loading skeleton.
3) Public profile detail page: avatar, name, city, skills/hobbies/languages, bio, no private contact.

Deliver: information architecture, component breakdown, responsive layout spec, microcopy, empty/error states, and a clickable HTML/Tailwind prototype (single file) using the Sadhak visual style (maroon/gold/cream). Keep it simple and privacy-first (no public phone/email). Also list API endpoints and Mongoose fields needed, aligned with extending VolunteerProfile (add userId,username,displayName,avatarUrl,bio,ageGroup,studyingAt,graduation,expertise,hobbies,languages,isPublic,contactPreference,updatedAt).
```

---

## Recommended next action

1. **Fix bug first (small, high value):** normalize emails + fix admin approval lookup + add JWT role refresh.  
2. **Then P1 Yuva Shakti:** schema extension + My Profile page + save API.  
3. Use the Copilot prompt above for UI prototype/options; bring the output back here and I’ll implement against the real codebase.
