# Sahaja Yoga Telangana website

The public website at [www.sahajayogatelangana.org](https://www.sahajayogatelangana.org), and the backend API
for the Sahaja Yoga mobile app (the `app` repository). Built with Next.js 14 (App Router), NextAuth.js and MongoDB.

Working notes for contributors and AI agents (roles, auth, events, admin API, design system) are in
[AGENTS.md](AGENTS.md).

## Project structure

- `src/app`: pages and API routes (`src/app/api`). Admin pages are under `src/app/admin`, admin APIs under `src/app/api/auth/admin`.
- `src/components`: reusable UI components
- `src/lib`: shared logic (auth, roles, event access rules, analytics)
- `src/models`: Mongoose schemas
- `src/database`: database connection
- `src/validator`: form validation schemas
- `tests`: Vitest unit and integration tests

## Setup

1. Install dependencies: `npm install`
2. Create `.env.local` (or run `vercel env pull .env.local`). The essentials:
   ```
   MONGO_URL=mongodb+srv://...
   NEXTAUTH_SECRET=...            # required; also signs the app's sign-in tokens
   NEXTAUTH_URL=http://localhost:3000
   GOOGLE_CLIENT_ID=...           # Google sign-in
   GOOGLE_CLIENT_SECRET=...
   SMTP_HOST=... SMTP_PORT=... SMTP_USER=... SMTP_PASSWORD=...   # outgoing email
   ```
   Other optional keys (Cloudinary, Google Maps, SY centers widget, OpenRouter/Gemini) are read from
   `process.env` in `src/`.
3. Run the development server: `npm run dev` and open http://localhost:3000

Use Node 24.

## Sign-in and admins

- People sign in with email and password or Google.
- The mobile app uses the same accounts and sends a Bearer token that every API route accepts.
- There is no sign-up page for admins: an existing admin promotes someone under **Admin → Users**, on the website or in the app.

## Tests

```bash
npx vitest run
```

Integration tests run against an in-memory MongoDB, never a real database.

## Deploy

The site runs on Vercel, project `sahajogtelangana`:

- Pushing to `mainline` creates a preview deployment.
- `vercel deploy --prod --yes` deploys to production.
