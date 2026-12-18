import { useEffect, useState } from "react";
import {
  APP_NOTIFY_EVENT,
  type AppNotificationDetail,
} from "../lib/notify";

const toneClasses: Record<AppNotificationDetail["tone"], string> = {
  info: "border-cyan-400/30 bg-[#0a0f14]/95 text-cyan-100",
  success: "border-emerald-400/30 bg-[#081310]/95 text-emerald-100",
  error: "border-red-400/30 bg-[#160a0c]/95 text-red-100",
};

export function AppNotificationBanner() {
  const [items, setItems] = useState<AppNotificationDetail[]>([]);

  useEffect(() => {
    const onNotify = (event: Event) => {
      const custom = event as CustomEvent<AppNotificationDetail>;
      const detail = custom.detail;
      if (!detail) {
        return;
      }

      setItems((prev) => [...prev.slice(-2), detail]);

      window.setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.id !== detail.id));
      }, 4500);
    };

    window.addEventListener(APP_NOTIFY_EVENT, onNotify);
    return () => {
      window.removeEventListener(APP_NOTIFY_EVENT, onNotify);
    };
  }, []);

  if (items.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[200] flex max-w-sm flex-col gap-2 pointer-events-none"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={`pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-xs leading-relaxed shadow-2xl backdrop-blur-xl ${toneClasses[item.tone]}`}
        >
          <span>{item.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() =>
              setItems((prev) => prev.filter((entry) => entry.id !== item.id))
            }
            className="shrink-0 text-white/60 hover:text-white"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
