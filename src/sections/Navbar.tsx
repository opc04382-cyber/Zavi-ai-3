import { useState } from "react";
import { drawing } from "../lib/drawings";
import { useSupabaseAuth } from "../contexts/SupabaseContext";
import {
  OFFICIAL_LOGO_SRC,
  OFFICIAL_PRODUCT_NAME,
} from "../config/brand";

type TopNavLinkProps = {
  navHref: string;
  navLabel: string;
};

function TopNavLink({ navHref, navLabel }: TopNavLinkProps) {
  return (
    <a
      className="text-gray-300 hover:text-[#8DC63F] tracking-tight transition-colors duration-300 whitespace-nowrap text-[13px] font-semibold"
      href={navHref}
    >
      {navLabel}
    </a>
  );
}

const topNavLinks: TopNavLinkProps[] = [
  { navHref: "#home", navLabel: "Home" },
  { navHref: "#about", navLabel: "About" },
  { navHref: "#pricing", navLabel: "Pricing" },
  { navHref: "#download", navLabel: "Download" },
  { navHref: "#blog", navLabel: "Blog" },
  { navHref: "#guide", navLabel: "Guide" },
  { navHref: "#reviews", navLabel: "Reviews" },
  { navHref: "#faq", navLabel: "FAQ" },
  { navHref: "#contact", navLabel: "Contact" },
];

export function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, isAdminUser, openAuthModal } = useSupabaseAuth();

  return (
    <div className="w-full flex md:p-6 pointer-events-none fixed left-0 top-0 z-100 justify-center p-4 min-[768px]:p-6">
      <nav className="pointer-events-auto flex items-center justify-between gap-4 w-full max-w-[1160px] px-4 py-2 md:px-6 md:py-3 rounded-full border border-[#8DC63F]/25 bg-black/75 backdrop-blur-xl transition-all duration-500 shadow-[0_12px_40px_-15px_rgba(0,0,0,0.85)]">
        <div className="flex items-center shrink-0">
          <a
            className="flex items-center gap-2.5 group"
            aria-label={`${OFFICIAL_PRODUCT_NAME} — Home`}
            href="#home"
          >
            <img
              src={OFFICIAL_LOGO_SRC}
              alt={`${OFFICIAL_PRODUCT_NAME} official logo`}
              className="duration-300 group-hover:scale-110 object-contain rounded-lg size-7 min-[768px]:size-8"
              loading="eager"
              decoding="sync"
            />
            <span className="text-white font-bold tracking-tight hidden text-[0.875rem] leading-5 uppercase min-[640px]:block">
              {OFFICIAL_PRODUCT_NAME}
            </span>
          </a>
        </div>

        <div className="items-center hidden gap-4 min-[1024px]:flex min-[1280px]:gap-5">
          {topNavLinks.map((item) => (
            <TopNavLink key={item.navLabel} {...item} />
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0 min-[768px]:gap-3">
          {isAdminUser ? (
            <a
              href="#super-admin"
              className="hidden sm:inline-flex items-center rounded-full border border-[#8DC63F]/40 bg-[#8DC63F]/10 px-3 py-1 text-[11px] font-semibold text-[#8DC63F] hover:bg-[#8DC63F]/20"
            >
              Admin
            </a>
          ) : null}

          {user ? (
            <a
              href="#app"
              className="text-xs font-semibold text-[#00BFFF] hover:text-white transition-colors px-2 whitespace-nowrap"
            >
              Open App
            </a>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("signin")}
              className="text-[#C0C0C0] hover:text-white text-[12px] min-[640px]:text-[13px] font-semibold tracking-tight transition-colors px-1.5 whitespace-nowrap"
            >
              Sign in
            </button>
          )}

          <a
            className="group relative flex items-center gap-2 px-4 py-2 md:px-5 md:py-2.5 rounded-full bg-gradient-to-r from-[#8DC63F] to-[#00A651] text-black font-bold text-[12px] md:text-[13px] tracking-tight transition-all duration-300 hover:brightness-110 hover:shadow-[0_8px_30px_-8px_rgba(141,198,63,0.55)] active:scale-95 whitespace-nowrap"
            href="#app"
            onClick={(event) => {
              if (!user) {
                event.preventDefault();
                openAuthModal("signup");
              }
            }}
          >
            <span>{user ? "Workspace" : "Start Free"}</span>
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
              className="w-3.5 h-3.5 duration-300 group-hover:translate-x-0.5 size-[0.875rem]"
            >
              <use href={drawing("svg/graphic.svg#i")} />
            </svg>
          </a>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((previous) => !previous)}
            className="text-white rounded-full transition-colors p-2 min-[1024px]:hidden hover:bg-white/5"
            aria-label="Open menu"
            aria-expanded={isMobileMenuOpen}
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
              className="size-[1.25rem]"
            >
              <use href={drawing("svg/open-menu.svg#i")} />
            </svg>
          </button>
        </div>

        <div
          className={`${
            isMobileMenuOpen ? "flex" : "hidden"
          } min-[1024px]:hidden absolute left-4 right-4 top-[calc(100%+0.75rem)] flex-col rounded-2xl border border-[#8DC63F]/25 bg-black/95 p-4 backdrop-blur-xl`}
        >
          {topNavLinks.map((item) => (
            <a
              key={item.navLabel}
              className="px-2 py-2 text-sm text-[#C0C0C0] hover:text-[#8DC63F]"
              href={item.navHref}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              {item.navLabel}
            </a>
          ))}
          {isAdminUser ? (
            <a
              className="px-2 py-2 text-sm font-semibold text-[#8DC63F]"
              href="#super-admin"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Owner Admin Panel
            </a>
          ) : null}
          <a
            className="mt-2 rounded-full bg-gradient-to-r from-[#8DC63F] to-[#00A651] px-4 py-2 text-center text-sm font-semibold text-black"
            href="#app"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            Open Desktop Web Workspace
          </a>
        </div>
      </nav>
    </div>
  );
}
