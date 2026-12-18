import { useState } from "react";
import { useMutation } from "@animaapp/playground-react-sdk";
import { notifyApp } from "../lib/notify";

type ProofSubmissionModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function ProofSubmissionModal({
  isOpen,
  onClose,
}: ProofSubmissionModalProps) {
  const [payerName, setPayerName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const { create: createPurchaseProof, isPending } =
    useMutation("PurchaseProof");

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedRef = transactionReference.trim();
    if (trimmedRef.length < 3) {
      setErrorMessage(
        "Valid proof/reference code required (minimum 3 characters).",
      );
      return;
    }

    setErrorMessage("");
    try {
      await createPurchaseProof({
        status: "pending",
        payerName: payerName.trim() || "Verified User",
        whatsappNumber: whatsappNumber.trim() || "Not provided",
        transactionReference: trimmedRef,
        amountPaid: "$0 (Free Release)",
        planName: "Free Gen 3",
        screenshotUrl: "",
        ownerNote: "",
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
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proof-modal-title"
      className="fixed inset-0 z-[210] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg rounded-3xl border border-emerald-500/20 bg-[#0b0e12] p-6 text-white shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400">
              Verified Community Proof
            </p>
            <h3 id="proof-modal-title" className="mt-1 text-xl font-semibold">
              In-App Feedback & Proof Submission
            </h3>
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

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2 text-xs leading-relaxed text-gray-300">
          <p className="font-semibold text-white">
            WhatsApp Verified Feedback · Windows v3.1.26
          </p>
          <p className="italic text-gray-300">
            &ldquo;Faizan Service feels more like a true assistant than a
            command-based tool. Its ability to understand intent and execute
            complex tasks naturally is impressive.&rdquo;
          </p>
          <p className="text-[11px] text-gray-400">
            Yahan sirf proof/reference code submit karein — personal sensitive
            data zaroori nahi hai.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <label className="block space-y-1 text-xs">
            <span className="text-gray-300">
              Proof / Reference Code <span className="text-emerald-400">*</span>
            </span>
            <input
              type="text"
              required
              minLength={3}
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="e.g. ZAVI-REF-2026"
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
              className="rounded-full bg-emerald-400 px-5 py-2 text-xs font-semibold text-black hover:bg-emerald-300 disabled:opacity-60"
            >
              {isPending ? "Submitting..." : "Submit Proof Code"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
