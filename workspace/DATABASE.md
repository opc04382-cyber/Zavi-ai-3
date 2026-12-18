<instructions>
This file tracks your database decisions, conventions, and preferences.
Keep entries sorted in DESC order (newest first).
</instructions>

<database>
# Database Decisions & Conventions

## 2026-12-18 (Faizan Service Firebase Integration)
- Migrated all persistence, authentication, admin RBAC, user memories, skills, conversations, FAQs, reviews, purchase proofs, and support tickets from local/Anima storage to **Firebase Authentication** and **Cloud Firestore** (`ai-studio-zaviai3-48ce43e5-31d9-45f9-961a-4c14e4124af2`).
- Bootstrapped primary owner email `opc04382@gmail.com` directly in `firestore.rules` with `email_verified == true` enforcement and Master Gate subcollection checks.
- Isolated PII (`email`, private endpoint URLs, voice settings) under `/users/{uid}/private/settings` so public profile queries never leak private emails.
- Server-side Cloud AI runs via Express `POST /api/ai/chat` using `process.env.GEMINI_API_KEY` and `@google/genai` (`gemini-4-hydrogen`) without exposing credentials to browser or Electron clients.
</database>
