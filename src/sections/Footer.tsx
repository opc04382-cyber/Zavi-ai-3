import { drawing } from "../lib/drawings";
import { triggerWindowsDownload } from "../lib/download";
import {
  OFFICIAL_LOGO_SRC,
  OFFICIAL_PRODUCT_NAME,
} from "../config/brand";

type FooterLinkItemProps = {
  linkHref: string;
  linkLabel: string;
};

function FooterLinkItem({ linkHref, linkLabel }: FooterLinkItemProps) {
  return (
    <li className="mt-[calc(.375rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.375rem*var(--tw-space-y-reverse))]">
      <a
        className="text-gray-400 hover:text-[#8DC63F] transition-colors duration-300 inline-block text-[14px] py-1"
        href={linkHref}
      >
        {linkLabel}
      </a>
    </li>
  );
}

const downloadHref = "#download";

const productNavLinks: FooterLinkItemProps[] = [
  { linkHref: "#about", linkLabel: "AI Character for PC" },
  { linkHref: "#pricing", linkLabel: "Pricing" },
  { linkHref: "#app", linkLabel: `${OFFICIAL_PRODUCT_NAME} Web App` },
  { linkHref: downloadHref, linkLabel: "Download" },
  { linkHref: downloadHref, linkLabel: "Releases" },
  { linkHref: "#blog", linkLabel: "Changelog" },
];

const resourceNavLinks: FooterLinkItemProps[] = [
  { linkHref: "#about", linkLabel: "Compare" },
  { linkHref: "#about", linkLabel: "Copilot Alternative" },
  { linkHref: "#about", linkLabel: "Cortana Replacement" },
  { linkHref: "#about", linkLabel: "Urdu / Hindi" },
  { linkHref: "#guide", linkLabel: "User Guide" },
  { linkHref: "#pricing", linkLabel: `Is ${OFFICIAL_PRODUCT_NAME} Free?` },
];

const legalNavLinks: FooterLinkItemProps[] = [
  { linkHref: "#privacy", linkLabel: "Privacy" },
  { linkHref: "#terms", linkLabel: "Refund" },
  { linkHref: "#terms", linkLabel: "Delivery" },
];

export function Footer() {
  return (
    <div className="relative bg-black">
      <footer
        aria-label={`${OFFICIAL_PRODUCT_NAME} Footer`}
        className="relative z-10 bg-transparent"
      >
        <div
          id="get-started"
          className="border-t border-white/[0.07]"
        >
          <div className="w-full max-w-6xl mx-auto py-16 px-6 md:py-20">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-3xl font-semibold mb-3 leading-[1.1] tracking-[-0.022em] text-white md:text-4xl/10">
                  Your desktop is waiting.
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-[#C0C0C0] md:text-base/6">
                  Download Windows 64-bit Desktop or launch Faizan Service in
                  your browser now with synchronized cloud memory.
                </p>
              </div>
              <div className="flex flex-col gap-4 shrink-0 sm:flex-row">
                <a
                  className="btn-pill text-black bg-gradient-to-r from-[#8DC63F] to-[#00A651] shadow-[0_12px_40px_-10px_rgba(141,198,63,0.4)] hover:brightness-110"
                  href="#download"
                  onClick={(event) => {
                    event.preventDefault();
                    triggerWindowsDownload("footer_download_cta");
                  }}
                >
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
                    className="size-4"
                  >
                    <use href={drawing("svg/btn-pill.svg#i")} />
                  </svg>
                  {" Download for Windows"}
                </a>
                <a
                  className="btn-pill border border-[#00BFFF]/40 text-white bg-[#00BFFF]/10 hover:bg-[#00BFFF]/20"
                  href="#app"
                >
                  {"Open Web App "}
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
                    className="size-4"
                  >
                    <use href={drawing("svg/graphic.svg#i")} />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t border-white/[0.07]">
          <div className="w-full max-w-6xl mx-auto py-16 px-6">
            <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-4 md:pr-10">
                <a
                  className="flex items-center group w-fit gap-2.5"
                  href="#home"
                >
                  <img
                    src={OFFICIAL_LOGO_SRC}
                    alt={`${OFFICIAL_PRODUCT_NAME} official logo`}
                    className="group-hover:scale-110 object-contain rounded-lg duration-150 size-8"
                    decoding="async"
                  />
                  <span className="text-white font-bold tracking-tight text-sm uppercase">
                    {OFFICIAL_PRODUCT_NAME}
                  </span>
                </a>
                <p className="text-gray-400 mt-5 max-w-sm text-[14px] leading-relaxed text-[rgb(156_163_175/var(--tw-text-opacity,1))]">
                  Faizan Service is an AI character that lives inside your
                  Windows PC. It listens, talks back, remembers you, and turns
                  your desktop into a futuristic interactive experience.
                </p>
                <div className="space-y-3 mt-7">
                  <div className="flex [display:flex] items-start gap-2.5">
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
                      className="text-gray-500 mt-0.5 shrink-0 text-[rgb(107_114_128/var(--tw-text-opacity,1))] size-[1rem]"
                    >
                      <use href={drawing("svg/graphic-7.svg#i")} />
                    </svg>
                    <span className="text-gray-400 text-[13px] leading-relaxed text-[rgb(156_163_175/var(--tw-text-opacity,1))]">
                      Punjab, Multan Road, Vehari, Pakistan
                    </span>
                  </div>
                  <div className="flex items-center [display:flex] [align-items:center] mt-[calc(.75rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.75rem*var(--tw-space-y-reverse))] gap-2.5">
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
                      className="text-gray-500 shrink-0 text-[rgb(107_114_128/var(--tw-text-opacity,1))] size-[1rem]"
                    >
                      <use href={drawing("svg/graphic-8.svg#i")} />
                    </svg>
                    <a
                      href="mailto:support@faizanservice.com"
                      className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] text-[13px] [transition-duration:0.3s] [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                    >
                      support@faizanservice.com
                    </a>
                  </div>
                </div>
                <div className="flex items-center mt-7 [display:flex] [align-items:center] gap-3">
                  <a
                    href="https://whatsapp.com/channel/0029Vb7xmNY9WtBy6r5igW0y"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="rounded-full border border-white/10 flex items-center text-gray-400 hover:text-[#25D366] transition-all text-[rgb(156_163_175/var(--tw-text-opacity,1))] [display:flex] [align-items:center] justify-center bg-[rgba(255,255,255,0.04)] [transition-property:all] ease-in-out duration-150 [border-width:1px] border-[rgba(255,255,255,0.1)] rounded-[9999px] size-[2.25rem] focus-visible:rounded-md [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(37_211_102/var(--tw-text-opacity,1))] hover:border-[rgba(255,255,255,0.2)]"
                  >
                    <svg
                      className="fill-current size-[1rem]"
                      viewBox="0 0 24 24"
                    >
                      <use href={drawing("svg/whatsapp.svg#i")} />
                    </svg>
                  </a>
                  <a
                    href="https://www.instagram.com/inventorusman?igsh=MW1iOGwyNTBnZmc2bw=="
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="rounded-full border border-white/10 flex items-center text-gray-400 hover:text-[#E1306C] transition-all text-[rgb(156_163_175/var(--tw-text-opacity,1))] [display:flex] [align-items:center] justify-center bg-[rgba(255,255,255,0.04)] [transition-property:all] ease-in-out duration-150 [border-width:1px] border-[rgba(255,255,255,0.1)] rounded-[9999px] size-[2.25rem] focus-visible:rounded-md [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(225_48_108/var(--tw-text-opacity,1))] hover:border-[rgba(255,255,255,0.2)]"
                  >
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
                      className="size-[1rem]"
                    >
                      <use href={drawing("svg/instagram.svg#i")} />
                    </svg>
                  </a>
                  <a
                    href="https://youtube.com/@inventorusman?si=P4s8H2lpRQnghJv4"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    className="rounded-full border border-white/10 flex items-center text-gray-400 hover:text-[#FF0000] transition-all text-[rgb(156_163_175/var(--tw-text-opacity,1))] [display:flex] [align-items:center] justify-center bg-[rgba(255,255,255,0.04)] [transition-property:all] ease-in-out duration-150 [border-width:1px] border-[rgba(255,255,255,0.1)] rounded-[9999px] size-[2.25rem] focus-visible:rounded-md [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_0_0/var(--tw-text-opacity,1))] hover:border-[rgba(255,255,255,0.2)]"
                  >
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
                      className="size-[1rem]"
                    >
                      <use href={drawing("svg/youtube.svg#i")} />
                    </svg>
                  </a>
                  <a
                    href={
                      "https://www.tiktok.com/@inventorusman?_r=1&_t=ZS-94tT8dK1PSG"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok"
                    className="rounded-full border border-white/10 flex items-center text-gray-400 hover:text-white transition-all text-[rgb(156_163_175/var(--tw-text-opacity,1))] [display:flex] [align-items:center] justify-center bg-[rgba(255,255,255,0.04)] [transition-property:all] ease-in-out duration-150 [border-width:1px] border-[rgba(255,255,255,0.1)] rounded-[9999px] size-[2.25rem] focus-visible:rounded-md [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))] hover:border-[rgba(255,255,255,0.2)]"
                  >
                    <svg
                      className="fill-current size-[1rem]"
                      viewBox="0 0 24 24"
                    >
                      <use href={drawing("svg/tiktok.svg#i")} />
                    </svg>
                  </a>
                </div>
              </div>
              <div className="grid [display:grid] grid-cols-[repeat(2,minmax(0px,1fr))] gap-8 min-[640px]:grid-cols-[repeat(3,minmax(0px,1fr))] min-[1024px]:grid-cols-[repeat(5,minmax(0px,1fr))] min-[768px]:col-span-8">
                <div>
                  <h4 className="font-bold text-gray-500 text-[11px] [font-weight:700] mb-5 uppercase tracking-[0.15em] text-[rgb(107_114_128/var(--tw-text-opacity,1))]">
                    Product
                  </h4>
                  <ul className="space-y-1.5">
                    <li>
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#home"
                      >
                        Overview
                      </a>
                    </li>
                    {productNavLinks.map((item, index) => (
                      <FooterLinkItem key={index} {...item} />
                    ))}
                    <li className="mt-[calc(.375rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.375rem*var(--tw-space-y-reverse))]">
                      <a
                        className="text-gray-400 hover:text-[#8DC63F] transition-colors duration-300 inline-block text-[14px] text-left py-1"
                        href="#reviews"
                      >
                        Reviews
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold text-gray-500 text-[11px] [font-weight:700] mb-5 uppercase tracking-[0.15em] text-[rgb(107_114_128/var(--tw-text-opacity,1))]">
                    Features
                  </h4>
                  <ul className="space-y-1.5">
                    <li>
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#about"
                      >
                        Voice Control
                      </a>
                    </li>
                    <li className="mt-[calc(.375rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.375rem*var(--tw-space-y-reverse))]">
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#about"
                      >
                        Everyday Help
                      </a>
                    </li>
                    <li className="mt-[calc(.375rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.375rem*var(--tw-space-y-reverse))]">
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#about"
                      >
                        {"Privacy & Control"}
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold text-gray-500 text-[11px] [font-weight:700] mb-5 uppercase tracking-[0.15em] text-[rgb(107_114_128/var(--tw-text-opacity,1))]">
                    Resources
                  </h4>
                  <ul className="space-y-1.5">
                    <li>
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#about"
                      >
                        Use Cases
                      </a>
                    </li>
                    {resourceNavLinks.map((item, index) => (
                      <FooterLinkItem key={index} {...item} />
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold text-gray-500 text-[11px] [font-weight:700] mb-5 uppercase tracking-[0.15em] text-[rgb(107_114_128/var(--tw-text-opacity,1))]">
                    Company
                  </h4>
                  <ul className="space-y-1.5">
                    <li>
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#about"
                      >
                        About
                      </a>
                    </li>
                    <li className="mt-[calc(.375rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.375rem*var(--tw-space-y-reverse))]">
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#blog"
                      >
                        Blog
                      </a>
                    </li>
                    <li className="mt-[calc(.375rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.375rem*var(--tw-space-y-reverse))]">
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#guide"
                      >
                        Guide
                      </a>
                    </li>
                    <li className="mt-[calc(.375rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.375rem*var(--tw-space-y-reverse))]">
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[14px] text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-left [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#faq"
                      >
                        FAQ
                      </a>
                    </li>
                    <li className="mt-[calc(.375rem*calc(1-var(--tw-space-y-reverse)))] mb-[calc(.375rem*var(--tw-space-y-reverse))]">
                      <a
                        className="text-gray-400 hover:text-white transition-colors duration-300 text-[rgb(156_163_175/var(--tw-text-opacity,1))] inline-block text-[14px] [transition-duration:0.3s] py-1 [@media(prefers-reduced-motion:reduce)]:duration-[0.01ms]! hover:text-[rgb(255_255_255/var(--tw-text-opacity,1))]"
                        href="#contact"
                      >
                        Contact
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold text-gray-500 text-[11px] [font-weight:700] mb-5 uppercase tracking-[0.15em] text-[rgb(107_114_128/var(--tw-text-opacity,1))]">
                    Legal
                  </h4>
                  <ul className="space-y-1.5">
                    <li>
                      <a
                        className="text-gray-400 hover:text-[#8DC63F] transition-colors duration-300 inline-block text-[14px] py-1"
                        href="#terms"
                      >
                        Terms
                      </a>
                    </li>
                    {legalNavLinks.map((item, index) => (
                      <FooterLinkItem key={index} {...item} />
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="[border-top-width:1px] border-[rgba(255,255,255,0.07)]">
          <div className="flex flex-col justify-between items-center gap-4 [width:100%] max-w-6xl [display:flex] [flex-direction:column] [align-items:center] [justify-content:space-between] mx-auto py-7 px-6 [gap:1rem] min-[768px]:flex-row">
            <p className="text-gray-500 text-[13px] text-[rgb(107_114_128/var(--tw-text-opacity,1))]">
              {"© "}
              {"2026"}
              {" Faizan Service. All rights reserved."}
            </p>
            <div className="flex items-center text-[13px] gap-2.5">
              <span className="text-gray-500">
                Crafted for Windows 10 &amp; 11 (64-bit)
              </span>
              <span className="text-[#8DC63F] font-medium">
                {OFFICIAL_PRODUCT_NAME}
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
