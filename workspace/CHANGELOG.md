# Changelog

## 2026-12-18 — Faizan Service Complete Branded Ecosystem
- Applied official FS logo across website nav/footer/download, favicon suite, splash screen, desktop window (`com.faizanservice.desktop`), and Windows NSIS installer (`Faizan-Service-Setup.exe`).
- Added shared Firebase Authentication (Google + Email/Password) & Firestore persistence across Website and Windows Desktop App (`#app`).
- Implemented Desktop Workspace with onboarding, character presets + custom persona, Male/Female voice selection, speech recognition & TTS, Memory Vault, Skills Engine + 25m Focus Timer, Updates checker, and Support tickets.
- Added Express server (`server.ts`) hosting `/api/ai/chat` Cloud AI proxy using server-side `@google/genai`.
- Rebuilt Owner Admin Panel (`#super-admin`) with 6 live Firebase management tabs.
- Removed `@animaapp/playground-react-sdk` runtime dependencies (`LocalAuthModal`, `animaFallback`, `AnimaProvider`, `useQuery`).
