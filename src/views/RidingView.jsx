import { Clock, Lock, LifeBuoy } from "lucide-react";
import { GoogleMapCanvas } from "../components/GoogleMapCanvas.jsx";
import { formatDuration } from "../lib/format.js";
import { C, display, mono } from "../lib/theme.js";

export function RidingView({ elapsed, activeType, liveCost, endRide, openHelp }) {
  return (
    <>
    <div className="relative flex-1" style={{ height: "calc(100vh - 64px)" }}>
      <GoogleMapCanvas pins={null} dimmed />
      <div className="absolute left-0 right-0 bottom-0 rounded-t-2xl p-6 max-w-lg mx-auto" style={{ background: C.card, border: `1px solid ${C.line}`, borderBottom: "none" }}>
        <div className="flex items-center gap-2 mb-4">
          <span className="flex items-center justify-center rounded-full" style={{ width: 8, height: 8, background: C.moss }}>
            <span className="block rounded-full" style={{ width: 8, height: 8, background: C.moss, animation: "rollyPulse 1.6s ease-out infinite" }} />
          </span>
          <span style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide">Onderweg — {activeType.name}</span>
        </div>

        <div className="flex items-end justify-between mb-6">
          <div>
            <div className="flex items-center gap-1.5 text-sm mb-1" style={{ color: C.inkSoft }}>
              <Clock size={14} /> Rijtijd
            </div>
            <div style={{ ...display, fontWeight: 600 }} className="text-4xl tabular-nums">{formatDuration(elapsed)}</div>
          </div>
          <div className="text-right">
            <div className="text-sm mb-1" style={{ color: C.inkSoft }}>Huidige kosten</div>
            <div style={{ ...mono, fontWeight: 600 }} className="text-2xl">€{liveCost.toFixed(2)}</div>
          </div>
        </div>

        <button
          onClick={endRide}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold"
          style={{ background: C.rust, color: "#fff" }}
        >
          <Lock size={16} /> Rit beëindigen
        </button>
        <button onClick={openHelp} className="mt-3 w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium underline" style={{ color: C.inkSoft }}>
          <LifeBuoy size={13} /> Hulp nodig of schade melden?
        </button>
      </div>
    </div>
    </>
  );
}
