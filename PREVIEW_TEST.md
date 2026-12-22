# ZAVI AI Windows preview check
Extract the latest ZIP into a new folder. Close the older installed app (use File > Exit). From the directory with package.json:
```powershell
npm.cmd install
npm.cmd run typecheck
npm.cmd run electron:preview
```
The new window should display ZAVI AI — Preview in its title. The preview uses an isolated profile named ZAVI AI Preview; the installed app keeps its previous profile. No publication or signing takes place. Click Start Free or Sign In to verify the form opens. Do not enter production credentials in an unsigned development build. The Owner Admin Panel button on Welcome or Help > Owner Admin Panel opens the protected admin route. Access still requires a verified owner/admin account and configured cloud service. The Vercel marketing page is not the admin backend.
