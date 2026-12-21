# Zavi AI — Supabase setup and release notes

## Runtime database
The app now uses Supabase Auth and the Supabase Postgres Data API for the active profile, settings, memories, skills, conversations, FAQs, reviews, purchase proofs, support tickets, and administrator-role workflows. The Firebase runtime configuration and Firebase SDK dependency have been removed from this branch.

The Vite client uses only:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Never put a Supabase service-role or secret key in `VITE_*`, the desktop renderer, or a committed environment file. The publishable key in `.env.production` is designed for public client use; RLS is the security boundary.

## Required one-time dashboard setup
1. Open Supabase Dashboard → Authentication → URL Configuration.
2. Set the Site URL to `https://faizanservice.online`.
3. Add `https://faizanservice.online/**` to the Redirect URLs allow list.
4. Under Authentication → Providers, confirm Email is enabled. Email confirmation is expected; configure a reliable SMTP provider before public launch.
5. Under Authentication → Security and Protection, enable leaked-password protection.
6. To use Google sign-in, configure the Google provider with a Google OAuth Client ID and Client Secret. The Supabase callback URI is `https://jqfftncirnnbcwadoawu.supabase.co/auth/v1/callback`. The old Firebase OAuth configuration is not a substitute for the Supabase provider secret.

## Existing accounts and data
Firebase users, passwords, and Firestore records were not imported. Firebase password hashes cannot be safely copied as if they were Supabase credentials. Users must create/verify a Supabase account or go through a separate verified account-claim/password-reset migration. The existing Supabase Auth user was unconfirmed at the time of the audit; use the app's resend-verification action and confirm the inbox link before signing in.

## Windows build
The `Zavi AI Windows Build` GitHub Actions workflow runs install, TypeScript, lint, Vite build, and Windows NSIS packaging. It uploads `Zavi-AI-Setup.exe` as an artifact only if every step succeeds. A source ZIP is not a tested installer. Do not distribute an installer until the workflow succeeds and sign-in, email verification, admin access, and core data CRUD have been tested on Windows.
