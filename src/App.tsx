import { useEffect, useState } from "react";
import { Spacer } from "./sections/Spacer";
import { Navbar } from "./sections/Navbar";
import { HeroIntroduction } from "./sections/HeroIntroduction";
import { StonicCharacter } from "./sections/StonicCharacter";
import { TheyDidnTBuySection } from "./sections/TheyDidnTBuySection";
import { LifetimePlan } from "./sections/LifetimePlan";
import { FounderStory } from "./sections/FounderStory";
import { Faq } from "./sections/Faq";
import { Footer } from "./sections/Footer";
import { SuperAdminPanel } from "./components/admin/SuperAdminPanel";
import { DownloadPage } from "./components/DownloadPage";
import { AppNotificationBanner } from "./components/AppNotificationBanner";
import { LocalAuthModal } from "./components/LocalAuthModal";

type AppRoute = "home" | "download" | "super-admin";

function resolveRouteFromHash(hash: string): AppRoute {
  if (hash === "#super-admin") {
    return "super-admin";
  }
  if (hash === "#download") {
    return "download";
  }
  return "home";
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    resolveRouteFromHash(window.location.hash),
  );

  useEffect(() => {
    const onHashChange = () => {
      const nextHash = window.location.hash;
      const nextRoute = resolveRouteFromHash(nextHash);
      setRoute(nextRoute);

      if (nextRoute === "home" && nextHash.startsWith("#") && nextHash.length > 1) {
        const targetId = nextHash.slice(1);
        window.requestAnimationFrame(() => {
          const element = document.getElementById(targetId);
          if (element) {
            element.scrollIntoView({ behavior: "smooth" });
          } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      }
    };

    window.addEventListener("hashchange", onHashChange);

    return () => {
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  if (route === "super-admin") {
    return (
      <>
        <SuperAdminPanel
          onExit={() => {
            window.location.hash = "#home";
          }}
        />
        <AppNotificationBanner />
        <LocalAuthModal />
      </>
    );
  }

  return (
    <>
      <div>
        <div className="noise-bg" />
        <div className="text-white selection:bg-accent-500 selection:text-black min-h-screen bg-transparent text-[rgb(255_255_255/var(--tw-text-opacity,1))] selection:bg-[rgb(56_189_248/var(--tw-bg-opacity,1))] selection:text-[rgb(0_0_0/var(--tw-text-opacity,1))]">
          <Spacer />
          <Navbar />
          {route === "download" ? (
            <DownloadPage
              onBackHome={() => {
                window.location.hash = "#home";
              }}
            />
          ) : (
            <main>
              <HeroIntroduction />
              <StonicCharacter />
              <TheyDidnTBuySection />
              <LifetimePlan />
              <FounderStory />
              <Faq />
            </main>
          )}
          <Footer />
        </div>
      </div>
      <AppNotificationBanner />
      <LocalAuthModal />
    </>
  );
}
