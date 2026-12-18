# Faizan Service — Firebase & Cloud Database Setup

**Faizan Service** shares one live Firebase Authentication & Cloud Firestore backend across both the website and the Windows 64-bit Desktop app.

## 1. Provisioned Firebase Environment
- **Project ID**: `gen-lang-client-0449190160`
- **Firestore Database ID**: `ai-studio-zaviai3-48ce43e5-31d9-45f9-961a-4c14e4124af2`
- **Bootstrapped Owner Account**: `opc04382@gmail.com` (requires `email_verified == true`)
- **Configuration File**: `firebase-applet-config.json` (read at build time and explicitly bound via `getFirestore(app, firebaseConfig.firestoreDatabaseId)` in `src/lib/firebase.ts`).

## 2. Firestore Collections & Security Architecture
Full schema definitions live in `firebase-blueprint.json`, threat controls in `security_spec.md`, and deployed enforcement rules in `firestore.rules`.

- `/appConfig/public` — Website branding, support contact info, release metadata, pricing label, and announcement banner (public read, Admin write).
- `/admins/{uid}` — Role-based access assignments (`owner` / `admin`) managed only by verified admins (`opc04382@gmail.com` bootstrapped in rules).
- `/users/{uid}` — Non-sensitive AI companion preferences (`displayName`, `selectedCharacter`, `selectedVoiceGender`, `pushToTalkKey`, onboarding status) synced across desktop & browser.
- `/users/{uid}/private/settings` — Owner-only PII (`email`) and AI provider preferences (`aiProvider`, `customEndpointUrl`, `voicePitch`, `voiceRate`, `speechLanguage`).
- `/users/{uid}/memories/{id}` — Synced persistent user memory vault (`fact`, `preference`, `goal`, `note`).
- `/users/{uid}/skills/{id}` — Synced skills & trigger phrases (`prompt`, `focus-timer`, `quick-note`, `system-tip`).
- `/users/{uid}/conversations/{id}` — Cloud conversation history with character & voice metadata.
- `/faqItems/{id}` — Dynamic FAQ & announcement entries (public read, Admin write).
- `/reviews/{id}` — Community reviews (`approved` status publicly readable; `pending`/`rejected` restricted to author or Admin).
- `/purchaseProofs/{id}` — Proof submissions (`pending`/`approved`/`rejected`) restricted to submitter & Admin.
- `/supportTickets/{id}` — Support inquiries restricted to submitter & Admin.

## 3. Enabling Sign-In Providers
- **Google Sign-In**: Pre-enabled during provisioning. Users click **Continue with Google** on either the Website or Desktop App.
- **Email / Password Sign-Up & Login**:
  1. Open Firebase Console -> **Authentication** -> **Sign-in method**.
  2. Click **Add new provider** -> **Email/Password** -> Enable and Save.
  3. All email-registered accounts require email verification (`email_verified == true`) before Firestore read/write access is granted.

## 4. Server-Side Cloud AI Setup
The Express backend (`server.ts`) proxies AI requests safely at `POST /api/ai/chat`:
1. Configure `GEMINI_API_KEY` in the runtime environment (never committed or exposed in client code).
2. For packaged Electron Windows desktop users connecting remotely, set `VITE_CLOUD_API_BASE_URL` before building `dist/` (or enter your deployed Faizan Service Cloud URL in **Desktop App -> Settings & AI**).

## 5. Backups & Disaster Recovery
- Enable scheduled daily Firestore exports in Google Cloud Console (`Firestore -> Import/Export`) targeting a restricted GCS bucket.
- Never delete `firebase-applet-config.json` without backing up the `firestoreDatabaseId` binding.
