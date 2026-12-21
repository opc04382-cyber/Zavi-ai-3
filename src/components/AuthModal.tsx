import { useEffect, useState } from "react";
import { useSupabaseAuth } from "../contexts/SupabaseContext";
import { OFFICIAL_LOGO_SRC, OFFICIAL_PRODUCT_NAME } from "../config/brand";
import { notifyApp } from "../lib/notify";

export function AuthModal() {
  const {
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    publicConfig,
  } = useSupabaseAuth();

  const [mode, setMode] = useState<"signin" | "signup">(authModalMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [canResendVerification, setCanResendVerification] = useState(false);

  useEffect(() => {
    setMode(authModalMode);
    setError("");
    setCanResendVerification(false);
  }, [authModalMode, isAuthModalOpen]);

  if (!isAuthModalOpen) {
    return null;
  }

  const handleGoogle = async () => {
    setError("");
    setBusy(true);
    try {
      await signInWithGoogle();
      notifyApp(`Signed in to ${OFFICIAL_PRODUCT_NAME}.`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google Sign-In failed.";
      setError(
        msg.includes("popup")
          ? "Popup was blocked or closed. Please allow popups or try Email login."
          : msg,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setCanResendVerification(false);
    setBusy(true);
    try {
      if (mode === "signup") {
        if (!publicConfig.allowPublicRegistration) {
          setError("Public sign-up is currently paused by the administrator.");
          setBusy(false);
          return;
        }
        await signUpWithEmail(name, email, password);
        notifyApp(
          "Account created. Please check your inbox for the email verification link.",
          "success",
        );
      } else {
        await signInWithEmail(email, password);
        notifyApp(`Welcome back to ${OFFICIAL_PRODUCT_NAME}.`, "success");
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const normalized = raw.toLowerCase();
      if (normalized.includes("invalid login credentials")) {
        setError("Incorrect email or password. If you are new, create a free account first.");
      } else if (normalized.includes("email not confirmed")) {
        setError("Please verify your email from your inbox, then sign in again.");
        setCanResendVerification(true);
      } else if (normalized.includes("user already registered")) {
        setError("This email already has an account. Switch to Sign In.");
      } else {
        setError(raw);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="faizan-auth-heading"
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#8DC63F]/30 bg-[#070b09] p-6 text-white shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="Faizan Service logo"
              className="size-10 rounded-xl object-contain border border-[#8DC63F]/30"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8DC63F]">
                Unified Cloud Account
              </p>
              <h2 id="faizan-auth-heading" className="text-xl font-semibold">
                {mode === "signup"
                  ? `Create ${OFFICIAL_PRODUCT_NAME} Account`
                  : `Sign in to ${OFFICIAL_PRODUCT_NAME}`}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-[#C0C0C0] hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#C0C0C0]">
          One account works across the website and the Windows Desktop app —
          syncing your memories, AI characters, voice settings, and skills.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogle()}
          className="w-full flex items-center justify-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-gray-100 transition-colors disabled:opacity-60"
        >
          <span className="font-bold text-[#00A651]">G</span>
          Continue with Google
        </button>

        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.15em] text-gray-500">
          <span className="h-px flex-1 bg-white/10" />
          <span>or email</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
          {mode === "signup" ? (
            <label className="block space-y-1 text-xs">
              <span className="text-[#C0C0C0]">Your Name</span>
              <input
                type="text"
                required
                minLength={1}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Faizan"
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </label>
          ) : null}

          <label className="block space-y-1 text-xs">
            <span className="text-[#C0C0C0]">Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="text-[#C0C0C0]">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
            />
          </label>

          {error ? (
            <p className="rounded-xl border border-red-400/25 bg-red-500/10 p-2.5 text-xs text-red-200">
              {error}
            </p>
          ) : null}
          {canResendVerification ? (
            <button
              type="button"
              disabled={busy || !email.trim()}
              onClick={async () => {
                setBusy(true);
                try {
                  await resendVerificationEmail(email);
                  setError("Verification email sent. Check your inbox and spam folder.");
                  setCanResendVerification(false);
                } catch (err) {
                  setError(err instanceof Error ? err.message : String(err));
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full rounded-xl border border-[#00BFFF]/30 px-3 py-2 text-xs font-semibold text-[#00BFFF] disabled:opacity-50"
            >
              Resend verification email
            </button>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-gradient-to-r from-[#8DC63F] to-[#00A651] px-5 py-2.5 text-sm font-semibold text-black hover:brightness-110 transition-all disabled:opacity-60"
          >
            {busy
              ? "Please wait..."
              : mode === "signup"
                ? "Create Free Account"
                : "Sign In with Email"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#C0C0C0] pt-1">
          <span>
            {mode === "signup"
              ? "Already registered?"
              : "New to Faizan Service?"}
          </span>
          <button
            type="button"
            onClick={() => openAuthModal(mode === "signup" ? "signin" : "signup")}
            className="font-semibold text-[#00BFFF] hover:underline"
          >
            {mode === "signup" ? "Sign in instead" : "Create free account"}
          </button>
        </div>
      </div>
    </div>
  );
}
