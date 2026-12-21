# Zavi AI Firebase to Supabase migration

## Target project
- Project: ZAVI AI
- Project ref: jqfftncirnnbcwadoawu
- Region: Asia Pacific (Mumbai)
- URL: https://jqfftncirnnbcwadoawu.supabase.co

## Safety rules
1. Firebase remains the live authentication and data source until the full migration is tested.
2. Do not delete or modify Firebase data during export or validation.
3. Never put a Supabase service-role key in Vite variables, renderer code, or a Windows EXE.
4. Supabase Auth user IDs are UUIDs. Firebase UIDs cannot safely be copied into UUID foreign keys.
5. Firebase password hashes cannot simply be copied into Supabase Auth. Users need a secure account-claim/password-reset flow or a verified-email migration bridge.
6. Import data only after mapping each Firebase identity to a Supabase Auth user ID. Keep the mapping file private and outside Git.
7. Validate counts and sample records before switching reads and writes. Keep a rollback window.

## Current stage
- Supabase client bootstrap and user-scoped Memory and Skills data functions are added.
- Existing Supabase tables include profiles, conversations, messages, paired_devices, user_settings, Pro settings, user_memories, user_skills, voice_catalog, media_assets and app_runtime_settings.
- Existing UI still uses FirebaseContext and Firebase dataService. This branch does not switch the UI before Auth and all data domains are migrated.
- Existing Firebase project and data remain unchanged.

## Required next steps
1. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in a local .env.local file. Never commit .env.local.
2. Configure Supabase Auth providers (Email and Google OAuth redirect URLs).
3. Export Firebase data server-side with Firebase Admin credentials stored outside the repository. Back up profiles, settings, memories, skills, conversations, FAQs, reviews, support tickets, purchase proofs and admin records.
4. Create or claim Supabase Auth accounts and a private Firebase-UID to Supabase-UUID mapping.
5. Import profiles/settings, memories/skills, conversations/messages, devices, then CMS/support/admin records.
6. Establish and test RLS policies for every table. Admin roles must be assigned only by trusted server-side operations.
7. Migrate application services and auth context, then run typecheck, build, sign-in and data-isolation tests.
8. Switch production to Supabase only after successful verification. Retain Firebase backup through the rollback window.

## Compatibility note
The current app uses Firebase UIDs as document IDs throughout its UI and service layer. Supabase uses UUID foreign keys to auth.users. Identity mapping is mandatory; a direct UID copy is not valid.
