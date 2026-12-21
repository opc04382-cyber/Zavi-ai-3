import { useState } from "react";
import { useSupabaseAuth } from "../contexts/SupabaseContext";
import { submitSupportTicket } from "../lib/dataService";
import { notifyApp } from "../lib/notify";
import { OFFICIAL_PRODUCT_NAME } from "../config/brand";

type LegalTab = "contact" | "terms" | "privacy";

export function ContactAndLegalSection() {
  const { user, isVerified, publicConfig, openAuthModal } = useSupabaseAuth();
  const [activeTab, setActiveTab] = useState<LegalTab>("contact");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !isVerified) {
      openAuthModal("signin");
      return;
    }
    if (!subject.trim() || !message.trim()) return;
    setBusy(true);
    try {
      await submitSupportTicket(user.uid, {
        senderName: senderName.trim() || user.displayName || "Faizan User",
        senderEmail: senderEmail.trim() || user.email || publicConfig.supportEmail,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject("");
      setMessage("");
      notifyApp("Support message sent to Faizan Service.", "success");
    } catch {
      notifyApp("Could not submit support message. Please retry.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      id="contact"
      aria-label="Contact, Terms, and Privacy"
      className="relative border-t border-white/[0.06] py-20 px-4 sm:px-6"
    >
      <div id="terms" className="relative -top-24" />
      <div id="privacy" className="relative -top-24" />

      <div className="mx-auto max-w-4xl space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8DC63F]/25 bg-[#8DC63F]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8DC63F]">
            Support &amp; Legal
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
            Contact &amp; Official Policies
          </h2>
          <p className="text-sm text-[#C0C0C0]">
            Reach the {OFFICIAL_PRODUCT_NAME} team directly or review our terms
            and privacy commitments.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {[
            { id: "contact" as const, label: "Contact Support" },
            { id: "terms" as const, label: "Terms of Service" },
            { id: "privacy" as const, label: "Privacy & Security" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition-all ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-[#8DC63F] to-[#00A651] text-black"
                  : "border border-white/15 bg-white/[0.03] text-[#C0C0C0] hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "contact" ? (
          <div className="grid gap-6 rounded-3xl border border-white/10 bg-[#060908] p-6 sm:p-8 md:grid-cols-[0.9fr_1.1fr]">
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white">
                Direct Support Desk
              </h3>
              <p className="text-sm leading-relaxed text-[#C0C0C0]">
                Need installation help, cloud sync assistance, or custom setup?
                Send a ticket tracked in our Owner Admin desk.
              </p>
              <dl className="space-y-3 text-xs text-[#C0C0C0]">
                <div>
                  <dt className="text-gray-500 uppercase tracking-wider font-semibold">
                    Email
                  </dt>
                  <dd className="text-white font-medium mt-0.5">
                    <a
                      href={`mailto:${publicConfig.supportEmail}`}
                      className="text-[#00BFFF] hover:underline"
                    >
                      {publicConfig.supportEmail}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500 uppercase tracking-wider font-semibold">
                    WhatsApp Support
                  </dt>
                  <dd className="text-white font-medium mt-0.5">
                    {publicConfig.whatsappNumber || "+92-300-0000000"}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500 uppercase tracking-wider font-semibold">
                    Office
                  </dt>
                  <dd className="mt-0.5">Punjab, Multan Road, Vehari, Pakistan</dd>
                </div>
              </dl>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
              {!user ? (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#00BFFF]/25 bg-[#00BFFF]/10 p-3 text-xs text-[#C0C0C0]">
                  <span>Sign in to send a tracked ticket.</span>
                  <button
                    type="button"
                    onClick={() => openAuthModal("signin")}
                    className="rounded-full bg-[#00BFFF] px-3.5 py-1 font-semibold text-black shrink-0"
                  >
                    Sign In
                  </button>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
                />
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="Email address"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
                />
              </div>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (e.g. Windows installation question)"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
              />
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question or issue..."
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-gradient-to-r from-[#8DC63F] to-[#00A651] px-6 py-2.5 text-sm font-semibold text-black hover:brightness-110 disabled:opacity-60"
              >
                {busy ? "Sending..." : "Send Support Ticket"}
              </button>
            </form>
          </div>
        ) : activeTab === "terms" ? (
          <div className="rounded-3xl border border-white/10 bg-[#060908] p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-[#C0C0C0]">
            <h3 className="text-xl font-semibold text-white">
              {OFFICIAL_PRODUCT_NAME} Terms of Service &amp; Delivery Policy
            </h3>
            <p>
              <strong>1. License &amp; Software Use:</strong> {OFFICIAL_PRODUCT_NAME}{" "}
              is licensed for personal Windows 10/11 desktop and synchronized
              web use on up to 3 personal devices per user account.
            </p>
            <p>
              <strong>2. Delivery:</strong> The Windows 64-bit installer (
              <code>Faizan-Service-Setup.exe</code>) is delivered digitally via
              verified GitHub Releases and our Download portal.
            </p>
            <p>
              <strong>3. Free Release &amp; Refunds:</strong> This current
              Generation 3 release is offered at $0 FREE with no mandatory
              payment details required. If paid plans are enabled in future
              releases, refund and support requests are handled via{" "}
              {publicConfig.supportEmail}.
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#060908] p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-[#C0C0C0]">
            <h3 className="text-xl font-semibold text-white">
              {OFFICIAL_PRODUCT_NAME} Privacy &amp; Data Protection Policy
            </h3>
            <p>
              <strong>1. Private Account Isolation:</strong> Your memories,
              skills, conversation history, and private settings are isolated
              under your verified Firebase UID and protected by strict Firestore
              Security Rules.
            </p>
            <p>
              <strong>2. Microphone &amp; Voice Processing:</strong> Voice
              capture occurs only when you activate the microphone or
              Push-to-Talk key inside the desktop workspace.
            </p>
            <p>
              <strong>3. No Secret Leakage:</strong> Server-managed{" "}
              {OFFICIAL_PRODUCT_NAME} Cloud AI never exposes service credentials
              in client bundles or browsers.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
