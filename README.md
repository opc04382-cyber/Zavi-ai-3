# Faizan Service

Official website, Windows 64-bit Electron Desktop Application, and Firebase Cloud Sync ecosystem for **Faizan Service**.

## Features
- **Official Brand Identity**: Unified FS logo icons (`build/icon.ico`, `build/icon.png`, favicons), splash screen, and brand palette (`#8DC63F`, `#00A651`, `#00BFFF`, `#FFFFFF`, `#C0C0C0`, `#000000`).
- **Complete Website**: Home, About, Pricing, Download (`#download`), Blog, Guide, Reviews (`#reviews`), FAQ (`#faq`), Contact/Terms/Privacy (`#contact`, `#terms`, `#privacy`), Sign In / Start Free.
- **Windows Desktop & Web Workspace (`#app`)**: Onboarding interview, AI character presets + custom persona, Male & Female voice selection, speech synthesis & recognition, Push-to-Talk hotkeys, synced Memory Vault, Skills Engine + 25m Focus Timer, Updates & Support.
- **Shared Firebase Backend & Owner Admin (`#super-admin`)**: Live Firestore persistence, RBAC admin roles (`opc04382@gmail.com`), release metadata, FAQ/review moderation, support ticket desk, and server-side Cloud AI (`/api/ai/chat`).

## Development
```bash
npm install
npm run dev
```
Runs Express + Vite middleware at `http://localhost:3000`. See `DATABASE_SETUP.md` and `WINDOWS_INSTALL.md` for cloud and Windows NSIS installer instructions.