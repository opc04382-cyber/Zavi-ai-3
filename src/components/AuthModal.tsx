import { useEffect, useRef, useState } from "react";
import { canUsePopupAuth, describeAuthError } from "../lib/authUiPolicy";
import "./auth-modal.css";
import { useFirebase } from "../contexts/FirebaseContext";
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
    publicConfig,
  } = useFirebase();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const popupSupported = canUsePopupAuth(window.location.protocol);
  const [mode, setMode] = useState<"signin" | "signup">(authModalMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword,setConfirmPassword]=useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode(authModalMode);
    setError("");
    if (!isAuthModalOpen) {setPassword("");setConfirmPassword("");}
  }, [authModalMode, isAuthModalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isAuthModalOpen || !dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) {
    return null;
  }

  const handleGoogle = async () => {
    if (!popupSupported) return;
    setError("");
    setBusy(true);
    try {
      await signInWithGoogle();
      notifyApp(`Signed in to ${OFFICIAL_PRODUCT_NAME}.`, "success");
    } catch (err) {
      setError(describeAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signup") {
        if(password!==confirmPassword){setError("Passwords do not match.");return;}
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
      setError(describeAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="faizan-auth-heading"
      className="zavi-auth-dialog"
      onCancel={(event) => { event.preventDefault(); closeAuthModal(); }}
    >
      <div className="zavi-auth-panel">
        <div className="zavi-auth-header">
          <div className="zavi-auth-identity">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="ZAVI AI logo"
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
          disabled={busy || !popupSupported}
          onClick={() => void handleGoogle()}
          className="w-full flex items-center justify-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-gray-100 transition-colors disabled:opacity-60"
        >
          <span className="font-bold text-[#00A651]">G</span>
          Continue with Google
        </button>
        {!popupSupported && <p className="zavi-auth-note">Google Sign-In is not available in this local Windows build. Use email and password below.</p>}

        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.15em] text-gray-500">
          <span className="h-px flex-1 bg-white/10" />
          <span>or email</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={(e) => void handleEmailSubmit(e)} className="zavi-auth-form">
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
                placeholder="Your name"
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

          {mode === "signup" && <label className="block space-y-1 text-xs"><span className="text-[#C0C0C0]">Confirm password</span><input type="password" required minLength={6} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} autoComplete="new-password" className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"/></label>}
          {error ? (
            <p role="alert" className="zavi-auth-error">
              {error}
            </p>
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
              : "New to ZAVI AI?"}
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
    </dialog>
  );
}
