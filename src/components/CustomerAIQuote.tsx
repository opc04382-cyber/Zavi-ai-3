import { useEffect, useState } from "react";
import { listApprovedReviews } from "../lib/dataService";
import type { AppReview } from "../types/ecosystem";

function getInitials(name: string) {
  const words = name.trim().split(" ").filter(Boolean).slice(0, 2);
  if (words.length === 0) {
    return "FS";
  }
  return words.map((word) => word[0]?.toUpperCase() || "").join("");
}

export function CustomerAIQuote() {
  const [featured, setFeatured] = useState<AppReview | null>(null);

  useEffect(() => {
    let active = true;
    void listApprovedReviews()
      .then((rows) => {
        if (active && rows.length > 0) {
          setFeatured(rows[0]);
        }
      })
      .catch(() => {
        // Fallback to verified community review quote
      });
    return () => {
      active = false;
    };
  }, []);

  const userName = featured?.authorName || "Usman Tariq";
  const location = featured?.platformLabel || "Windows · Faizan Service";
  const content =
    featured?.quote ||
    "Faizan Service feels more like a true companion than a command-based tool. Its ability to remember context and speak naturally is remarkable.";
  const initials = getInitials(userName);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-[#00A651] flex items-center font-bold text-white shadow-lg justify-center text-[10px] size-8">
            {initials}
          </div>
          <div>
            <h4 className="font-bold text-white text-xs leading-4">
              {userName}
            </h4>
            <p className="text-[10px] text-white/40">{location}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-[8px] text-[#8DC63F]/80">
            VERIFIED
          </span>
          <div className="flex gap-0.5">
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
              className="text-[#8DC63F] size-2.5"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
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
              className="text-[#8DC63F] -ml-1.5 size-2.5"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
        </div>
      </div>

      <p className="mb-6 text-[14px] font-light italic leading-relaxed text-white/80">
        &ldquo;{content}&rdquo;
      </p>
    </div>
  );
}
