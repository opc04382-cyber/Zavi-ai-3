# Faizan Service — Windows Distribution & GitHub Releases Guide

## For End Users (Windows 10 / 11 64-bit)
1. Download `Faizan-Service-Setup.exe` from the official **Faizan Service** Download page (`#download`) or verified GitHub Release.
2. Double-click `Faizan-Service-Setup.exe`.
3. Select your installation folder (custom install directory is supported).
4. Keep **Create Desktop shortcut** and **Create Start Menu shortcut** enabled.
5. On the final screen, keep **Run Faizan Service** checked and click **Finish** to launch the desktop application immediately.
6. To uninstall later, open **Windows Settings → Apps → Installed apps → Faizan Service → Uninstall**.

No Node.js, npm, terminal commands, or development tools are required on end-user PCs.

---

## Publishing `Faizan-Service-Setup.exe` via GitHub Releases

The repository includes `.github/workflows/build-windows.yml`, which automatically builds `Faizan-Service-Setup.exe` on a clean Windows runner (`windows-latest`) and publishes it to **GitHub Releases**.

### Option A: Automated Tag Release (Recommended)
```bash
git add .
git commit -m "Release Faizan Service v1.0.0"
git tag v1.0.0
git push origin main --tags
```
GitHub Actions will:
1. Run `npm install` and `npm run typecheck`.
2. Generate official FS icons (`build/icon.ico`, `build/icon.png`), build Vite (`dist/`), and package `release/Faizan-Service-Setup.exe`.
3. Create a GitHub Release for `v1.0.0` with `Faizan-Service-Setup.exe` and `SHA256SUMS.txt` attached.

### Option B: Manual GitHub Actions Trigger
1. Go to your repository on GitHub → **Actions** → **Build & Publish Windows Installer**.
2. Click **Run workflow**.
3. Enter the release tag (e.g. `v1.0.0`), ensure **Publish Faizan-Service-Setup.exe to GitHub Releases** is checked, and click **Run workflow**.

### Option C: Local Windows Build
On any Windows 10/11 64-bit machine with Node.js 20+:
```bash
npm install
npm run icons:generate
npm run dist:win
```
Upload `release/Faizan-Service-Setup.exe` to **Releases → Draft a new release** on GitHub and publish the release.

Once a non-draft, non-prerelease GitHub Release containing `Faizan-Service-Setup.exe` is published, the official **Faizan Service Download Page (`#download`)** automatically verifies it and reveals the direct installer link.
