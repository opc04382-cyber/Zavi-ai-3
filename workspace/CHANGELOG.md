<instructions>
## 🚨 MANDATORY: CHANGELOG TRACKING 🚨

You MUST maintain this file to track your work across messages. This is NON-NEGOTIABLE.

---

## INSTRUCTIONS

- **MAX 5 lines** per entry - be concise but informative
- **Include file paths** of key files modified or discovered
- **Note patterns/conventions** found in the codebase
- **Sort entries by date** in DESCENDING order (most recent first)
- If this file gets corrupted, messy, or unsorted -> re-create it. 
- CRITICAL: Updating this file at the END of EVERY response is MANDATORY.
- CRITICAL: Keep this file under 300 lines. You are allowed to summarize, change the format, delete entries, etc., in order to keep it under the limit.

</instructions>

<changelog>
- 2026-12-18: Upgraded Zavi AI Windows distribution system: added dedicated official `#download` DownloadPage with version/release metadata and zero developer instructions, added live GitHub Releases verification (`releaseService.ts`) that withholds download URLs until `Zavi-AI-Setup.exe` is uploaded and verified, upgraded `.github/workflows/build-windows.yml` to build + publish releases with `SHA256SUMS.txt`, refined `electron-builder.yml` NSIS options, and added Super Admin release controls (`src/components/DownloadPage.tsx`, `src/lib/releaseService.ts`, `src/lib/download.ts`, `src/components/admin/SuperAdminPanel.tsx`, `.github/workflows/build-windows.yml`).
- 2026-12-18: Converted Zavi AI into a Windows 10/11 Electron desktop application with offline/desktop `@animaapp/playground-react-sdk` fallback, fixed invisible section headings, replaced blocking `window.prompt`/`window.alert` with in-app ProofSubmissionModal/LocalAuthModal/AppNotificationBanner, wired interactive push-to-talk keycap, generated Windows `.ico`/`.png` icons, and configured `electron-builder.yml` + GitHub Actions for `Zavi_AI_Setup.exe` (`electron/main.cjs`, `electron/preload.cjs`, `electron-builder.yml`, `src/lib/animaFallback.ts`, `src/components/ProofSubmissionModal.tsx`, `src/components/LocalAuthModal.tsx`).
- 2026-12-18: Ran and validated SDK auth + owner verification regression QA for super-admin flow (login/logout, owner email+code gate, hash-route exits, and refresh gating behavior) with no source-code defects found (`src/components/admin/SuperAdminPanel.tsx`, `src/App.tsx`).
- 2026-12-18: Migrated auth/data flows to Anima Playground React SDK by adding provider + dependency, replacing super-admin auth/proof queue with `useAuth/useQuery/useMutation`, enabling SDK-backed FAQ/testimonial reads, and retiring local service modules (`package.json`, `src/main.tsx`, `src/components/admin/SuperAdminPanel.tsx`, `src/sections/Faq.tsx`, `src/components/CustomerAIQuote.tsx`, `src/services/*Service.ts`).
- 2026-12-17: Fixed leftover SEO metadata in root HTML by replacing preview-domain canonical/OG/Twitter URLs and legacy `Zavi ai` copy with `Faizan Service` + GitHub Pages URLs (`index.html`).
- 2026-12-17: Finalized Windows EXE flow by using browser-level installer navigation and mapped footer download links to direct installer URL; updated SEO canonicals to GitHub Pages (`src/lib/download.ts`, `src/sections/Footer.tsx`, `src/config/integrations.ts`, `public/robots.txt`, `public/sitemap.xml`).
- 2026-12-17: Completed and fixed GitHub Pages publish workflow with build+deploy jobs after previous truncated workflow file (`.github/workflows/deploy.yml`).
- 2026-12-17: Fixed non-working download by wiring actual file-download trigger and adding runtime `__ANIMA_DBG__` logs on Hero/Pricing/Footer CTA click paths (`src/lib/download.ts`, `src/sections/HeroIntroduction.tsx`, `src/sections/LifetimePlan.tsx`, `src/sections/Footer.tsx`).
- 2026-12-17: Updated site logo in navbar and footer to the newly uploaded image URL while keeping brand text unchanged (`src/sections/Navbar.tsx`, `src/sections/Footer.tsx`).
- 2026-12-17: Kept brand name unchanged and added clear personal-information usage notes at owner login/admin data sections plus proof-code prompt messaging for users (`src/components/admin/SuperAdminPanel.tsx`, `src/sections/TheyDidnTBuySection.tsx`).
- 2026-12-17: Fixed SuperAdminPanel parse/build issue by normalizing owner-session helper near component export boundary to keep top-level module structure clean (`src/components/admin/SuperAdminPanel.tsx`).
- 2026-12-17: Step 5 completed with deterministic download trigger, payment-proof submit form, DB-backed proof records, and owner approve/reject/pending queue in admin (`src/sections/Footer.tsx`, `src/services/databaseService.ts`, `src/components/admin/SuperAdminPanel.tsx`, `src/types/superAdmin.ts`).
- 2026-12-17: Step 4 database integration completed with persistent settings save/sync/hydration using configurable DB key and connected browser-local provider by default (`src/services/databaseService.ts`, `src/components/admin/SuperAdminPanel.tsx`, `src/config/integrations.ts`, `src/types/superAdmin.ts`).
- 2026-12-17: Step 3 owner-first admin control completed with protected owner login gate, session-based access, and editable owner payment/WhatsApp/account/admin-code fields in super admin settings (`src/components/admin/SuperAdminPanel.tsx`, `src/types/superAdmin.ts`, `src/config/integrations.ts`).
- 2026-12-17: Step 2 CTA/button functionality completed with mobile menu toggle, real accordion behavior, functional anchor mapping (`#home/#about/#blog/#guide/#download/#contact/#faq`), dead-button fixes, and proof input validation feedback (`src/sections/Navbar.tsx`, `src/components/FaqAccordionRow.tsx`, `src/sections/Faq.tsx`, `src/sections/Footer.tsx`, `src/sections/TheyDidnTBuySection.tsx`, `src/sections/HeroIntroduction.tsx`, `src/sections/StonicCharacter/index.tsx`, `src/sections/LifetimePlan.tsx`, `src/sections/FounderStory.tsx`).
- 2026-12-17: Step 1 rebrand completed to Faizan Service with owner name Faizan Rajak, updated global logo asset usage, metadata, footer/contact labels, and section copy consistency (`src/assets/faizan-service-logo.svg`, `index.html`, `src/sections/*`, `src/config/integrations.ts`, `src/components/CustomerAIQuote.tsx`).
- 2026-12-17: Renamed visible brand references from FAIZAN to Zavi ai across UI text, config labels, and SEO metadata (`src/sections/*`, `src/components/CustomerAIQuote.tsx`, `src/config/integrations.ts`, `index.html`).
- 2026-12-17: Completed plan step 1 route audit and created deduplicated route matrix with inaccessible-route flags (`workspace/ROUTE_INVENTORY.md`).
- 2026-12-17: Added backend-independent super admin control center and hash-gated owner view (`src/components/admin/SuperAdminPanel.tsx`, `src/App.tsx`).
- 2026-12-17: Added modular integration contracts/defaults and disconnected-by-default ownership config (`src/types/superAdmin.ts`, `src/config/integrations.ts`).
- 2026-12-17: Added service modules for DB/auth/API/storage/user management with explicit safe disconnected states (`src/services/*Service.ts`).
- 2026-12-17: Rebranded visible UI copy from Stonic AI to FAIZAN across navbar/footer/hero/faq/lifetime/testimonials/meta (`src/sections/*`, `src/components/CustomerAIQuote.tsx`, `index.html`).
</changelog>
