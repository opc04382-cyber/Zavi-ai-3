import { useEffect, useState } from "react";
import { OFFICIAL_LOGO_SRC, OFFICIAL_PRODUCT_NAME } from "../config/brand";

type SplashScreenProps = {
  isDesktop?: boolean;
  onFinished: () => void;
};

export function SplashScreen({ isDesktop = false, onFinished }: SplashScreenProps) {
  const [progress, setProgress] = useState(18);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setProgress(62), 180);
    const t2 = window.setTimeout(() => setProgress(100), 480);
    const t3 = window.setTimeout(() => setIsFading(true), 760);
    const t4 = window.setTimeout(() => onFinished(), 1020);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onFinished]);

  return (
    <div
      role="status"
      aria-label="Loading Faizan Service"
      className={`fixed inset-0 z-[300] flex flex-col items-center justify-center bg-black text-white transition-opacity duration-300 ${
        isFading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute size-80 rounded-full blur-[110px]"
        style={{
          background:
            "radial-gradient(circle, rgba(141,198,63,0.22) 0%, rgba(0,191,255,0.16) 45%, rgba(0,0,0,0) 75%)",
        }}
      />

      <div className="relative flex flex-col items-center gap-6 px-6 text-center">
        <div className="relative flex size-24 items-center justify-center rounded-3xl border border-[#8DC63F]/40 bg-black p-2 shadow-[0_0_50px_rgba(141,198,63,0.25)]">
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="Faizan Service official logo"
            className="size-full rounded-2xl object-contain"
          />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {OFFICIAL_PRODUCT_NAME}
          </h1>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#00BFFF]">
            {isDesktop ? "Windows Desktop Companion" : "AI Companion & Cloud"}
          </p>
        </div>

        <div className="w-52 overflow-hidden rounded-full bg-white/10 h-1.5">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, #8DC63F, #00A651, #00BFFF)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
