import { useEffect, useRef, useState } from "react";
import { queryClient } from "@animaapp/playground-react-sdk";
import {
  LOCAL_AUTH_REQUEST_EVENT,
  setLocalAuthUser,
} from "../lib/animaFallback";
import { defaultSuperAdminSettings } from "../config/integrations";

export function LocalAuthModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState(defaultSuperAdminSettings.ownerControl.ownerEmail);
  const [name, setName] = useState(defaultSuperAdminSettings.ownerControl.ownerName);
  const [error, setError] = useState("");
  const resolverRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const onAuthRequest = (event: Event) => {
      const custom = event as CustomEvent<{ resolve?: () => void }>;
      resolverRef.current = custom.detail?.resolve ?? null;
      setError("");
      setIsOpen(true);
    };

    window.addEventListener(LOCAL_AUTH_REQUEST_EVENT, onAuthRequest);
    return () => {
      window.removeEventListener(LOCAL_AUTH_REQUEST_EVENT, onAuthRequest);
    };
  }, []);

  if (!isOpen) {
    return null;
  }

  const closeModal = () => {
    setIsOpen(false);
    resolverRef.current?.();
    resolverRef.current = null;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedName = name.trim() || "Owner";
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    setLocalAuthUser({
      id: `local-${Date.now()}`,
      email: trimmedEmail,
      name: trimmedName,
      role: "admin",
    });

    void queryClient.invalidateQueries({ queryKey: ["user"] });
    closeModal();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="local-auth-heading"
      className="fixed inset-0 z-[210] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0c0e13] p-6 text-white shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-cyan-300">
              Desktop & Offline Sign In
            </p>
            <h2 id="local-auth-heading" className="mt-1 text-xl font-semibold">
              Sign in to Zavi AI
            </h2>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close sign in dialog"
            className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-gray-300 hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <p className="text-xs leading-relaxed text-gray-400">
          Enter your owner email to authenticate your local session before
          verifying your Super Admin access code.
        </p>

        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Display Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-white"
            placeholder="Faizan Rajak"
          />
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-white"
            placeholder="owner@faizanservice.com"
          />
        </label>

        {error ? <p className="text-xs text-red-300">{error}</p> : null}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={closeModal}
            className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-gray-200 hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-gray-100"
          >
            Continue
          </button>
        </div>
      </form>
    </div>
  );
}
