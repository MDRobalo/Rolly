import { useEffect, useState } from "react";
import { Baby, PersonStanding, SlidersHorizontal, Backpack, Check } from "lucide-react";
import { C } from "../../lib/theme.js";

const OPTIONS = [
  { key: "all", label: "Alle leeftijden", icon: null },
  { key: "baby", label: "0–4 jaar", icon: Baby },
  { key: "mid", label: "4–6 jaar", icon: PersonStanding },
  { key: "child", label: "6–10 jaar", icon: Backpack },
];

// Filterknop die links naast het zoekveld staat; de keuzes klappen eronder open.
export function AgeFilter({ ageFilter, setAgeFilter, onOpen }) {
  const [open, setOpen] = useState(false);
  const active = ageFilter !== "all";
  const current = OPTIONS.find((o) => o.key === ageFilter) || OPTIONS[0];

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function toggle() {
    if (!open && onOpen) onOpen();
    setOpen((o) => !o);
  }

  return (
    <div className="relative shrink-0 pointer-events-auto">
      <button
        onClick={toggle}
        aria-label={active ? `Filter op leeftijd: ${current.label}` : "Filter op leeftijd"}
        aria-expanded={open}
        aria-haspopup="true"
        data-testid="age-filter-button"
        className="relative flex items-center justify-center rounded-full shadow-sm"
        style={{
          width: 46,
          height: 46,
          background: active ? C.ink : C.card,
          border: `1px solid ${active ? C.ink : C.line}`,
        }}
      >
        <SlidersHorizontal size={18} style={{ color: active ? C.paper : C.moss }} />
        {active && (
          <span
            data-testid="age-filter-active"
            className="absolute rounded-full"
            style={{ top: 2, right: 2, width: 10, height: 10, background: C.amber, border: `2px solid ${C.card}` }}
          />
        )}
      </button>

      {open && (
        <>
          {/* onzichtbare laag: klik ernaast sluit het keuzelijstje */}
          <div className="fixed inset-0" style={{ zIndex: 9 }} onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            role="group"
            aria-label="Leeftijd van het kind"
            className="absolute left-0 mt-2 rounded-2xl p-1.5 shadow-sm"
            style={{ top: "100%", background: C.card, border: `1px solid ${C.line}`, zIndex: 11, minWidth: 190 }}
          >
            {OPTIONS.map((opt) => {
              const OptIcon = opt.icon;
              const selected = ageFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  onClick={() => { setAgeFilter(opt.key); setOpen(false); }}
                  aria-pressed={selected}
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap flex items-center gap-2 text-left"
                  style={{ background: selected ? C.ink : "transparent", color: selected ? C.paper : C.ink }}
                >
                  {OptIcon ? <OptIcon size={14} /> : <span style={{ width: 14 }} />}
                  <span className="flex-1">{opt.label}</span>
                  {selected && <Check size={14} />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
