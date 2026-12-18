import { useEffect, useState } from "react";
import { Spacer } from "./sections/Spacer";
import { Navbar } from "./sections/Navbar";
import { HeroIntroduction } from "./sections/HeroIntroduction";
import { StonicCharacter } from "./sections/StonicCharacter";
import { TheyDidnTBuySection } from "./sections/TheyDidnTBuySection";
import { LifetimePlan } from "./sections/LifetimePlan";
import { FounderStory } from "./sections/FounderStory";
import { Faq } from "./sections/Faq";
import { ContactAndLegalSection } from "./components/ContactAndLegalSection";
import { Footer } from "./sections/Footer";
import { SuperAdminPanel } from "./components/admin/SuperAdminPanel";
import { DownloadPage } from "./components/DownloadPage";
import { AppNotificationBanner } from "./components/AppNotificationBanner";
import { AuthModal } from "./components/AuthModal";
import { SplashScreen } from "./components/SplashScreen";
import { FaizanWorkspace } from "./components/FaizanWorkspace";

type AppRoute = "home" | "download" | "super-admin" | "app";

function isElectronEnvironment(): boolean {
  return Boolean(window.faizanDesktop?.isDesktop || window.zaviDesktop?.isDesktop);
}

function resolveRouteFromHash(hash: string): AppRoute {
  if (hash === "#super-admin") {
    return "super-admin";
  }
  if (hash === "#download") {
    return "download";
  }
  if (hash === "#app") {
    return "app";
  }
  if (!hash && isElectronEnvironment()) {
    return "app";
  }
  return "home";
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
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
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return (
    <>
      {showSplash ? (
        <SplashScreen
          isDesktop={isElectronEnvironment()}
          onFinished={() => setShowSplash(false)}
        />
      ) : null}

      {route === "super-admin" ? (
        <SuperAdminPanel
          onExit={() => {
            window.location.hash = isElectronEnvironment() ? "#app" : "#home";
          }}
          onOpenWorkspace={() => {
            window.location.hash = "#app";
          }}
        />
      ) : route === "app" ? (
        <FaizanWorkspace
          onOpenWebsite={() => {
            window.location.hash = "#home";
          }}
          onOpenAdmin={() => {
            window.location.hash = "#super-admin";
          }}
        />
      ) : (
        <div>
          <div className="noise-bg" />
          <div className="text-white selection:bg-[#8DC63F] selection:text-black min-h-screen bg-transparent">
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
                <ContactAndLegalSection />
              </main>
            )}
            <Footer />
          </div>
        </div>
      )}

      <AppNotificationBanner />
      <AuthModal />
    </>
  );
}
