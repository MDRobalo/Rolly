import { ChevronRight } from "lucide-react";
import { C, mono } from "../../lib/theme.js";

export function NearbyChip({ nearbyOpen, setNearbyOpen, filteredPins }) {
  return (
    <>
      <button
        onClick={() => setNearbyOpen((o) => !o)}
        aria-expanded={nearbyOpen}
        className="absolute left-4 sm:left-8 bottom-6 flex items-center gap-2 rounded-full px-3.5 py-2 text-xs"
        style={{ background: C.card, border: `1px solid ${C.line}`, ...mono, color: C.inkSoft, zIndex: 10 }}
      >
        <span style={{ width: 8, height: 8, borderRadius: 999, background: C.ink, border: `2px solid ${C.amber}` }} />
        {filteredPins.filter((p) => !p.busy).length} beschikbaar in de buurt
        <ChevronRight size={13} style={{ transform: nearbyOpen ? "rotate(90deg)" : "rotate(-90deg)" }} />
      </button>
    </>
  );
}
