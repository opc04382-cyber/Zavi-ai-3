import { useEffect, useState } from "react";
import { drawing } from "../lib/drawings";
import {
  FaqAccordionRow,
  type FaqAccordionRowProps,
} from "../components/FaqAccordionRow";
import { pricingConfig } from "../config/pricing";
import { listDynamicFaqs } from "../lib/dataService";
import type { AppFaqItem } from "../types/ecosystem";

const aboutFaizanFaqItems: FaqAccordionRowProps[] = [
  {
    faqToggleId: "faq-q-about-what",
    faqPanelControlsId: "faq-a-about-what",
    faqQuestion: "What is Faizan Service?",
    faqPanelId: "faq-a-about-what",
    faqPanelLabelId: "faq-q-about-what",
    faqAnswer:
      "Faizan Service is an AI character and desktop companion that lives on your Windows PC and syncs across devices with Faizan Service Cloud.",
  },
  {
    faqToggleId: "faq-q-about-not-work",
    faqPanelControlsId: "faq-a-about-not-work",
    faqQuestion: "Is Faizan Service a work or business automation tool?",
    faqPanelId: "faq-a-about-not-work",
    faqPanelLabelId: "faq-q-about-not-work",
    faqAnswer:
      "No. Faizan Service is a personal companion experience: a character you talk to with voice, persistent memories, and helpful everyday PC skills.",
  },
  {
    faqToggleId: "faq-q-about-requirements",
    faqPanelControlsId: "faq-a-about-requirements",
    faqQuestion: "What do I need to run it?",
    faqPanelId: "faq-a-about-requirements",
    faqPanelLabelId: "faq-q-about-requirements",
    faqAnswer:
      "A Windows 10 or Windows 11 (64-bit) PC, internet connection, and a microphone or keyboard.",
  },
];

const cloudAndAccessFaqItems: FaqAccordionRowProps[] = [
  {
    faqToggleId: "faq-q-plans-lifetime",
    faqPanelControlsId: "faq-a-plans-lifetime",
    faqQuestion: "Is Faizan Service free?",
    faqPanelId: "faq-a-plans-lifetime",
    faqPanelLabelId: "faq-q-plans-lifetime",
    faqAnswer: `Yes. All plans in this release are ${pricingConfig.allPlansLabel} (${pricingConfig.currencySymbol}${pricingConfig.lifetimePrice}) with Faizan Service Cloud included.`,
  },
  {
    faqToggleId: "faq-q-plans-cloud",
    faqPanelControlsId: "faq-a-plans-cloud",
    faqQuestion: "What is Faizan Service Cloud?",
    faqPanelId: "faq-a-plans-cloud",
    faqPanelLabelId: "faq-q-plans-cloud",
    faqAnswer:
      "Faizan Service Cloud runs AI responses securely on our servers and syncs your profile, voice selection, memories, and skills across desktop and web.",
  },
  {
    faqToggleId: "faq-q-payments-support",
    faqPanelControlsId: "faq-a-payments-support",
    faqQuestion: "How do I get support?",
    faqPanelId: "faq-a-payments-support",
    faqPanelLabelId: "faq-q-payments-support",
    faqAnswer:
      "Use the Contact section below to submit a tracked support ticket, open WhatsApp Support, or email support@faizanservice.com.",
  },
];

export function Faq() {
  const [dynamicFaqs, setDynamicFaqs] = useState<AppFaqItem[]>([]);

  useEffect(() => {
    let active = true;
    void listDynamicFaqs()
      .then((rows) => {
        if (active) setDynamicFaqs(rows);
      })
      .catch(() => {
        // Keep built-in FAQs if offline
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="relative">
      <section
        id="faq"
        aria-label="Frequently Asked Questions"
        className="relative border-t border-white/[0.06] pb-12 pt-24"
      >
        <div className="px-4 w-full max-w-3xl mx-auto sm:px-6">
          <div className="mb-10 text-center md:mb-12">
            <div className="border border-white/10 mb-5 inline-flex items-center bg-white/[0.04] text-[10px] font-bold tracking-[0.15em] uppercase text-[#8DC63F] mx-auto py-1 px-3 rounded-full gap-1.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3"
              >
                <use href={drawing("svg/tag.svg#i")} />
              </svg>
              FAQ
            </div>
            <h2 className="font-bold text-white tracking-tight text-3xl mb-3 md:text-4xl">
              Common Questions
            </h2>
            <p className="max-w-md text-[15px] text-[#C0C0C0] mx-auto">
              Everything you need to know before installing Faizan Service.
            </p>
          </div>

          <div className="space-y-8 md:space-y-10">
            {dynamicFaqs.length > 0 ? (
              <div>
                <h3 className="text-[13px] font-semibold mb-3 uppercase tracking-[0.14em] text-[#8DC63F] px-1">
                  Latest Owner Announcements &amp; FAQs
                </h3>
                <div className="rounded-2xl border divide-y divide-white/10 bg-white/[0.03] border-white/10 overflow-hidden">
                  {dynamicFaqs.map((item, index) => (
                    <FaqAccordionRow
                      key={item.id}
                      faqToggleId={`faq-q-dynamic-${index}`}
                      faqPanelControlsId={`faq-a-dynamic-${index}`}
                      faqQuestion={item.question}
                      faqPanelId={`faq-a-dynamic-${index}`}
                      faqPanelLabelId={`faq-q-dynamic-${index}`}
                      faqAnswer={item.answer}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <h3 className="text-[13px] font-semibold mb-3 uppercase tracking-[0.14em] text-white/60 px-1">
                About Faizan Service
              </h3>
              <div className="rounded-2xl border divide-y divide-white/10 bg-white/[0.03] border-white/10 overflow-hidden">
                {aboutFaizanFaqItems.map((item, index) => (
                  <FaqAccordionRow key={index} {...item} />
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-[13px] font-semibold mb-3 uppercase tracking-[0.14em] text-white/60 px-1">
                Cloud, Access &amp; Support
              </h3>
              <div className="rounded-2xl border divide-y divide-white/10 bg-white/[0.03] border-white/10 overflow-hidden">
                {cloudAndAccessFaqItems.map((item, index) => (
                  <FaqAccordionRow key={index} {...item} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </section>
  );
}
