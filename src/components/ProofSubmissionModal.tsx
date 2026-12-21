import { useState } from "react";
import { useSupabaseAuth } from "../contexts/SupabaseContext";
import { submitPurchaseProof } from "../lib/dataService";
import { notifyApp } from "../lib/notify";
import { OFFICIAL_LOGO_SRC, OFFICIAL_PRODUCT_NAME } from "../config/brand";

type ProofSubmissionModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function ProofSubmissionModal({
  isOpen,
  onClose,
}: ProofSubmissionModalProps) {
  const { user, isVerified, openAuthModal } = useSupabaseAuth();
  const [payerName, setPayerName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !isVerified) {
      openAuthModal("signin");
      return;
    }

    const trimmedRef = transactionReference.trim();
    if (trimmedRef.length < 3) {
      setErrorMessage(
        "Valid proof/reference code required (minimum 3 characters).",
      );
      return;
    }

    setErrorMessage("");
    setIsPending(true);
    try {
      await submitPurchaseProof(user.uid, {
        payerName: payerName.trim() || user.displayName || "Verified User",
        whatsappNumber: whatsappNumber.trim(),
        transactionReference: trimmedRef,
        amountPaid: "$0 (Free Release)",
        planName: "Free Gen 3",
      });

      notifyApp(
        `Proof reference "${trimmedRef}" added to owner review queue.`,
        "success",
      );
      setPayerName("");
      setWhatsappNumber("");
      setTransactionReference("");
      onClose();
    } catch {
      setErrorMessage("Could not submit proof right now. Please try again.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proof-modal-title"
      className="fixed inset-0 z-[210] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#8DC63F]/30 bg-[#070b09] p-6 text-white shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="Faizan Service logo"
              className="size-10 rounded-xl object-contain border border-[#8DC63F]/30"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8DC63F]">
                Verified Community Proof
              </p>
              <h3 id="proof-modal-title" className="text-xl font-semibold">
                {OFFICIAL_PRODUCT_NAME} Proof Submission
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof modal"
            className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-gray-300 hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2 text-xs leading-relaxed text-[#C0C0C0]">
          <p className="font-semibold text-white">
            Verified Community Feedback · {OFFICIAL_PRODUCT_NAME}
          </p>
          <p className="italic">
            &ldquo;{OFFICIAL_PRODUCT_NAME} feels more like a true assistant than
            a command-based tool. Its ability to understand intent and speak
            naturally is remarkable.&rdquo;
          </p>
          <p className="text-[11px] text-gray-400">
            Submit a reference or proof code to the owner verification queue.
          </p>
        </div>

        {!user ? (
          <div className="rounded-2xl border border-[#00BFFF]/25 bg-[#00BFFF]/10 p-4 text-xs text-[#C0C0C0] flex items-center justify-between gap-3">
            <span>Please sign in to submit a verified proof record.</span>
            <button
              type="button"
              onClick={() => openAuthModal("signin")}
              className="rounded-full bg-[#00BFFF] px-4 py-1.5 font-semibold text-black shrink-0"
            >
              Sign In
            </button>
          </div>
        ) : null}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <label className="block space-y-1 text-xs">
            <span className="text-gray-300">
              Proof / Reference Code <span className="text-[#8DC63F]">*</span>
            </span>
            <input
              type="text"
              required
              minLength={3}
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="e.g. FS-REF-2026"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <span className="text-gray-300">Name (optional)</span>
              <input
                type="text"
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-gray-300">WhatsApp (optional)</span>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+92-300-0000000"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>

          {errorMessage ? (
            <p className="text-xs text-red-300">{errorMessage}</p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-gray-200 hover:bg-white/10"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-full bg-[#8DC63F] px-5 py-2 text-xs font-semibold text-black hover:bg-[#00A651] hover:text-white disabled:opacity-60"
            >
              {isPending ? "Submitting..." : "Submit Proof Code"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
