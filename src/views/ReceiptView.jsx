import { Check } from "lucide-react";
import { Row } from "../components/ui.jsx";
import { formatDuration, maskIBAN } from "../lib/format.js";
import { C, display, mono } from "../lib/theme.js";

export function ReceiptView({ setView, lastTrip, goMap }) {
  return (
    <>
    <section className="max-w-lg mx-auto px-5 sm:px-8 py-20 text-center w-full">
      <div className="mx-auto mb-6 flex items-center justify-center rounded-full" style={{ width: 56, height: 56, background: C.moss }}>
        <Check size={26} color="#fff" />
      </div>
      <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-2">Bedankt voor je rit!</h2>
      <p className="mb-6" style={{ color: C.inkSoft }}>Automatische incasso gestart — {maskIBAN(lastTrip.iban)}</p>
      <div className="inline-block rounded-full px-5 py-2 mb-8" style={{ ...mono, background: C.card, border: `1px dashed ${C.line}`, letterSpacing: "0.06em" }}>
        {lastTrip.code}
      </div>
      {lastTrip.photo && (
        <img src={lastTrip.photo} alt="Foto van de geparkeerde wagen" className="mx-auto mb-6 rounded-xl object-cover" style={{ maxHeight: 160 }} />
      )}
      <div className="rounded-xl p-5 text-sm text-left space-y-2.5 mb-8" style={{ background: C.card, border: `1px solid ${C.line}` }}>
        <Row label="Wagen" value={lastTrip.typeName} />
        <Row label="Rijtijd" value={formatDuration(lastTrip.duration)} />
        <Row
          label="Ophaallocatie"
          value={
            <span style={{ color: lastTrip.returnedAtPickup ? C.moss : C.rust }}>
              {lastTrip.returnedAtPickup ? `Correct teruggezet (${lastTrip.returnDistance} m)` : `Niet bij locatie (${lastTrip.returnDistance} m)`}
            </span>
          }
        />
        <div className="flex justify-between pt-2 font-semibold" style={{ borderTop: `1px dashed ${C.line}` }}>
          <span>Wordt afgeschreven</span><span style={mono}>€{lastTrip.cost.toFixed(2)}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 justify-center">
        <button onClick={goMap} className="rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
          Terug naar de kaart
        </button>
        <button onClick={() => setView("trips")} className="rounded-full px-5 py-2.5 text-sm font-semibold" style={{ border: `1px solid ${C.line}` }}>
          Mijn ritten
        </button>
      </div>
    </section>
    </>
  );
}
