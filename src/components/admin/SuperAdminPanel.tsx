import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  FileText,
  LifeBuoy,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Sliders,
  Trash2,
  Users,
} from "lucide-react";
import { useFirebase } from "../../contexts/FirebaseContext";
import { SiteSettings } from "./SiteSettings";
import { DashboardDesignAdmin } from "./DashboardDesignAdmin";
import { firebaseConfig } from "../../lib/firebase";
import {
  deleteFaqItem,
  grantAdminRole,
  listAdmins,
  listAllReviewsAdmin,
  listDynamicFaqs,
  listPurchaseProofsAdmin,
  listSupportTicketsAdmin,
  listUsersAdmin,
  moderatePurchaseProof,
  moderateReview,
  revokeAdminRole,
  savePublicConfig,
  updateSupportTicketAdmin,
  upsertFaqItem,
} from "../../lib/dataService";
import {
  formatFileSize,
  type ReleaseVerificationResult,
  setRuntimeReleaseOverride,
  verifyLatestWindowsRelease,
} from "../../lib/releaseService";
import {
  OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL,
  OFFICIAL_LOGO_SRC,
  OFFICIAL_PRODUCT_NAME,
} from "../../config/brand";
import { notifyApp } from "../../lib/notify";
import type {
  AdminRecord,
  AppFaqItem,
  AppPublicConfig,
  AppReview,
  PurchaseProofDoc,
  SupportTicketDoc,
  UserProfile,
} from "../../types/ecosystem";

type SuperAdminPanelProps = {
  onExit: () => void;
  onOpenWorkspace: () => void;
};

type AdminTab =
  | "overview"
  | "users"
  | "website"
  | "dashboard"
  | "releases"
  | "content"
  | "support";

export function SuperAdminPanel({
  onExit,
  onOpenWorkspace,
}: SuperAdminPanelProps) {
  const {
    authReady,
    user,
    publicConfig,
    isAdminUser,
    isBootstrappedOwner,
    isVerified,
    openAuthModal,
    resendVerificationEmail,
    refreshUserState,
    logout,
    reloadPublicConfig,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [configDraft, setConfigDraft] = useState<AppPublicConfig>(publicConfig);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [faqs, setFaqs] = useState<AppFaqItem[]>([]);
  const [reviews, setReviews] = useState<AppReview[]>([]);
  const [proofs, setProofs] = useState<PurchaseProofDoc[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [proofNotes, setProofNotes] = useState<Record<string, string>>({});
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [releaseResult, setReleaseResult] =
    useState<ReleaseVerificationResult | null>(null);
  const [cloudHealth, setCloudHealth] = useState<{
    ok: boolean;
    cloudAiConfigured: boolean;
    cloudAiEnabled?: boolean;
    providerChecks?: string;
    voiceEndpointAvailable?: boolean;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Grant admin form
  const [newAdminUid, setNewAdminUid] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<"admin" | "owner">("admin");

  // New FAQ form
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [faqCat, setFaqCat] = useState("General");
  const [faqOrder, setFaqOrder] = useState(1);

  useEffect(() => {
    setConfigDraft(publicConfig);
  }, [publicConfig]);

  const loadAllAdminData = useCallback(async () => {
    if (!user || !isAdminUser || !isVerified) return;
    setIsLoading(true);
    try {
      const [uList, aList, fList, rList, pList, tList] = await Promise.all([
        listUsersAdmin(),
        listAdmins(),
        listDynamicFaqs(),
        listAllReviewsAdmin(),
        listPurchaseProofsAdmin(),
        listSupportTicketsAdmin(),
      ]);
      setUsers(uList);
      setAdmins(aList);
      setFaqs(fList);
      setReviews(rList);
      setProofs(pList);
      setTickets(tList);
    } catch {
      notifyApp("Some admin records could not be loaded yet.", "info");
    } finally {
      setIsLoading(false);
    }
  }, [isAdminUser, isVerified, user]);

  useEffect(() => {
    void loadAllAdminData();
    fetch("/api/health")
      .then((res) => { if (!res.ok) throw new Error("Health unavailable"); return res.json(); })
      .then((data) => setCloudHealth(data))
      .catch(() => setCloudHealth(null));
  }, [loadAllAdminData]);

  const handleSaveConfig = async () => {
    try {
      await savePublicConfig(configDraft);
      setRuntimeReleaseOverride({
        githubOwner: configDraft.githubOwner,
        githubRepo: configDraft.githubRepo,
        installerAssetName: configDraft.installerAssetName,
        appVersion: configDraft.appVersion,
      });
      await reloadPublicConfig();
      notifyApp("Saved & synced across Website and Windows App.", "success");
    } catch {
      notifyApp("Failed to save configuration.", "error");
    }
  };

  const handleVerifyRelease = async () => {
    setRuntimeReleaseOverride({
      githubOwner: configDraft.githubOwner,
      githubRepo: configDraft.githubRepo,
      installerAssetName: configDraft.installerAssetName,
      appVersion: configDraft.appVersion,
    });
    const result = await verifyLatestWindowsRelease(true);
    setReleaseResult(result);
    notifyApp(
      result.status === "verified"
        ? `Verified installer: ${result.assetName} (${result.version})`
        : result.reason,
      result.status === "verified" ? "success" : "info",
    );
  };

  if (!authReady) {
    return (
      <div className="zavi-welcome">
        <div className="zavi-welcome-card">
          <h1>Owner Admin Panel</h1>
          <p>Waiting for the account service. Check your network if this takes too long.</p>
          <div className="zavi-welcome-actions">
            <button type="button" onClick={() => openAuthModal("signin")}>Sign In</button>
            <button type="button" onClick={onExit}>Back</button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="zavi-welcome-card">
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="ZAVI AI logo"
            className="mx-auto size-14 rounded-2xl object-contain border border-[#8DC63F]/35"
          />
          <h1 className="text-2xl font-bold">
            {OFFICIAL_PRODUCT_NAME} Owner Admin
          </h1>
          <p className="text-sm text-[#C0C0C0]">
            Sign in with your verified administrator or owner account (
            {OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL}) to open the control center.
          </p>
          <div className="zavi-welcome-actions">
            <button
              type="button"
              onClick={() => openAuthModal("signin")}
              className="rounded-full bg-[#8DC63F] px-6 py-2.5 text-sm font-semibold text-black hover:bg-[#00A651] hover:text-white"
            >
              Sign In
            </button>
            {publicConfig.allowPublicRegistration ? <button type="button" onClick={() => openAuthModal("signup")} className="rounded-full border border-white/20 px-6 py-2.5 text-sm font-semibold text-white">Create Account</button> : null}
            <button
              type="button"
              onClick={onExit}
              className="rounded-full border border-white/20 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isVerified || !isAdminUser) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-red-400/30 bg-[#0b0708] p-8 space-y-4 text-center">
          <Shield className="mx-auto size-10 text-red-300" />
          <h1 className="text-2xl font-bold">{isVerified ? "Administrator Access Required" : "Verify Your Email"}</h1>
          <p className="text-sm text-[#C0C0C0]">
            Signed in as <span className="text-white">{user.email}</span>. Only
            verified administrators or the owner account (
            {OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL}) can access this panel.
          </p>
          {!isVerified ? <div className="flex flex-wrap justify-center gap-2"><button type="button" className="rounded-xl border border-white/20 px-3 py-2" onClick={() => void resendVerificationEmail().then(() => notifyApp("Verification email sent", "success")).catch(() => notifyApp("Could not send verification email", "error"))}>Resend verification email</button><button type="button" className="rounded-xl border border-white/20 px-3 py-2" onClick={() => void refreshUserState().catch(() => notifyApp("Could not refresh account", "error"))}>I verified my email</button></div> : null}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="rounded-full bg-[#8DC63F] px-5 py-2 text-xs font-semibold text-black"
            >
              Open Companion App
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-full border border-white/20 px-5 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Switch Account
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-full border border-white/20 px-5 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Back Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Admin Header */}
        <header className="rounded-3xl border border-[#8DC63F]/30 bg-[#070b09] p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={OFFICIAL_LOGO_SRC}
                alt="Faizan Service logo"
                className="size-12 rounded-2xl object-contain border border-[#8DC63F]/35"
              />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8DC63F]">
                  {isBootstrappedOwner ? "Verified Owner" : "Verified Admin"} ·{" "}
                  {user.email}
                </p>
                <h1 className="text-2xl font-bold tracking-tight">
                  {OFFICIAL_PRODUCT_NAME} Control Center
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSaveConfig()}
                className="rounded-full bg-gradient-to-r from-[#8DC63F] to-[#00A651] px-5 py-2 text-xs font-semibold text-black hover:brightness-110"
              >
                Save Live Config
              </button>
              <button
                type="button"
                onClick={() => void loadAllAdminData()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="rounded-full border border-[#00BFFF]/35 bg-[#00BFFF]/10 px-4 py-2 text-xs font-semibold text-[#00BFFF]"
              >
                Desktop App
              </button>
              <button
                type="button"
                onClick={onExit}
                className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                Website
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-gray-300 hover:bg-white/10"
              >
                <LogOut className="size-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          <nav className="mt-5 flex flex-wrap gap-2">
            {[
              { id: "overview" as const, label: "System & Database", icon: Database },
              { id: "users" as const, label: `Users & Admins (${users.length})`, icon: Users },
              { id: "website" as const, label: "Website, Pricing & Cloud", icon: Sliders },
              { id: "dashboard" as const, label: "Dashboard Designs", icon: Sliders },
              { id: "releases" as const, label: "Releases & Updates", icon: Download },
              { id: "content" as const, label: `FAQs & Reviews (${reviews.length})`, icon: FileText },
              { id: "support" as const, label: `Support & Proofs (${tickets.length + proofs.length})`, icon: LifeBuoy },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "bg-white text-black"
                      : "border border-white/15 bg-black/50 text-[#C0C0C0] hover:text-white"
                  }`}
                >
                  <Icon className="size-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Tab Views */}
        {activeTab === "overview" ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#8DC63F]/25 bg-[#070b09] p-5 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8DC63F]">
                Firebase Project
              </p>
              <p className="text-sm font-semibold text-white break-all">
                {firebaseConfig.projectId}
              </p>
              <p className="text-xs text-[#C0C0C0]">
                DB: {firebaseConfig.firestoreDatabaseId}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#070b09] p-5 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#00BFFF]">
                Cloud AI Server
              </p>
              <p className="text-sm font-semibold text-white">
                {cloudHealth?.ok ? "Web backend reachable" : "Static / Offline"}
              </p>
              <p className="text-xs text-[#C0C0C0]">
                Server Gemini Key:{" "}
                {cloudHealth?.cloudAiConfigured ? "Configured" : "Not configured"}
              </p>
              <p className="text-xs text-[#C0C0C0]">Gemini chat: {cloudHealth?.cloudAiEnabled ? "Owner preview enabled (live provider not verified)" : "Disabled / awaiting configuration"}</p>
              <p className="text-xs text-[#C0C0C0]">ElevenLabs voice: {cloudHealth?.voiceEndpointAvailable ? "Endpoint available (not live-tested)" : "Not connected to web audio"}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#070b09] p-5 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C0C0C0]">
                Synced Accounts
              </p>
              <p className="text-2xl font-bold text-white">{users.length}</p>
              <p className="text-xs text-[#C0C0C0]">{admins.length} assigned admin records</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#070b09] p-5 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C0C0C0]">
                Active Installer Target
              </p>
              <p className="text-sm font-semibold text-white">
                {configDraft.installerAssetName}
              </p>
              <p className="text-xs text-[#8DC63F]">v{configDraft.appVersion}</p>
            </div>
          </div>
        ) : null}

        {activeTab === "users" ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-white/10 bg-[#070b09] p-6 space-y-4">
              <h2 className="text-lg font-semibold">Registered User Profiles</h2>
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
                {users.map((u) => (
                  <div
                    key={u.uid}
                    className="rounded-2xl border border-white/10 bg-black/40 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {u.displayName}
                      </p>
                      <p className="text-[11px] font-mono text-gray-400 truncate">
                        UID: {u.uid} · {u.selectedCharacter} ({u.selectedVoiceGender})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNewAdminUid(u.uid);
                      }}
                      className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-[#00BFFF] hover:bg-white/10 shrink-0"
                    >
                      Select UID
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-white/10 bg-[#070b09] p-6 space-y-4">
              <h2 className="text-lg font-semibold">Admins &amp; RBAC Roles</h2>
              <p className="text-xs text-[#C0C0C0]">
                Bootstrapped Owner: {OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL}. Grant or
                revoke additional admins by UID below.
              </p>

              {isBootstrappedOwner ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
                    await grantAdminRole(
                      newAdminUid.trim(),
                      newAdminEmail.trim(),
                      newAdminRole,
                      user.uid,
                    );
                    setNewAdminUid("");
                    setNewAdminEmail("");
                    setAdmins(await listAdmins());
                    notifyApp("Admin role granted.", "success");
                  }}
                  className="grid gap-3 rounded-2xl border border-white/10 bg-black/40 p-4"
                >
                  <input
                    required
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="User UID"
                    className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Admin email"
                    className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                  />
                  <div className="flex gap-2">
                    <select
                      value={newAdminRole}
                      onChange={(e) =>
                        setNewAdminRole(e.target.value as "admin" | "owner")
                      }
                      className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                    >
                      <option value="admin">Admin</option>
                      <option value="owner">Co-Owner</option>
                    </select>
                    <button
                      type="submit"
                      className="flex-1 rounded-full bg-[#8DC63F] px-4 py-2 text-xs font-semibold text-black"
                    >
                      Grant Admin Role
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="space-y-2">
                {admins.map((a) => (
                  <div
                    key={a.uid}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{a.email}</p>
                      <p className="text-[11px] text-[#8DC63F] uppercase">
                        {a.role} · {a.uid}
                      </p>
                    </div>
                    {isBootstrappedOwner ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await revokeAdminRole(a.uid);
                          setAdmins(await listAdmins());
                          notifyApp("Admin role revoked.", "info");
                        }}
                        className="rounded-lg border border-red-400/25 p-2 text-red-300 hover:bg-red-500/10"
                        aria-label="Revoke admin"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {activeTab === "dashboard" ? <DashboardDesignAdmin key={user.uid} uid={user.uid} /> : null}

        {activeTab === "website" ? (
          <section className="rounded-3xl border border-white/10 bg-[#070b09] p-6 space-y-5">
            <h2 className="text-lg font-semibold">
              Website, Pricing, Auth &amp; Cloud AI Configuration
            </h2>
            <SiteSettings />
            <div className="grid gap-3 md:grid-cols-2">
              <article className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-2">
                <h3 className="font-semibold">Gemini · conversation</h3>
                <p className="text-xs text-gray-300">Chat key, model and verified test account are configured only on the server. The public Cloud AI checkbox does not authorize billing or enable the protected backend.</p>
                <a className="text-sm text-[#00BFFF] underline" href="https://vercel.com/tocalculator/zavi-ai-website/settings/environment-variables" target="_blank" rel="noreferrer">Open secure API settings</a>
              </article>
              <article className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-2">
                <h3 className="font-semibold">ElevenLabs · voice</h3>
                <p className="text-xs text-gray-300">Sweety (female) and Amogh (male) are selected presets. Live web/desktop voice still requires provider integration, a private key and credit approval.</p>
                <a className="text-sm text-[#00BFFF] underline" href="https://elevenlabs.io/app/settings/api-keys" target="_blank" rel="noreferrer">Open ElevenLabs API settings</a>
              </article>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="text-[#C0C0C0]">Brand Name</span>
                <input
                  value={configDraft.brandName}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, brandName: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[#C0C0C0]">Support Email</span>
                <input
                  value={configDraft.supportEmail}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, supportEmail: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[#C0C0C0]">WhatsApp Support Number</span>
                <input
                  value={configDraft.whatsappNumber}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      whatsappNumber: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[#C0C0C0]">Pricing Display Label</span>
                <input
                  value={configDraft.lifetimePriceLabel}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      lifetimePriceLabel: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs md:col-span-2">
                <span className="text-[#C0C0C0]">
                  Global Announcement Banner (shown to website &amp; desktop users)
                </span>
                <input
                  value={configDraft.announcementBanner}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      announcementBanner: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={configDraft.allowPublicRegistration}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      allowPublicRegistration: e.target.checked,
                    }))
                  }
                />
                Allow public user registration
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={configDraft.freeReleaseActive}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      freeReleaseActive: e.target.checked,
                    }))
                  }
                />
                Free release active ($0 all plans)
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={configDraft.cloudAiEnabled}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      cloudAiEnabled: e.target.checked,
                    }))
                  }
                />
                Enable Faizan Service Cloud AI
              </label>
            </div>
            <button
              type="button"
              onClick={() => void handleSaveConfig()}
              className="rounded-full bg-[#8DC63F] px-6 py-2.5 text-xs font-semibold text-black hover:bg-[#00A651] hover:text-white"
            >
              Publish Configuration to Firestore
            </button>
          </section>
        ) : null}

        {activeTab === "releases" ? (
          <section className="rounded-3xl border border-white/10 bg-[#070b09] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  Windows Distribution &amp; App Update Manager
                </h2>
                <p className="text-xs text-[#C0C0C0]">
                  Controls live GitHub Release checks for{" "}
                  <span className="text-white">
                    {configDraft.installerAssetName}
                  </span>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleVerifyRelease()}
                className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-gray-200"
              >
                Verify Live GitHub Release
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="text-[#C0C0C0]">GitHub Owner</span>
                <input
                  value={configDraft.githubOwner}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, githubOwner: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[#C0C0C0]">GitHub Repo</span>
                <input
                  value={configDraft.githubRepo}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, githubRepo: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[#C0C0C0]">Installer Filename</span>
                <input
                  value={configDraft.installerAssetName}
                  onChange={(e) =>
                    setConfigDraft((p) => ({
                      ...p,
                      installerAssetName: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[#C0C0C0]">Published Version</span>
                <input
                  value={configDraft.appVersion}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, appVersion: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs md:col-span-2">
                <span className="text-[#C0C0C0]">Update Release Notes</span>
                <textarea
                  rows={3}
                  value={configDraft.updateNotes}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, updateNotes: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>

            {releaseResult ? (
              <div className="rounded-2xl border border-[#8DC63F]/30 bg-black/50 p-4 text-xs space-y-1">
                {releaseResult.status === "verified" ? (
                  <>
                    <p className="font-semibold text-[#8DC63F]">
                      Verified: {releaseResult.version} · {releaseResult.assetName}{" "}
                      ({formatFileSize(releaseResult.assetSizeBytes)})
                    </p>
                    <p className="break-all text-gray-300">
                      {releaseResult.downloadUrl}
                    </p>
                  </>
                ) : (
                  <p className="text-amber-200">{releaseResult.reason}</p>
                )}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => void handleSaveConfig()}
              className="rounded-full bg-[#8DC63F] px-6 py-2.5 text-xs font-semibold text-black"
            >
              Save Release Settings
            </button>
          </section>
        ) : null}

        {activeTab === "content" ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-white/10 bg-[#070b09] p-6 space-y-4">
              <h2 className="text-lg font-semibold">Manage Website FAQs</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await upsertFaqItem({
                    question: faqQ,
                    answer: faqA,
                    category: faqCat,
                    order: faqOrder,
                  });
                  setFaqQ("");
                  setFaqA("");
                  setFaqs(await listDynamicFaqs());
                  notifyApp("FAQ added.", "success");
                }}
                className="space-y-2.5 rounded-2xl border border-white/10 bg-black/40 p-4"
              >
                <input
                  required
                  value={faqQ}
                  onChange={(e) => setFaqQ(e.target.value)}
                  placeholder="Question"
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                />
                <textarea
                  required
                  rows={2}
                  value={faqA}
                  onChange={(e) => setFaqA(e.target.value)}
                  placeholder="Answer"
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                />
                <div className="flex gap-2">
                  <input
                    value={faqCat}
                    onChange={(e) => setFaqCat(e.target.value)}
                    placeholder="Category"
                    className="flex-1 rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={faqOrder}
                    onChange={(e) => setFaqOrder(Number(e.target.value))}
                    className="w-20 rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-full bg-[#8DC63F] px-4 py-2 text-xs font-semibold text-black"
                  >
                    <Plus className="size-3.5" />
                    Add
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {faqs.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {item.question}
                      </p>
                      <p className="text-xs text-[#C0C0C0] mt-1">{item.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteFaqItem(item.id);
                        setFaqs(await listDynamicFaqs());
                      }}
                      className="text-gray-400 hover:text-red-300"
                      aria-label="Delete FAQ"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-white/10 bg-[#070b09] p-6 space-y-4">
              <h2 className="text-lg font-semibold">Moderate User Reviews</h2>
              <div className="space-y-3">
                {reviews.length === 0 ? (
                  <p className="text-xs text-gray-400">No user reviews submitted yet.</p>
                ) : (
                  reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-white">
                          {rev.authorName} · {rev.rating}★
                        </p>
                        <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] uppercase text-[#00BFFF]">
                          {rev.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#C0C0C0]">{rev.quote}</p>
                      <div className="flex gap-2">
                        {(["approved", "rejected", "pending"] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={async () => {
                              await moderateReview(rev.id, st);
                              setReviews(await listAllReviewsAdmin());
                              notifyApp(`Review marked ${st}.`, "success");
                            }}
                            className="rounded-full border border-white/15 px-3 py-1 text-[11px] capitalize hover:bg-white/10"
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        ) : null}

        {activeTab === "support" ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-white/10 bg-[#070b09] p-6 space-y-4">
              <h2 className="text-lg font-semibold">Support Tickets</h2>
              {tickets.length === 0 ? (
                <p className="text-xs text-gray-400">No support tickets found.</p>
              ) : (
                tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-white">{t.subject}</p>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] uppercase text-[#8DC63F]">
                        <CheckCircle2 className="size-3" />
                        {t.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      From: {t.senderName} ({t.senderEmail})
                    </p>
                    <p className="text-xs text-[#C0C0C0]">{t.message}</p>
                    <input
                      value={ticketReplies[t.id] ?? t.adminReply ?? ""}
                      onChange={(e) =>
                        setTicketReplies((p) => ({ ...p, [t.id]: e.target.value }))
                      }
                      placeholder="Write admin reply..."
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                    />
                    <div className="flex flex-wrap gap-2">
                      {(["open", "in_progress", "resolved"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={async () => {
                            await updateSupportTicketAdmin(
                              t.id,
                              st,
                              ticketReplies[t.id] ?? t.adminReply ?? "",
                            );
                            setTickets(await listSupportTicketsAdmin());
                            notifyApp("Ticket updated.", "success");
                          }}
                          className="rounded-full border border-white/15 px-3 py-1 text-[11px] capitalize hover:bg-white/10"
                        >
                          Mark {st.replace("_", " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="rounded-3xl border border-white/10 bg-[#070b09] p-6 space-y-4">
              <h2 className="text-lg font-semibold">Purchase &amp; Proof Queue</h2>
              {proofs.length === 0 ? (
                <p className="text-xs text-gray-400">No proof submissions found.</p>
              ) : (
                proofs.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-white">
                        {p.planName} · {p.transactionReference}
                      </p>
                      <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] uppercase text-[#00BFFF]">
                        {p.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#C0C0C0]">
                      Payer: {p.payerName} · WhatsApp: {p.whatsappNumber || "N/A"}
                    </p>
                    <input
                      value={proofNotes[p.id] ?? p.ownerNote ?? ""}
                      onChange={(e) =>
                        setProofNotes((m) => ({ ...m, [p.id]: e.target.value }))
                      }
                      placeholder="Owner verification note"
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white"
                    />
                    <div className="flex gap-2">
                      {(["approved", "rejected", "pending"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={async () => {
                            await moderatePurchaseProof(
                              p.id,
                              st,
                              proofNotes[p.id] ?? p.ownerNote ?? "",
                            );
                            setProofs(await listPurchaseProofsAdmin());
                            notifyApp("Proof status updated.", "success");
                          }}
                          className="rounded-full border border-white/15 px-3 py-1 text-[11px] capitalize hover:bg-white/10"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}

