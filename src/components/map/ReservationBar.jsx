import { Clock } from "lucide-react";
import { formatDuration } from "../../lib/format.js";
import { C, mono } from "../../lib/theme.js";

export function ReservationBar({ reservation, reserveLeft, typeName, openSheet, cancelReservation }) {
  if (!reservation) return null;
  return (
    <div
      className="absolute left-4 right-4 sm:left-8 sm:right-auto sm:w-96 rounded-2xl px-4 py-3 shadow-sm"
      style={{ top: 78, background: C.ink, color: C.paper, zIndex: 11 }}
      role="status"
      data-testid="reservation-bar"
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <Clock size={15} /> {typeName} is voor je gereserveerd
        <span className="ml-auto" style={mono}>{formatDuration(reserveLeft)}</span>
      </div>
      <div className="flex gap-2 mt-2.5">
        <button onClick={openSheet} className="flex-1 rounded-full py-1.5 text-sm font-semibold" style={{ background: C.paper, color: C.ink }}>
          Ontgrendel
        </button>
        <button onClick={cancelReservation} className="rounded-full px-4 py-1.5 text-sm font-semibold" style={{ border: `1px solid ${C.paper}`, color: C.paper }}>
          Annuleren
        </button>
      </div>
    </div>
  );
}
