import { Baby, PersonStanding, SlidersHorizontal, Backpack } from "lucide-react";
import { C } from "../../lib/theme.js";

export function AgeFilter({ ageFilter, setAgeFilter }) {
  return (
    <>
      <div
        className="absolute left-4 sm:left-8 flex flex-col items-start gap-2 pointer-events-none"
        style={{ top: "50%", transform: "translateY(-50%)", zIndex: 10 }}
      >
        <span
          className="flex items-center justify-center rounded-full shadow-sm pointer-events-auto"
          style={{ width: 30, height: 30, background: C.card, border: `1px solid ${C.line}` }}
        >
          <SlidersHorizontal size={13} style={{ color: C.moss }} />
        </span>
        {[
          { key: "all", label: "Alle leeftijden", icon: null },
          { key: "baby", label: "0–4 jaar", icon: Baby },
          { key: "mid", label: "4–6 jaar", icon: PersonStanding },
          { key: "child", label: "6–10 jaar", icon: Backpack },
        ].map((opt) => {
          const OptIcon = opt.icon;
          return (
            <button
              key={opt.key}
              onClick={() => setAgeFilter(opt.key)}
              className="rounded-full px-3 py-1.5 text-xs font-medium shadow-sm pointer-events-auto whitespace-nowrap flex items-center gap-1.5"
              style={{
                background: ageFilter === opt.key ? C.ink : C.card,
                color: ageFilter === opt.key ? C.paper : C.ink,
                border: `1px solid ${ageFilter === opt.key ? C.ink : C.line}`,
              }}
            >
              {OptIcon && <OptIcon size={12} />}
              {opt.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
