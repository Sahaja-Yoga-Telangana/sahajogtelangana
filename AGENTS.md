# Sahaja Yoga Telangana website (sahajogtelangana) — Project Context

This Next.js app is both the public website (www.sahajayogatelangana.org) and the backend API for the
mobile app in `../app`. Keep the website and the app at the same feature level: never remove a website
feature because the app has it.

## Tech Stack
- Next.js (App Router, pages under `src/app/(auth)/` for authenticated routes)
- MongoDB via Mongoose (`src/models/`)
- NextAuth.js v4 for authentication
- Tailwind CSS with CSS variables (`--ink`, `--muted`, `--primary`, `--surface`, `--border`, `--bg`)
- Utility class `admin-input` for all form inputs (rounded, bordered, themed)
- No component library (no shadcn/ui, MUI, etc.)
- `react-hot-toast` for notifications
- `swr` for data fetching
- `axios` for HTTP calls
- `react-icons/fi` (Feather icons)

## Sheet scanning
`POST /api/ocr` reads seekers from a photo or PDF with AI: Gemini first (paid tier recommended), then
the free OpenRouter vision models when Gemini is missing, fails or finds nobody (images only). Keys: `OPENROUTER_API_KEY`, `GEMINI_API_KEY`.
Sign-in required (it spends AI quota); bodies over ~4.4 MB get 413. Missing names/cities stay blank
for the person to fill in. Browser helpers: `src/lib/scanClient.ts` (shrinks photos to 2000px).

## Sign-up details
Registration (`registerSchema`, web and `/api/auth/mobile-register`) accepts optional `city`, `language`
and `meditationExperienceLevel`. `GET/PATCH /api/me` read and update them (PATCH only changes the
fields it is sent and never returns the password). The app asks for them at sign-up and, for accounts
without a city, right after sign-in.

## Role System
| Role | Description |
|------|-------------|
| `User` | Signed-in seeker. Sees and registers for seeker events only |
| `Yogi` | Sahaja Yogi. Sees and registers for all events. No access to seeker data |
| `Volunteer` | Yogi features + seeker management (seeker list, follow-ups, assignments), creates events and manages their own |
| `Admin` | Full access, admin panel, manages every event |

Roles live in `src/lib/roles.ts` (`USER_ROLES`, `normalizeRole`). `hasFeatureAccess()` means
"may see seeker data" and is **Admin and Volunteer only** (Yogis were removed so they don't see seeker
phone numbers). Yogi-event visibility is a separate check: `canSeeYogiEvents()` in `src/lib/eventAccess.ts`.

### Authentication (website and app share the same API)
- `getRequiredSession()` in `src/lib/auth.ts` accepts either the NextAuth browser cookie or the app's
  `Authorization: Bearer <token>` (signed with `NEXTAUTH_SECRET`; no fallback secret in production).
- It reads the user's **role fresh from the database** on every call, so promotions and demotions apply
  immediately even though app tokens last 30 days.
- `requireAdminSession()` = `getRequiredSession()` + role `Admin`. Every `/api/auth/admin/*` route uses one
  of these two helpers, so all admin routes work from the app. Do not call `getServerSession` directly in a
  route: it only sees browser cookies.
- There is no self-service way to create an admin. Promote people from Admin → Users (website or app).
  The old `/create-admin`, `/api/auth/create-admin`, `/api/auth/admin/signup` and `/api/auth/debug` were
  removed on 2026-12-05 because anyone could call them.

### Access Control
- `src/middleware.ts`: `/admin/*` needs Admin; seeker-management pages need `hasFeatureAccess`.
  `/add-seeker` is open to **every signed-in user** (any role can add seekers they met; only
  Volunteers/Admins can see them afterwards). `POST /api/auth/add-seeker` returns only the records it created.
  (Admin/Volunteer); the personal dashboard pages need any signed-in user.
- Navigation for each role is defined once in `src/lib/navigation.ts` (used by `YogiDashboardShell`).

## Events
Rules live in `src/lib/eventAccess.ts` (the app has a matching copy in `app/src/lib/eventAccess.ts`).
- `audience`: `seekers` (open to everyone) or `yogis` (Sahaja Yogis only). Legacy events without it:
  `public_program` counts as seekers, other types as yogis.
- `state`: an Indian state or `Online`. Legacy events count as Telangana. Online events show under every state.
- Guests and `User`s only see/register for seeker events; Yogi/Volunteer/Admin see both.
- Admin and Volunteer create events; Admins manage any event, Volunteers only their own (`createdBy`).
- The public website lists Telangana + Online events only (`&state=Telangana`); the app filters by state.
- Subscriber emails (`/api/events/[id]/notify`) only go out for seeker events in Telangana or Online.

## UPI payments (events)
- Per event: "Collect payment via UPI" (`Event.collectUpiPayment`), used only once an Admin has set the
  trust's UPI ID on `/dashboard/payments` (`PaymentSettings`). Otherwise registration keeps the typed
  transaction number.
- An event can have its own UPI ID (`Event.upiId`/`upiPayeeName`, Admins only via `sanitizeEventInput`
  `canSetPaymentAccount`); empty means the trust's. `paymentAccountFor()` picks it. Each Payment stores the
  `upiId` it was asked for, and `ownAccount: true` payments are never matched against the trust's bank
  records; reviewers confirm them by hand.
- Registering creates `Payment` (`src/models/Payment.ts`) as `awaiting`, with a unique amount in paise
  (₹2,600.37; partial unique index on open amounts) and a code (`SYT-4K7Q`). The response carries the
  payment and its `accessKey`; payers come back via `/pay/[id]?key=` (emails, My registrations).
- Proof: `POST /api/payments/[id]/proof` with the UTR (from the app's UPI result or typed) and/or a
  screenshot → `pending`, emails a "payment to be confirmed" ticket (they can attend with it).
- Confirmation only from the bank's records: Admin uploads the statement (CSV/Excel,
  `src/lib/bankStatement.ts`), stored as `BankCredit`; matched by UTR, or by the unique amount
  (`recordBankCredit` in `src/lib/payments.ts`). Mismatches become `problem`. Admins (all events) and the
  event's Volunteer confirm or reject by hand on `/dashboard/payments`. Receipts email on confirmation.
- Unpaid payments expire after 48 hours (`releaseExpiredPayments`, run lazily). Registrations mirror the
  status in `EventRegistration.paymentStatus`; receipts and PDFs show it.
- Never accept the payer's screenshot or UPI-app result alone as proof.

## Admin API (used by the website's /admin pages and the app's Admin screens)
All under `/api/auth/admin/`: `analytics`, `users`, `seekers`, `volunteers`, `volunteer-requests`,
`volunteer-assessments`, `event-requests`, `feature-requests`, `testimonials`, `messages`, `centers`,
`school-programs`, `corporate-requests`, `document-uploads`, `outreach`, `yuva-profiles`. Registrations: `GET /api/event-registrations`.
- `seekers` PATCH and `volunteers/[id]` PATCH overwrite every field they know about: always send the full record back.
- `src/lib/adminAnalytics.ts` is shared by `/admin/analytics` and `GET /api/auth/admin/analytics`.

## City / District System (New)
### Dataset
- File: `src/data/indian-districts.ts`
- 795 entries covering all Indian districts
- Each entry: `{ name, state, zone, neighboringStates }`
- Zones: North, South, East, West, Central, NorthEast

### CityPicker Component
- File: `src/components/CityPicker.tsx`
- Searchable dropdown, filters by city name or state
- Keyboard navigation (arrows, Enter, Escape)
- Click-outside to close
- Props: `value`, `onChange`, `placeholder`, `required`, `className`, `error`

### Forms updated to use CityPicker
| Route | Page |
|-------|------|
| `/volunteer` | Volunteer interest form |
| `/seeker-registration` | Public seeker registration |
| `/add-seeker` | Manual batch entry, any signed-in user |
| `/add-seeker/upload` | Scan or upload: photo/PDF read by `/api/ocr`, CSV parsed; edit, then save. Falls back to "send to the team" (`/api/document-uploads`) |
| `/add-seeker/scan` | Redirects to `/add-seeker/upload` |
| `/dashboard` | User profile edit |
| `/corporate-register` | Corporate program registration |
| `/school-programs` | School program registration |
| `/admin/add-center` | Add/edit meditation center |
| `/admin/volunteers` | Add/edit volunteer |
| `/experience` | Share experience form |

## Volunteer Invite System (New)
One-time referral links for existing volunteers to onboard other registered users.

### Flow
1. **Existing Volunteer** goes to `/volunteer` → clicks "Generate Invite Link"
2. System creates unique 48-byte hex token → returns `https://site.com/invite/<token>`
3. Volunteer shares link via WhatsApp or anywhere
4. **Friend** (already registered user, role `"User"`) clicks link
5. `/invite/[token]` page checks auth, validates token, shows accept button
6. On accept: `User.role` → `"Volunteer"`, `VolunteerProfile` created, token marked `"used"`
7. Link is dead — one-time use only

### Files
| File | Purpose |
|------|---------|
| `src/models/VolunteerInvite.ts` | Mongoose schema (`token`, `createdBy`, `status`, `usedByEmail`, `usedAt`) |
| `src/app/api/volunteer-invites/route.ts` | `GET` (list) + `POST` (generate) — volunteer-only |
| `src/app/api/volunteer-invites/[token]/route.ts` | `GET` (validate) + `POST` (accept) |
| `src/app/invite/[token]/page.tsx` | Public landing page with states: loading / not_found / used / already_volunteer / success / ready |

### Volunteer Page (`/volunteer`)
- **If user is Volunteer/Admin**: Shows "Refer a Friend" section (generate link, copy, invite history) at top + profile form below
- **If user is "User"**: Shows existing volunteer interest form only

### Admin Approve Fix
Admin approving a volunteer request now also updates `User.role` → `"Volunteer"` (previously only created `VolunteerProfile`).

## Import Aliases
- `@/*` → `./src/*` (configured in `tsconfig.json` paths)

## Design System — "Warm Editorial Serenity" (applied P0–P6)
Full spec: `docs/UI_REVAMP_PLAN.md`. Token source of truth: `src/app/globals.css`.

### Palette (CSS variables, `bg-[color:var(--x)]` / `text-[color:var(--x)]`)
- `--bg` ivory paper `#FBF7F0`, `--surface`/`--surface-2`/`--surface-3` cards, `--ink` espresso `#292420`, `--muted`
- `--primary` espresso-brown (buttons), `--accent` bronze/gold `#C29A5E` (eyebrows, rules, diamonds), `--border`/`--border-strong`
- `--danger`, `--success` for form errors/confirmations; dark mode via `.dark` overrides of the same variables
- NO hardcoded hex colors anywhere (enforced; use tokens)

### Typography
- Display: `font-display` → Fraunces (loaded via next/font, `--font-display`) for h1/h2/section titles: `text-[clamp(...)] font-display leading-[1.1] tracking-[-0.015em]`
- Body: `font-sans` → Ysabeau; `--font-telugu` for Telugu fallback
- `.eyebrow` = small uppercase gold kicker above every section heading

### Buttons & Inputs
- `.btn` base + `.btn-primary` (espresso), `.btn-secondary`, `.btn-ghost`, `.btn-lg`, `.btn-sm`, `.btn-disabled` (or `.btn:disabled`)
- `.admin-input` for ALL form inputs/selects/textareas; error state = `!border-[color:var(--danger)]`

### Shapes
- Radius tokens: `rounded-[var(--radius-sm/md/lg/xl)]` (14/20/24/32); `.arch` for arch-cropped portraits
- Shadows: `shadow-card/soft/panel/pop` (Tailwind tokens in `tailwind.config.js`)

### Motion (zero-dependency, IntersectionObserver + CSS)
- `src/components/motion/`: `Reveal` (fade/slide/scale), `MaskedReveal` (word-by-word text), `CountUp`, `Parallax`, `Marquee`, `useInView`
- `.masked-reveal-word/.masked-reveal-inner`, `[data-reveal]` + `.is-visible`, `.marquee-track` with `marquee-scroll`
- `prefers-reduced-motion` renders everything static — never break this
- Client components only; server pages can embed them (import is fine)

### Page conventions
- Section rhythm: `py-[clamp(56px,7vh,80px)]`, containers `mx-auto max-w-[1200px] px-[var(--gutter)]`
- Section header = `.eyebrow` + Fraunces `h2` + gold rule/diamond (`h-[2px] w-12 bg-[color:var(--accent)]` + rotated diamond)
- Bullet lists use gold rotated diamonds: `h-1.5 w-1.5 rotate-45 bg-[color:var(--accent)]`
- Auth pages use the sanctum split: arch portrait panel (hidden on mobile) + form card
- `#8A1457`/`#5B2C41` maroon and `#E39321` orange were replaced by `--primary`/`--accent` (P4/P6)

## Key Patterns
- Forms use plain React `useState` with custom `onChange` handlers (no react-hook-form)
- Each page with form has a local `Field` or `Input` wrapper component at the bottom
- CSS variables for theming: `var(--ink)`, `var(--muted)`, `var(--primary)`, `var(--surface)`, `var(--border)`, `var(--bg)`
- `admin-input` class for standard input styling
- `btn btn-primary` for primary buttons (`.btn` system, not `admin-btn-primary`)
- `rounded-[var(--radius-*)]` for card containers

## Build / Run / Test
```bash
npm run dev        # Development
npx next build     # Production build
npx vitest run     # Unit + integration tests (mongodb-memory-server, no real database)
```
Use Node 24 (`/opt/homebrew/bin/node`); the nvm default on this machine is Node 16, which can't run Vitest.
Integration tests in `tests/integration/` mock `next/headers` / `getRequiredSession` to act as a given user.

## Deploy
- Production: `vercel deploy --prod --yes` (Vercel project `sahajogtelangana`). Pushing to `mainline`
  only makes a preview deploy. Deploy only when asked.
- Local servers can't use a local mongod (`src/database/mongo.config.ts` forces TLS); for end-to-end
  testing use a throwaway database on the Atlas cluster, never the production one.

## Pre-existing Build Warnings (safe to ignore)
- `/api/auth/mobile-session` dynamic server error (uses `request.cookies`)
- `/_error` page not found (Next.js internal)
