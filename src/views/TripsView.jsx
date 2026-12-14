import { Clock, History, ArrowLeft, LogIn } from "lucide-react";
import { Eyebrow } from "../components/ui.jsx";
import { formatDate, formatDuration, maskIBAN } from "../lib/format.js";
import { C, display, mono } from "../lib/theme.js";

export function TripsView({ synced = false, reports = [], trips, showAllTrips, setShowAllTrips, account, isLoggedIn, openLogin, openSignup, goMap }) {
  return (
    <>
    <section className="max-w-3xl mx-auto px-5 sm:px-8 py-14 w-full">
      <button onClick={goMap} className="flex items-center gap-1.5 text-sm mb-8" style={{ color: C.inkSoft }}>
        <ArrowLeft size={15} /> Terug naar de kaart
      </button>
      <Eyebrow>Overzicht</Eyebrow>
      <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-2">Mijn ritten</h2>
      <p className="text-xs mb-8" style={{ color: C.inkSoft }} data-testid="sync-status">
        {synced ? "Je ritten en meldingen worden veilig op de server bewaard." : "Demo-modus: je ritten en meldingen staan alleen op dit apparaat."}
      </p>

      {!isLoggedIn ? (
        <div className="rounded-2xl p-10 text-center" style={{ background: C.card, border: `1px dashed ${C.line}` }}>
          <LogIn size={26} style={{ color: C.moss }} className="mx-auto mb-3" />
          <p className="mb-5" style={{ color: C.inkSoft }}>
            {account
              ? "Log in om je ritten te bekijken."
              : "Je hebt nog geen account. Maak er een aan om je ritten straks te kunnen zien."}
          </p>
          <button onClick={account ? openLogin : openSignup} className="rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
            {account ? "Inloggen" : "Account aanmaken"}
          </button>
        </div>
      ) : trips.length === 0 ? (
        <div className="rounded-2xl p-10 text-center" style={{ background: C.card, border: `1px dashed ${C.line}` }}>
          <History size={26} style={{ color: C.moss }} className="mx-auto mb-3" />
          <p className="mb-5" style={{ color: C.inkSoft }}>Nog geen ritten. Ontgrendel een kinderwagen op de kaart om te beginnen.</p>
          <button onClick={goMap} className="rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
            Naar de kaart
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {(showAllTrips ? trips : trips.slice(0, 3)).map((t) => (
            <div key={t.code} className="rounded-xl p-5" style={{ background: C.card, border: `1px solid ${C.line}` }}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div style={{ ...display, fontWeight: 600 }} className="text-lg">{t.typeName}</div>
                  <div style={{ ...mono, fontSize: 12, color: C.inkSoft }}>{t.code} · {formatDate(t.endedAt)}</div>
                </div>
                <span className="text-xs rounded-full px-2.5 py-1 font-semibold" style={{ background: `${C.moss}1A`, color: C.moss, ...mono }}>
                  Incasso
                </span>
              </div>
              <div className="grid sm:grid-cols-4 gap-2 text-sm" style={{ color: C.inkSoft }}>
                <span className="flex items-center gap-1.5"><Clock size={13} /> {formatDuration(t.duration)}</span>
                <span style={{ color: t.returnedAtPickup ? C.moss : C.rust }}>
                  {t.returnedAtPickup ? "Bij ophaallocatie" : `Afwijking ${t.returnDistance} m`}
                </span>
                <span>{maskIBAN(t.iban)}</span>
                <span style={mono}>€{t.cost.toFixed(2)}</span>
              </div>
            </div>
          ))}
          {trips.length > 3 && (
            <button
              onClick={() => setShowAllTrips((v) => !v)}
              className="w-full rounded-xl py-3 text-sm font-semibold"
              style={{ border: `1px dashed ${C.line}`, color: C.inkSoft }}
            >
              {showAllTrips ? "Toon minder" : `Alle ritten weergeven (${trips.length})`}
            </button>
          )}
        </div>
      )}

      {reports.length > 0 && (
        <div className="mt-10" data-testid="reports-list">
          <Eyebrow>Mijn meldingen</Eyebrow>
          <div className="mt-3 space-y-2">
            {reports.map((r) => (
              <div key={r.id} className="rounded-xl p-4 text-sm flex items-center justify-between gap-3" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                <div className="min-w-0">
                  <div className="font-medium">{r.category}{r.context ? ` · ${r.context}` : ""}</div>
                  <div className="text-xs" style={{ color: C.inkSoft }}>{formatDate(r.at)}</div>
                </div>
                <span style={{ ...mono, fontSize: 12 }}>{r.id}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
    </>
  );
}
