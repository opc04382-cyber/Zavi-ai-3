# ZAVI AI control plane — development staging

Node 24+ standalone staging UI and HTTP API. It is deliberately not connected to the legacy
Firebase admin UI or open Gemini chat endpoint. The latter needs authentication, server-side
authorization and usage limits before a shared provider credential can safely be enabled.

From repo root:

```text
cd control_plane
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm start
```

Configure these secrets in the trusted server environment, never via a public chat, browser
bundle, source control, or plaintext committed .env file:

- SUPABASE_URL (the verified ZAVI AI project URL)
- SUPABASE_ANON_KEY (legacy anon/public project key)
- SUPABASE_SERVICE_ROLE_KEY (server only)
- optional GEMINI_API_KEY, ELEVENLABS_API_KEY, GEMINI_MODEL
- ZAVI_CONTROL_ORIGIN (defaults to http://127.0.0.1:8787)
- ZAVI_CONTROL_PORT (defaults to 8787)

Open the loopback origin. Use a registered, verified Supabase account; only a user with
an explicitly provisioned `user_roles.role = owner` can access API settings.
Credentials submitted here stay in process memory and are replaced or reset on restart;
the UI exposes only configured/not configured, not keys. It does not make provider calls or
enable the legacy public chat endpoint. Persistent secret-vault integration and actual
voice playback are subsequent work. The service binds to loopback only. To test real phone
pairing configure an approved HTTPS reverse proxy with original Host preserved; do not expose
a plaintext or public dev port. Production requires hardened MFA/session handling, centralized
rate limiting, monitoring, and a deployment review.

## Pairing

Existing ZAVI AI Supabase tables are reused; no schema changes were made. Create a five-minute
QR from a verified, licensed Supabase account. The QR PNG is generated locally; only a SHA-256
token digest is stored in desktop_pairing_tokens. The link has the token in the URL fragment,
not query string. The phone must sign in to the same licensed account and explicitly confirm.
Conditional PATCH consumes a token exactly once (same user, unused, unexpired). A paired_devices
Android account record is then inserted with camera/mic disabled. If insertion fails, issue a new
token: the old one remains consumed. This is not cryptographic hardware binding, nor a remote
control or billing capability. Existing paired_devices rows are self-editable under RLS; never
use them by themselves to authorize any privileged action. The subscription check requires a
future period-end with active/trialing status. Real Supabase API authorization and phone scan
must be checked in staging with valid test accounts before production.

## Windows release

The existing website and staging panel require the exact asset name
ZAVI-AI-Setup.exe from opc04382-cyber/Zavi-ai-3, uploaded to a stable published GitHub
release with a SHA-256 digest. They do not fall back to an arbitrary executable. The digest is
release metadata, not proof of Authenticode validity; signing and actual binary verification
remain mandatory before shipping. The new ZAVI AI installer has a new filename and icon, while retaining the existing app ID and internal identifiers. scripts/build-zavi-windows-test.ps1 is a local build/check script
and never publishes or installs. On an authorized Windows test machine, install root
dependencies using the project's existing dependency workflow, then run the script.
Manually verify installer signature, SHA-256, install/launch/uninstall under a test account,
assistant UI, and actual local control before release. Do not publish a test artifact.

## Verified locally

Node tests cover owner access, redacted key settings, expiry/replay/cross-account denial,
atomic token query shape, real local HTTP requests and generated QR PNG, strict release
metadata, and the existing frontend's installer-selection policy. Supabase and GitHub
responses in the local HTTP test are mocked; no paid service requests or live data writes
were made. The full existing React/Electron application and Windows installation remain
untested in this Linux environment. Python unit tests cover the existing desktop engine,
Gemini and voice adapter. No production deployment or merge to main.

## Website Admin (staging)
After starting the control plane, visit `http://127.0.0.1:8787/admin` in Chrome and sign in with the verified Supabase owner. Edit product, company, founder, assistant, title, description, direct HTTPS MP4/WebM and up to six screenshot URLs and captions. Visit `/website` to see changes. Upload a Windows EXE up to 200 MiB; the private draft is streamed to a local data directory, PE-header checked and hashed. The file remains owner-only; download it from the admin panel. Content, current draft and audit entries persist in the private `.website-data` directory or configured ZAVI_WEBSITE_DATA. Keep the directory owner-private and do not expose it. This is not malware scanning or Authenticode validation. Public download only reads the existing official GitHub Release policy. No release or storage service is provisioned automatically. Vercel production needs approved persistent private Blob storage, direct authenticated multipart upload, durable Supabase CMS data, review/signing and deployment approval. The HTTP service is loopback-only; do not expose its staging ports.
