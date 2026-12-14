import { Loader2, Check, CreditCard } from "lucide-react";
import { Eyebrow, Row } from "../components/ui.jsx";
import { calcCost, formatDuration, maskIBAN } from "../lib/format.js";
import { C, display, mono } from "../lib/theme.js";

export function PaymentView({ elapsed, account, activeType, returnCheck }) {
  return (
    <>
    <section className="max-w-lg mx-auto px-5 sm:px-8 py-10 w-full">
      <Eyebrow>Rit afronden</Eyebrow>
      <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-6">Rit wordt afgerond</h2>

      <div className="rounded-xl p-5 text-sm space-y-2.5 mb-6" style={{ background: C.card, border: `1px solid ${C.line}` }}>
        <Row label="Wagen" value={activeType.name} />
        <Row label="Rijtijd" value={formatDuration(elapsed)} />
        <Row label="Ontgrendelkosten" value={`€${activeType.unlock.toFixed(2)}`} />
        <Row label="Rijkosten" value={`€${(calcCost(activeType, elapsed) - activeType.unlock).toFixed(2)}`} />
        <div className="flex justify-between pt-2 font-semibold" style={{ borderTop: `1px dashed ${C.line}` }}>
          <span>Totaal</span><span style={mono}>€{calcCost(activeType, elapsed).toFixed(2)}</span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: C.paperDeep }}>
          <div className="flex items-center justify-center rounded-full flex-shrink-0" style={{ width: 36, height: 36, background: C.card }}>
            {returnCheck ? (
              <Check size={17} style={{ color: returnCheck.withinZone ? C.moss : C.rust }} />
            ) : (
              <Loader2 size={17} className="animate-spin" style={{ color: C.moss }} />
            )}
          </div>
          <div className="text-sm">
            <div className="font-medium">Locatie controleren</div>
            {returnCheck ? (
              <div style={{ color: returnCheck.withinZone ? C.moss : C.rust }}>
                {returnCheck.withinZone
                  ? `Wagen staat terug bij de ophaallocatie (${returnCheck.distance} m afwijking)`
                  : `Wagen staat niet bij de ophaallocatie (${returnCheck.distance} m afwijking)`}
              </div>
            ) : (
              <div style={{ color: C.inkSoft }}>Bezig met controleren…</div>
            )}
          </div>
        </div>

        <div className="rounded-xl p-4 flex items-center gap-3 transition-opacity" style={{ background: C.paperDeep, opacity: returnCheck ? 1 : 0.4 }}>
          <div className="flex items-center justify-center rounded-full flex-shrink-0" style={{ width: 36, height: 36, background: C.card }}>
            {returnCheck ? (
              <Loader2 size={17} className="animate-spin" style={{ color: C.moss }} />
            ) : (
              <CreditCard size={17} style={{ color: C.inkSoft }} />
            )}
          </div>
          <div className="text-sm">
            <div className="font-medium">Automatische incasso</div>
            <div style={{ color: C.inkSoft }}>
              {returnCheck ? `Wordt afgeschreven van ${maskIBAN(account.iban)}` : "Wacht op locatiecontrole…"}
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs mt-6 text-center" style={{ color: C.inkSoft }}>
        Dit gebeurt automatisch, er is geen bevestiging nodig.
      </p>
    </section>
    </>
  );
}
