# ZAVI AI — Windows Distribution & GitHub Releases Guide

## For End Users (Windows 10 / 11 64-bit)
1. Download `ZAVI-AI-Setup.exe` from the official **ZAVI AI** Download page (`#download`) or verified GitHub Release.
2. Double-click `ZAVI-AI-Setup.exe`.
3. Select your installation folder (custom install directory is supported).
4. Keep **Create Desktop shortcut** and **Create Start Menu shortcut** enabled.
5. On the final screen, keep **Run ZAVI AI** checked and click **Finish** to launch the desktop application immediately.
6. To uninstall later, open **Windows Settings → Apps → Installed apps → ZAVI AI → Uninstall**.

No Node.js, npm, terminal commands, or development tools are required on end-user PCs.

---

## Local Windows build (staging only)

On Windows 10/11 x64 with Node.js installed, run in the repository root:

```powershell
npm.cmd install
npm.cmd run typecheck
npm.cmd run dist:win
Get-FileHash .\release\ZAVI-AI-Setup.exe -Algorithm SHA256
Get-AuthenticodeSignature .\release\ZAVI-AI-Setup.exe
```

Do not distribute an unsigned or unreviewed build. Test in an isolated Windows account, with no production credentials. Verify install, launch, shortcuts, uninstall, and permission prompts. No automatic publication is authorized. The release workflow requires explicit manual approval and a valid signature. The older Faizan-Service-Setup.exe filename is intentionally not selected as the new official release asset.

Vite is pinned to 6.4.6 to address the reported critical vulnerability. Use npm for this staging build; the existing Bun lockfile is not refreshed here. Keep the npm lockfile from the verified Windows build for review. Build-tool findings still require remediation and full audit before publication.
