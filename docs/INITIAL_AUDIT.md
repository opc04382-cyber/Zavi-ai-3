# Zavi AI — initial repository audit and development increment

Date: 2026-12-22 (Asia/Karachi). Scope: four GitHub default branches and the Zavi AI master development brief. This is a static audit, not a certification of working features.

| Repository | Audited main commit | Tracked files | Text fetched and scanned |
| --- | --- | ---: | ---: |
| Zavi-ai | 176d7fe8eb26f736d9830e1fb963bf918bef72a3 | 49 | 49 |
| Zavi-ai-2 | 9c5010ce584fc28e39b56dc4f879c1cd04d116af | 47 | 47 |
| Zavi-ai-3 | 8406ce935eb64c209fd95a84b71b5c3e75d2f78d | 91 | 85 |
| zavi-ai-app | c85ca6a3af790b4c21f201beec9625ece96fce2c | 1 | 1 |

All recursive Git trees were returned untruncated. Text blob IDs matched the inventory. Six non-text assets in Zavi-ai-3 were inventoried, not visually inspected. Key entry points, security boundaries, and architecture were inspected manually; the broader file corpus was statically scanned. No runtime verification of the four baseline apps was completed.

## Selection
- Zavi-ai: React/Vite website and prototype admin panel. Local storage persistence and frontend session gate are not production database/auth security.
- Zavi-ai-2: React/Vite website/admin, integration placeholders for Supabase and Firebase; services are readiness checks, not verified backend integrations.
- Zavi-ai-3: React/Vite, Express/Gemini, Electron main/preload, NSIS packaging, GitHub workflows, Firebase Auth/Firestore/rules, routes for app/download/admin and voice workspace. Most complete baseline, selected. Do not move all code from older versions by default.
- zavi-ai-app: only a README, no Android source or executable.

## Risks and gaps
- Firebase directly conflicts with Supabase-only target. Inventory/export and validate existing data before migrating. Do not delete Firebase data or switch production authentication until a staging migration and owner/user isolation tests pass.
- Express AI route currently lacks authentication/rate limiting; broad CORS and upstream error text require review. API credentials must stay server-side, no user-supplied arbitrary URLs or secrets in public source. No provider connectivity was attempted.
- Electron navigation previously trusted arbitrary file URLs and string-prefix dev URLs, and its external-open IPC lacked sender validation. Fixed in this branch.
- No native permission-based command engine, Android project/pairing transport, or tested Windows installer was found. Voice uses browser speech APIs; actual device/browser support and Urdu voices remain unverified.
- Product naming and installer name differ from master brief. Maintain existing app ID for compatibility until installer/upgrade strategy is tested. Existing GitHub Pages and Windows release workflows trigger on main; do not publish from this branch.
- Existing website and character styling needs original Zavi identity review rather than cloning another product. Do not replace working routes blindly.

## Increment 1 — desktop navigation security
- electron/navigation-policy.cjs: exact packaged index file and local development origin policy; external protocol/credential validation; main-frame and owner-window IPC checks.
- electron/main.cjs: wire policy into navigation, redirects and external-open IPC; reject external-open failures; preserve existing http/https/mailto and hash routes. Remote development origins and packaged renderer URL overrides are intentionally disallowed. Existing preload bridge and UI/data are unchanged.
- tests/navigation-policy.test.cjs: five dependency-free policy tests.
- tests/main-navigation.test.cjs: one mocked Electron main-process wiring test.
- Local Node 24: both source files passed node --check; node --test tests/*.test.cjs passed 6/6. Tests do not launch a real Electron window, validate an installer, or exercise live auth/AI. Rerun on Windows before release.
- GitHub branch: development/zavi-security-foundation. Main remains unchanged; no merge, production deployment, or database mutation.

## Next development increments
1. Create a staging Supabase schema and migrations for profiles, subscription, devices, permissions, memory, activity, admin and configuration. Verify RLS with two users and server-enforced admin permissions. Plan validated Firebase export/import and rollback; never grant service-role key to clients.
2. Migrate authentication and data-service layer without changing existing renderer contracts. Test email/Google auth and data parity before cutover.
3. Secure the chat endpoint and provider adapter, implement opt-in memory, Urdu/Roman Urdu/English voice selection and real capability errors.
4. Develop a permission-based, allowlisted native command dispatcher with approvals, audit logs and Windows integration tests. No arbitrary AI command execution.
5. Add authenticated encrypted Android pairing, device revocation, owner-granted scopes, status and commands. Test on physical devices.
6. Complete subscriptions/admin, original holographic Zavi UI, onboarding, privacy settings, secure updates and signing. Test Windows 10 x64 installer, Android APK, and end-to-end release.

## Blockers
Full dependency install/build was not completed: direct Git clone failed TLS validation in this environment, registry/dependency access not available from the local test setup. No TLS bypass was used. Live Supabase, Firebase, Gemini, Windows/Android devices, signing configuration and production migration were not tested or modified. A verified staging project and permission to migrate actual data, plus provider credentials configured privately, are needed for later increments.

Reference: https://www.electronjs.org/docs/latest/tutorial/security/
