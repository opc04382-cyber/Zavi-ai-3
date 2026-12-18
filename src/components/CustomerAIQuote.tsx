import { useQuery } from "@animaapp/playground-react-sdk";

function getInitials(name: string) {
  const words = name.trim().split(" ").filter(Boolean).slice(0, 2);

  if (words.length === 0) {
    return "NA";
  }

  return words.map((word) => word[0]?.toUpperCase() || "").join("");
}

export function CustomerAIQuote() {
  const {
    data: testimonials,
    isPending,
    error,
  } = useQuery("Testimonial", {
    where: { isVerified: true },
    orderBy: { createdAt: "desc" },
    limit: 1,
  });

  const testimonial = testimonials?.[0];
  const userName = testimonial?.userName || "Verified User";
  const location = testimonial?.location || "Pakistan";
  const content =
    testimonial?.content ||
    "Faizan Service feels more like a true assistant than a command-based tool. Its ability to understand intent and execute complex tasks naturally is impressive.";
  const initials = getInitials(userName);

  return (
    <div>
      <div className="flex items-center justify-between mb-4 [display:flex] [align-items:center] [justify-content:space-between]">
        <div className="flex items-center [display:flex] [align-items:center] gap-3">
          <div className="rounded-full bg-purple-500 flex items-center font-bold text-white shadow-lg [display:flex] [align-items:center] justify-center bg-[rgb(168_85_247/var(--tw-bg-opacity,1))] text-[10px] [font-weight:700] text-[rgb(255_255_255/var(--tw-text-opacity,1))] rounded-[9999px] size-[2rem] focus-visible:rounded-md">
            {initials}
          </div>
          <div>
            <h4 className="font-bold text-white text-[0.75rem] [font-weight:700] leading-4 text-[rgb(255_255_255/var(--tw-text-opacity,1))]">
              {userName}
            </h4>
            <p className="text-[10px] text-[rgba(255,255,255,0.4)]">
              {location}
            </p>
          </div>
        </div>
        <div className="flex flex-col [display:flex] [flex-direction:column] items-end gap-1">
          <span className="font-mono [font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,'Liberation_Mono','Courier_New',monospace] text-[8px] text-[rgba(255,255,255,0.2)]">
            LIVE
          </span>
          <div className="flex [display:flex] gap-0.5">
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
              className="text-emerald-500 text-[rgb(16_185_129/var(--tw-text-opacity,1))] size-[0.625rem]"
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
              className="text-emerald-500 -ml-1.5 text-[rgb(16_185_129/var(--tw-text-opacity,1))] size-[0.625rem]"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
        </div>
      </div>

      {isPending ? (
        <p className="mb-6 text-[14px] font-light italic leading-relaxed text-[rgba(255,255,255,0.8)]">
          "Loading latest testimonial..."
        </p>
      ) : error ? (
        <p className="mb-6 text-[14px] font-light italic leading-relaxed text-red-300">
          "Failed to load testimonial: {error.message}"
        </p>
      ) : (
        <p className="mb-6 text-[14px] font-light italic leading-relaxed text-[rgba(255,255,255,0.8)]">
          "{content}"
        </p>
      )}
    </div>
  );
}
