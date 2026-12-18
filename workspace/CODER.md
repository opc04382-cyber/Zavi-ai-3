<instructions>
This file will be automatically added to your context. 
It serves multiple purposes:
  1. Storing frequently used tools so you can use them without searching each time
  2. Recording the user's code style preferences (naming conventions, preferred libraries, etc.)
  3. Maintaining useful information about the codebase structure and organization
  4. Remembering tricky quirks from this codebase

When you spend time searching for certain configuration files, tricky code coupled dependencies, or other codebase information, add that to this CODER.md file so you can remember it for next time.
Keep entries sorted in DESC order (newest first) so recent knowledge stays in prompt context if the file is truncated.
</instructions>

<coder>
## 2026-12-18
- Completed SDK auth + owner verification regression QA in Super Admin flow: validated login/logout via `useAuth`, owner code/email gate, hash-route exit behavior, and refresh behavior that correctly re-requires owner verification while preserving SDK auth session (`src/components/admin/SuperAdminPanel.tsx`, `src/App.tsx`).
- Migrated app auth/data layer to `@animaapp/playground-react-sdk`: wrapped app with `AnimaProvider`, switched Super Admin auth to `useAuth`, moved purchase-proof queue/status updates to `useQuery/useMutation`, and added SDK-backed FAQ/testimonial reads (`src/main.tsx`, `src/components/admin/SuperAdminPanel.tsx`, `src/sections/Faq.tsx`, `src/components/CustomerAIQuote.tsx`).
- Retired legacy local integration services by replacing `src/services/{databaseService,authService,apiService,storageService,userManagementService}.ts` with SDK-source marker comments to prevent accidental non-SDK data access.
## 2026-12-17
- Fixed remaining SEO metadata drift in `index.html` by replacing preview-domain canonical/OG/Twitter URLs and legacy `Zavi ai` text with `Faizan Service` + GitHub Pages canonical.
- Finalized Windows installer flow to force browser-level EXE download navigation and mapped footer download links to installer URL (`src/lib/download.ts`, `src/sections/Footer.tsx`).
- Switched SEO canonical URLs from Anima preview to GitHub Pages domain for robots/sitemap and integration site URL (`src/config/integrations.ts`, `public/robots.txt`, `public/sitemap.xml`).
- Completed GitHub publish setup with full Pages Actions workflow (`.github/workflows/deploy.yml`).
- Confirmed entry mount fix in `src/main.tsx` now targets `#root` instead of `document.body`.
- Removed runtime debug-log dependency from QA checklist after cleanup (`src/**` search for `__ANIMA_DBG__` shows no matches).
- Debug fix: wired real downloadable file trigger with `__ANIMA_DBG__` logs on Hero, Pricing, and Footer CTAs; added shared download helper (`src/lib/download.ts`, `src/sections/HeroIntroduction.tsx`, `src/sections/LifetimePlan.tsx`, `src/sections/Footer.tsx`).
- Replaced brand logo image in navbar and footer with newly uploaded asset URL while keeping website name unchanged (`src/sections/Navbar.tsx`, `src/sections/Footer.tsx`).
- Added user-facing clarity copy for personal-information collection points while keeping website/brand name unchanged; updated owner login/admin sections and proof prompt messaging (`src/components/admin/SuperAdminPanel.tsx`, `src/sections/TheyDidnTBuySection.tsx`).
- Step 5 completed: download + Pro purchase proof flow implemented with DB-backed proof submission records and owner review queue/status actions (`src/sections/Footer.tsx`, `src/services/databaseService.ts`, `src/components/admin/SuperAdminPanel.tsx`, `src/types/superAdmin.ts`).
- Step 4 database persistence completed: super admin settings now sync via database service (browser-local DB default), with sync/save flows and configurable DB persistence key (`src/services/databaseService.ts`, `src/components/admin/SuperAdminPanel.tsx`, `src/config/integrations.ts`, `src/types/superAdmin.ts`).
- Step 3 owner-first admin control completed: added protected owner login gate, session-based admin access, and editable owner payment/WhatsApp/account controls in super admin panel (`src/components/admin/SuperAdminPanel.tsx`, `src/types/superAdmin.ts`, `src/config/integrations.ts`).
- Step 2 CTA wiring completed: fixed dead buttons/links, added mobile menu behavior, enabled FAQ accordions, mapped section anchors (`#home #about #blog #guide #download #contact #faq`), and added proof button validation feedback (`src/sections/Navbar.tsx`, `src/sections/HeroIntroduction.tsx`, `src/sections/StonicCharacter/index.tsx`, `src/sections/LifetimePlan.tsx`, `src/sections/FounderStory.tsx`, `src/sections/Faq.tsx`, `src/components/FaqAccordionRow.tsx`, `src/sections/Footer.tsx`, `src/sections/TheyDidnTBuySection.tsx`).
- Step 1 branding replaced to `Faizan Service` and owner identity to `Faizan Rajak` across SEO metadata, navbar/footer/logo references, founder block, testimonials, FAQs, pricing, and StonicCharacter copy (`index.html`, `src/sections/*`, `src/components/CustomerAIQuote.tsx`, `src/config/integrations.ts`).
- Updated visible brand naming from `FAIZAN` to `Zavi ai` across key UI sections and metadata (`src/sections/*`, `src/components/CustomerAIQuote.tsx`, `src/config/integrations.ts`, `index.html`).
- Completed plan step 1 reference audit and route inventory in `workspace/ROUTE_INVENTORY.md` using `https://stonicai.com/` navigation surfaces and project link evidence.
- Route matrix now explicitly marks inaccessible/non-public routes (not found in public crawl): Sign Up, Dashboard, Admin.
- Added backend-independent owner control center at hash route `#super-admin` via `src/components/admin/SuperAdminPanel.tsx` and conditional rendering in `src/App.tsx`.
- Added modular integration contracts and defaults in `src/types/superAdmin.ts` and `src/config/integrations.ts`.
- Added disconnected-by-default service adapters for database/auth/api/storage/user management in `src/services/*Service.ts`.
- Pricing is centralized in `src/config/pricing.ts` and consumed by `src/sections/LifetimePlan.tsx` and `src/sections/Faq.tsx`.
- UI remains a single-page React app (`src/App.tsx`) with section-based anchors (`#home`, `#pricing`, `#about`, `#contact`) and now includes an owner-only admin hash view.
</coder>
