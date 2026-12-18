import { useMemo, useState } from "react";
import { useAuth, useMutation, useQuery } from "@animaapp/playground-react-sdk";
import { defaultSuperAdminSettings } from "../../config/integrations";
import {
  Capability,
  PurchaseProofStatus,
  SuperAdminSettings,
} from "../../types/superAdmin";

type SuperAdminPanelProps = {
  onExit: () => void;
};

type ProofNoteMap = Record<string, string>;

const capabilityLabels: Record<Capability, string> = {
  manage_users: "Manage users",
  manage_roles: "Manage roles",
  manage_content: "Manage content",
  manage_branding: "Manage branding",
  manage_integrations: "Manage integrations",
  manage_security: "Manage security",
  manage_billing: "Manage billing",
};

const purchaseProofStatusStyles: Record<PurchaseProofStatus, string> = {
  pending: "text-amber-300 border-amber-400/20 bg-amber-500/10",
  approved: "text-emerald-300 border-emerald-400/20 bg-emerald-500/10",
  rejected: "text-red-300 border-red-400/20 bg-red-500/10",
};

export function SuperAdminPanel({ onExit }: SuperAdminPanelProps) {
  const [settings, setSettings] = useState<SuperAdminSettings>(
    defaultSuperAdminSettings,
  );
  const [notice, setNotice] = useState(
    "Connected with Anima Playground SDK for auth and data.",
  );
  const [ownerCodeInput, setOwnerCodeInput] = useState("");
  const [ownerVerificationError, setOwnerVerificationError] = useState("");
  const [isOwnerVerified, setIsOwnerVerified] = useState(false);
  const [proofNotes, setProofNotes] = useState<ProofNoteMap>({});

  const {
    user,
    isPending: isAuthPending,
    isAnonymous,
    error: authError,
    login,
    logout,
  } = useAuth();

  const {
    data: purchaseProofs,
    isPending: isProofsPending,
    error: proofsError,
  } = useQuery("PurchaseProof", {
    orderBy: { createdAt: "desc" },
  });

  const {
    update: updatePurchaseProof,
    isPending: isProofUpdating,
    error: proofMutationError,
  } = useMutation("PurchaseProof");

  const statuses = useMemo(
    () => ({
      database: "Connected (Anima Playground SDK)",
      auth: isAnonymous ? "Anonymous" : "Authenticated",
      api:
        settings.api.mode === "custom" ? "Connected (custom)" : "Disconnected",
      storage:
        settings.storage.mode === "custom"
          ? `Connected (${settings.storage.provider})`
          : "Disconnected",
      userManagement:
        settings.userManagement.mode === "custom"
          ? `Connected (default role: ${settings.userManagement.defaultRole})`
          : "Disconnected",
    }),
    [isAnonymous, settings.api.mode, settings.storage, settings.userManagement],
  );

  const handleOwnerVerification = () => {
    if (!user?.email) {
      setOwnerVerificationError("Authenticated user email not available.");
      return;
    }

    const emailMatches =
      user.email.trim().toLowerCase() ===
      settings.ownerControl.ownerEmail.trim().toLowerCase();
    const codeMatches =
      ownerCodeInput.trim() === settings.ownerControl.adminAccessCode.trim();

    if (!emailMatches || !codeMatches) {
      setOwnerVerificationError("Owner verification failed for email/code.");
      return;
    }

    setOwnerVerificationError("");
    setIsOwnerVerified(true);
    setNotice("Owner verification successful. Full admin controls unlocked.");
  };

  const handleLogout = async () => {
    try {
      await logout();
      setIsOwnerVerified(false);
      setOwnerCodeInput("");
      setOwnerVerificationError("");
      setNotice("Session ended.");
    } catch {
      setNotice("Logout failed. Please retry.");
    }
  };

  const saveSettingsLocally = () => {
    setNotice("Settings updated in current session state.");
  };

  const resetToDefaults = () => {
    setSettings(defaultSuperAdminSettings);
    setNotice("Session settings reset to defaults.");
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], {
      type: "application/json",
    });

    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = "faizan-super-admin-settings.json";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(objectUrl);

    setNotice("Configuration exported.");
  };

  const setRoleCapability = (
    roleIndex: number,
    capability: Capability,
    enabled: boolean,
  ) => {
    setSettings((prev) => {
      const roles = [...prev.roles];
      const role = roles[roleIndex];
      const capabilities = enabled
        ? [...new Set([...role.capabilities, capability])]
        : role.capabilities.filter((item) => item !== capability);

      roles[roleIndex] = { ...role, capabilities };
      return { ...prev, roles };
    });
  };

  const updateOwnerControl = (
    key: keyof SuperAdminSettings["ownerControl"],
    value: string,
  ) => {
    setSettings((prev) => ({
      ...prev,
      ownerControl: {
        ...prev.ownerControl,
        [key]: value,
      },
    }));
  };

  const updateWebsite = (
    key: keyof SuperAdminSettings["website"],
    value: string | boolean,
  ) => {
    setSettings((prev) => ({
      ...prev,
      website: {
        ...prev.website,
        [key]: value,
      },
    }));
  };

  const updateProofStatus = async (
    proofId: string,
    status: PurchaseProofStatus,
    fallbackOwnerNote: string | undefined,
  ) => {
    try {
      const ownerNote = (proofNotes[proofId] ?? fallbackOwnerNote ?? "").trim();
      await updatePurchaseProof(proofId, { status, ownerNote });
      setNotice("Purchase proof updated.");
    } catch {
      setNotice("Failed to update purchase proof.");
    }
  };

  if (isAuthPending) {
    return (
      <div className="min-h-screen bg-black text-white px-4 py-8 md:px-8">
        <div className="max-w-xl mx-auto rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <p className="text-sm text-gray-300">Loading authentication...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="min-h-screen bg-black text-white px-4 py-8 md:px-8">
        <div className="max-w-xl mx-auto rounded-3xl border border-red-400/20 bg-red-500/10 p-6 space-y-3">
          <p className="text-sm text-red-200">
            Authentication error: {authError.message}
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10 transition-colors"
          >
            Back to Site
          </button>
        </div>
      </div>
    );
  }

  if (isAnonymous || !user) {
    return (
      <div className="min-h-screen bg-black text-white px-4 py-8 md:px-8">
        <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8 backdrop-blur-sm space-y-4">
          <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
            Owner Protected Access
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Faizan Service Super Admin
          </h1>
          <p className="text-sm text-gray-300">
            Login is required before owner verification.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void login()}
              className="px-4 py-2 rounded-full bg-white text-black font-semibold text-sm hover:bg-gray-100 transition-colors"
            >
              Login
            </button>
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10 transition-colors"
            >
              Back to Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isOwnerVerified) {
    return (
      <div className="min-h-screen bg-black text-white px-4 py-8 md:px-8">
        <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8 backdrop-blur-sm space-y-4">
          <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
            Owner Verification
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Verify Super Admin Access
          </h1>
          <p className="text-sm text-gray-300">
            Logged in as <span className="text-white">{user.email}</span>
          </p>

          <label className="space-y-2 text-sm block">
            <span className="text-gray-300">Admin Access Code</span>
            <input
              type="password"
              value={ownerCodeInput}
              onChange={(event) => setOwnerCodeInput(event.target.value)}
              placeholder="Enter secure admin code"
              className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
            />
          </label>

          {ownerVerificationError ? (
            <p className="text-sm text-red-300">{ownerVerificationError}</p>
          ) : (
            <p className="text-xs text-gray-400">
              Owner email must match the configured owner identity.
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleOwnerVerification}
              className="px-4 py-2 rounded-full bg-white text-black font-semibold text-sm hover:bg-gray-100 transition-colors"
            >
              Verify
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10 transition-colors"
            >
              Logout
            </button>
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10 transition-colors"
            >
              Back to Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white px-4 py-6 md:px-8 md:py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-7 backdrop-blur-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
                Owner Control Center
              </p>
              <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
                Super Admin Ownership
              </h1>
              <p className="text-sm text-gray-300 mt-2 max-w-3xl">
                Auth and purchase proof data now run through Anima Playground
                SDK.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={saveSettingsLocally}
                className="px-4 py-2 rounded-full bg-white text-black font-semibold text-sm hover:bg-gray-100 transition-colors"
              >
                Save
              </button>
              <button
                onClick={exportJson}
                className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10 transition-colors"
              >
                Export JSON
              </button>
              <button
                onClick={resetToDefaults}
                className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10 transition-colors"
              >
                Reset
              </button>
              <button
                onClick={() => void handleLogout()}
                className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10 transition-colors"
              >
                Logout
              </button>
              <button
                onClick={onExit}
                className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10 transition-colors"
              >
                Back to Site
              </button>
            </div>
          </div>
          <p className="mt-4 text-xs md:text-sm text-cyan-300">{notice}</p>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {Object.entries(statuses).map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl border border-white/10 bg-white/[0.02] p-4"
            >
              <p className="text-[11px] uppercase tracking-[0.18em] text-gray-500">
                {label}
              </p>
              <p className="text-sm mt-2 text-gray-100">{value}</p>
            </div>
          ))}
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-5 md:p-7 space-y-4">
          <h2 className="text-lg font-semibold">
            Owner Identity & Payment Controls
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm">
              <span className="text-gray-300">Owner Name</span>
              <input
                value={settings.ownerControl.ownerName}
                onChange={(event) =>
                  updateOwnerControl("ownerName", event.target.value)
                }
                className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
              />
            </label>
            <label className="space-y-2 text-sm">
              <span className="text-gray-300">Service Name</span>
              <input
                value={settings.ownerControl.serviceName}
                onChange={(event) =>
                  updateOwnerControl("serviceName", event.target.value)
                }
                className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
              />
            </label>
            <label className="space-y-2 text-sm">
              <span className="text-gray-300">Owner Email</span>
              <input
                value={settings.ownerControl.ownerEmail}
                onChange={(event) =>
                  updateOwnerControl("ownerEmail", event.target.value)
                }
                className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
              />
            </label>
            <label className="space-y-2 text-sm">
              <span className="text-gray-300">WhatsApp Number</span>
              <input
                value={settings.ownerControl.whatsappNumber}
                onChange={(event) =>
                  updateOwnerControl("whatsappNumber", event.target.value)
                }
                className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
              />
            </label>
            <label className="space-y-2 text-sm md:col-span-2">
              <span className="text-gray-300">Admin Access Code</span>
              <input
                type="password"
                value={settings.ownerControl.adminAccessCode}
                onChange={(event) =>
                  updateOwnerControl("adminAccessCode", event.target.value)
                }
                className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
              />
            </label>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-5 md:p-7 space-y-4">
          <h2 className="text-lg font-semibold">Website Settings</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm">
              <span className="text-gray-300">Brand Name</span>
              <input
                value={settings.website.brandName}
                onChange={(event) =>
                  updateWebsite("brandName", event.target.value)
                }
                className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
              />
            </label>
            <label className="space-y-2 text-sm">
              <span className="text-gray-300">Support Email</span>
              <input
                value={settings.website.supportEmail}
                onChange={(event) =>
                  updateWebsite("supportEmail", event.target.value)
                }
                className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-300 md:col-span-2">
              <input
                type="checkbox"
                checked={settings.website.allowPublicRegistration}
                onChange={(event) =>
                  updateWebsite("allowPublicRegistration", event.target.checked)
                }
              />
              Allow public registration
            </label>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-5 md:p-7 space-y-4">
          <h2 className="text-lg font-semibold">Role & Permission Control</h2>
          <div className="space-y-4">
            {settings.roles.map((role, roleIndex) => (
              <div
                key={role.roleName}
                className="rounded-2xl border border-white/10 bg-black/30 p-4"
              >
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-gray-300">
                  {role.roleName}
                </p>
                <div className="mt-3 grid gap-2 md:grid-cols-2">
                  {(Object.keys(capabilityLabels) as Capability[]).map(
                    (capability) => {
                      const enabled = role.capabilities.includes(capability);

                      return (
                        <label
                          key={capability}
                          className="inline-flex items-center gap-2 text-sm text-gray-300"
                        >
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={(event) =>
                              setRoleCapability(
                                roleIndex,
                                capability,
                                event.target.checked,
                              )
                            }
                          />
                          {capabilityLabels[capability]}
                        </label>
                      );
                    },
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-5 md:p-7 space-y-4">
          <h2 className="text-lg font-semibold">Payment Proof Review Queue</h2>

          {isProofsPending ? (
            <p className="text-sm text-gray-300">Loading proof records...</p>
          ) : proofsError ? (
            <p className="text-sm text-red-300">
              Failed to load proofs: {proofsError.message}
            </p>
          ) : (purchaseProofs?.length ?? 0) === 0 ? (
            <p className="text-sm text-gray-300">
              No purchase proof submissions found.
            </p>
          ) : (
            <div className="space-y-3">
              {purchaseProofs?.map((proof) => {
                const status =
                  (proof.status as PurchaseProofStatus) || "pending";
                const ownerNote = proofNotes[proof.id] ?? proof.ownerNote ?? "";

                return (
                  <div
                    key={proof.id}
                    className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white">
                        {proof.planName} • {proof.amountPaid}
                      </p>
                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${purchaseProofStatusStyles[status]}`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="grid gap-2 text-sm text-gray-300 md:grid-cols-2">
                      <p>
                        <span className="text-gray-400">Payer:</span>{" "}
                        {proof.payerName}
                      </p>
                      <p>
                        <span className="text-gray-400">WhatsApp:</span>{" "}
                        {proof.whatsappNumber}
                      </p>
                      <p>
                        <span className="text-gray-400">Reference:</span>{" "}
                        {proof.transactionReference}
                      </p>
                      <p>
                        <span className="text-gray-400">Submitted:</span>{" "}
                        {new Date(proof.createdAt).toLocaleString()}
                      </p>
                      {proof.screenshotUrl ? (
                        <p className="md:col-span-2">
                          <span className="text-gray-400">Proof URL:</span>{" "}
                          <a
                            href={proof.screenshotUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-white"
                          >
                            Open screenshot
                          </a>
                        </p>
                      ) : null}
                    </div>

                    <label className="space-y-2 text-sm block">
                      <span className="text-gray-300">Owner Note</span>
                      <input
                        value={ownerNote}
                        onChange={(event) =>
                          setProofNotes((prev) => ({
                            ...prev,
                            [proof.id]: event.target.value,
                          }))
                        }
                        placeholder="Add verification note"
                        className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2"
                      />
                    </label>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isProofUpdating}
                        onClick={() =>
                          void updateProofStatus(
                            proof.id,
                            "approved",
                            proof.ownerNote,
                          )
                        }
                        className="px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/30 disabled:opacity-60"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isProofUpdating}
                        onClick={() =>
                          void updateProofStatus(
                            proof.id,
                            "rejected",
                            proof.ownerNote,
                          )
                        }
                        className="px-3 py-1.5 rounded-full bg-red-500/20 border border-red-400/30 text-red-200 text-xs font-semibold hover:bg-red-500/30 disabled:opacity-60"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={isProofUpdating}
                        onClick={() =>
                          void updateProofStatus(
                            proof.id,
                            "pending",
                            proof.ownerNote,
                          )
                        }
                        className="px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-semibold hover:bg-amber-500/30 disabled:opacity-60"
                      >
                        Mark Pending
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {proofMutationError ? (
            <p className="text-sm text-red-300">
              Update error: {proofMutationError.message}
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
