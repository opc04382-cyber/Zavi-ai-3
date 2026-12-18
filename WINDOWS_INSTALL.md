# Zavi AI — Windows Distribution & GitHub Releases Guide

## End-User Installation (Windows 10 / 11 64-bit)
1. Download `Zavi-AI-Setup.exe` from the official Zavi AI Download page or verified GitHub Release.
2. Double-click `Zavi-AI-Setup.exe`.
3. Select your installation directory (or keep the default folder).
4. Keep **Create Desktop Shortcut** and **Create Start Menu Shortcut** checked.
5. On the final screen, keep **Run Zavi AI** checked and click **Finish** to launch immediately.
6. To uninstall later, open **Windows Settings → Apps → Installed apps → Zavi AI → Uninstall**.

---

## Publishing `Zavi-AI-Setup.exe` via GitHub Releases (Recommended)

The repository includes `.github/workflows/build-windows.yml`, which automatically builds `Zavi-AI-Setup.exe` on a clean Windows runner (`windows-latest`) and publishes it to **GitHub Releases**.

### Option A: Publish automatically with a version tag
```bash
git add .
git commit -m "Release Zavi AI v1.0.0"
git push origin main
git tag v1.0.0
git push origin v1.0.0
```
GitHub Actions will:
1. Install dependencies (`npm install`) and run `npm run typecheck`.
2. Generate icons (`build/icon.ico`, `build/icon.png`), build Vite (`dist/`), and package `release/Zavi-AI-Setup.exe`.
3. Create a GitHub Release for `v1.0.0` with `Zavi-AI-Setup.exe` and `SHA256SUMS.txt` attached.

### Option B: Publish from GitHub Actions UI
1. Push the repository to GitHub (`opc04382-cyber/Zavi-ai-3`, or update the repository owner/name in **Super Admin → Windows Release & Distribution** and `electron-builder.yml`).
2. Open **Actions → Build & Publish Windows Installer → Run workflow**.
3. Enter the release tag (for example `v1.0.0`), ensure **Publish Zavi-AI-Setup.exe to GitHub Releases** is checked, and click **Run workflow**.

### Option C: Build locally on a Windows 10/11 PC and upload manually
```bash
npm install
npm run typecheck
npm run dist:win
```
1. Locate `release/Zavi-AI-Setup.exe`.
2. On GitHub, go to **Releases → Draft a new release**, enter tag `v1.0.0`, attach `release/Zavi-AI-Setup.exe`, and click **Publish release**.

Once published as a non-draft, non-prerelease GitHub Release containing `Zavi-AI-Setup.exe`, the official Zavi AI Download Page (`#download`) automatically verifies the release via the GitHub Releases API and displays the direct download link.
