import { useEffect } from "react";
import { X, MapPin, Navigation, Unlock, Loader2, ShieldCheck, LogIn, Clock, LifeBuoy } from "lucide-react";
import { TYPES } from "../../lib/constants.js";
import { estimateCosts, RESERVE_SECONDS } from "../../lib/pricing.js";
import { formatDistanceM, formatDuration } from "../../lib/format.js";
import { distanceMeters, mapsDirectionsUrl } from "../../lib/geo.js";
import { C, display, mono } from "../../lib/theme.js";

export function PinSheet({ selectedPin, userPos, locStatus, locIsTest, pinAddresses, sheetStage, unlockCode, codeSeconds, account, isLoggedIn, closeSheet, requestLocation, applyTestLocation, generateCode, confirmUnlocked, openLogin, openSignup, reservation, reserveLeft, reservePin, cancelReservation, openHelp }) {
  useEffect(() => {
    if (!selectedPin) return undefined;
    // Een open dialoog (hulp, foto) gaat voor: Escape sluit eerst die.
    const onKey = (e) => { if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) closeSheet(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedPin, closeSheet]);

  return (
    <>
      {selectedPin && (
        <>
          <div className="absolute inset-0" style={{ background: `${C.ink}22`, zIndex: 20 }} onClick={closeSheet} />
          <div
            className="absolute left-0 right-0 bottom-0 rounded-t-2xl max-w-lg mx-auto"
            style={{ background: C.card, border: `1px solid ${C.line}`, borderBottom: "none", zIndex: 21, maxHeight: "88%", display: "flex", flexDirection: "column" }}
          >
            {/* sluitknop blijft altijd zichtbaar rechtsboven, ook als de inhoud scrolt */}
            <button
              onClick={closeSheet}
              aria-label="Sluiten en andere wagen kiezen"
              data-testid="sheet-close"
              className="absolute flex items-center justify-center rounded-full"
              style={{ right: 12, top: 12, width: 36, height: 36, background: C.paperDeep, zIndex: 2 }}
            >
              <X size={18} style={{ color: C.ink }} />
            </button>
            <div className="p-6 pt-4 overflow-y-auto" style={{ minHeight: 0 }}>
            <div className="flex items-center justify-between mb-4">
              <div className="mx-auto rounded-full" style={{ width: 36, height: 4, background: C.line }} />
            </div>

            {sheetStage !== "code" && (
              <>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-1">
                  {TYPES[selectedPin.type].tag}
                </div>
                <div className="flex items-center justify-between mb-1">
                  <h3 style={{ ...display, fontWeight: 600 }} className="text-2xl">{TYPES[selectedPin.type].name}</h3>
                  <span className="flex items-center gap-1 text-sm" style={{ color: C.inkSoft }}>
                    <MapPin size={14} />
                    {userPos
                      ? formatDistanceM(distanceMeters(userPos, selectedPin.position))
                      : locStatus === "loading" ? "…" : "–"}
                  </span>
                </div>
                <div className="text-sm mb-3" style={{ color: C.inkSoft }}>{TYPES[selectedPin.type].age}</div>

                <div className="rounded-xl p-4 mb-5 text-sm" style={{ background: C.paperDeep }}>
                  <div className="flex items-start gap-2">
                    <MapPin size={15} className="mt-0.5 shrink-0" style={{ color: C.moss }} />
                    <div className="min-w-0">
                      <div className="font-medium">
                        {pinAddresses[selectedPin.id] === undefined
                          ? "Adres opzoeken…"
                          : pinAddresses[selectedPin.id] || "Adres niet beschikbaar"}
                      </div>
                      <div style={{ ...mono, fontSize: 11, color: C.inkSoft }}>
                        {selectedPin.position.lat.toFixed(5)}, {selectedPin.position.lng.toFixed(5)}
                      </div>
                      {!userPos && locStatus !== "loading" && (
                        <div className="text-xs mt-1.5" style={{ color: C.inkSoft }}>
                          Afstand onbekend.{" "}
                          <button onClick={() => requestLocation(true)} className="underline font-medium">Mijn locatie</button>
                          {" · "}
                          <button onClick={() => applyTestLocation(null, false)} className="underline font-medium">Testlocatie</button>
                        </div>
                      )}
                      {userPos && locIsTest && (
                        <div className="text-xs mt-1.5" style={{ color: C.inkSoft }}>Afstand vanaf je testlocatie.</div>
                      )}
                    </div>
                  </div>
                  <a
                    href={mapsDirectionsUrl(selectedPin, userPos)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold"
                    style={{ background: C.card, color: C.ink, border: `1px solid ${C.ink}` }}
                  >
                    <Navigation size={15} /> Navigeer via Google Maps
                  </a>
                </div>

                <div className="rounded-xl p-4 mb-5 flex items-center justify-between" style={{ background: C.paperDeep }}>
                  <div className="text-sm">
                    <div className="font-medium">Ontgrendelen</div>
                    <div style={{ color: C.inkSoft }}>+ €{TYPES[selectedPin.type].perMin.toFixed(2)} per minuut</div>
                  </div>
                  <div style={{ ...mono, fontSize: 20, fontWeight: 600 }}>€{TYPES[selectedPin.type].unlock.toFixed(2)}</div>
                </div>

                <div className="mb-5 text-xs" style={{ color: C.inkSoft }} data-testid="cost-examples">
                  Bijvoorbeeld:{" "}
                  {estimateCosts(TYPES[selectedPin.type])
                    .map((e) => `${e.minutes} min ≈ €${e.cost.toFixed(2)}`)
                    .join(" · ")}
                </div>

                {account && account.ibanVerified && isLoggedIn ? (
                  <>
                  <button
                    onClick={generateCode}
                    disabled={sheetStage === "generating"}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold transition-opacity"
                    style={{ background: C.ink, color: C.paper, opacity: sheetStage === "generating" ? 0.7 : 1 }}
                  >
                    {sheetStage === "generating" ? (
                      <><Loader2 size={16} className="animate-spin" /> Ontgrendelcode aanmaken…</>
                    ) : (
                      <><Unlock size={16} /> Ontgrendel deze wagen</>
                    )}
                  </button>
                    <div className="mt-2.5">
                      {reservation && reservation.pinId === selectedPin.id ? (
                        <div className="flex items-center justify-between rounded-full px-4 py-2.5 text-sm" style={{ background: C.paperDeep }}>
                          <span className="flex items-center gap-1.5"><Clock size={14} /> Gereserveerd · nog {formatDuration(reserveLeft)}</span>
                          <button onClick={cancelReservation} className="font-semibold underline">Annuleren</button>
                        </div>
                      ) : reservation ? (
                        <div className="text-xs text-center" style={{ color: C.inkSoft }}>Je hebt al een andere wagen gereserveerd.</div>
                      ) : (
                        <button
                          onClick={() => reservePin(selectedPin)}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
                          style={{ border: `1px solid ${C.line}`, color: C.ink }}
                        >
                          <Clock size={15} /> Reserveer {RESERVE_SECONDS / 60} minuten (gratis)
                        </button>
                      )}
                    </div>
                  </>
                ) : account ? (
                  <div className="rounded-xl p-4" style={{ background: C.paperDeep }}>
                    <div className="flex items-center gap-2 mb-1.5 font-medium text-sm">
                      <LogIn size={16} style={{ color: C.moss }} /> Log in om te ontgrendelen
                    </div>
                    <p className="text-sm mb-3" style={{ color: C.inkSoft }}>
                      Je bent uitgelogd. Log in met je e-mailadres en wachtwoord om deze wagen te
                      kunnen ontgrendelen.
                    </p>
                    <button
                      onClick={() => { closeSheet(); openLogin(); }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
                      style={{ background: C.ink, color: C.paper }}
                    >
                      <LogIn size={15} /> Inloggen
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl p-4" style={{ background: C.paperDeep }}>
                    <div className="flex items-center gap-2 mb-1.5 font-medium text-sm">
                      <ShieldCheck size={16} style={{ color: C.moss }} /> Account met IBAN nodig
                    </div>
                    <p className="text-sm mb-3" style={{ color: C.inkSoft }}>
                      Ritten worden achteraf automatisch van je rekening afgeschreven. Maak eerst een account
                      aan en verifieer je IBAN om te kunnen ontgrendelen.
                    </p>
                    <button
                      onClick={() => { closeSheet(); openSignup(); }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold mb-2"
                      style={{ background: C.ink, color: C.paper }}
                    >
                      Account aanmaken
                    </button>
                    <button
                      onClick={() => { closeSheet(); openLogin(); }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold"
                      style={{ border: `1px solid ${C.line}`, color: C.ink }}
                    >
                      <LogIn size={15} /> Inloggen
                    </button>
                  </div>
                )}
                <button onClick={openHelp} className="mt-4 w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium underline" style={{ color: C.inkSoft }}>
                  <LifeBuoy size={13} /> Hulp nodig of iets melden?
                </button>
              </>
            )}

            {sheetStage === "code" && (
              <div className="text-center">
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-1">
                  {TYPES[selectedPin.type].name} · kabelslot
                </div>
                <h3 style={{ ...display, fontWeight: 600 }} className="text-lg mb-4">Toets deze code in op het slot</h3>
                <div
                  className="mx-auto mb-3 rounded-xl py-5 px-4"
                  style={{ background: C.paperDeep, border: `1px dashed ${C.line}`, maxWidth: 260 }}
                >
                  <span style={{ ...mono, fontSize: 34, fontWeight: 600, letterSpacing: "0.12em" }}>
                    {unlockCode.slice(0, 3)} {unlockCode.slice(3)}
                  </span>
                </div>
                <p className="text-sm mb-6" style={{ color: C.inkSoft }}>
                  {codeSeconds > 0
                    ? `Geldig nog ${Math.floor(codeSeconds / 60)}:${String(codeSeconds % 60).padStart(2, "0")} minuten`
                    : "Code verlopen — vraag een nieuwe aan"}
                </p>

                <button
                  onClick={confirmUnlocked}
                  disabled={codeSeconds <= 0}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold mb-2.5 transition-opacity"
                  style={{ background: C.amber, color: "#fff", opacity: codeSeconds <= 0 ? 0.5 : 1 }}
                >
                  <Unlock size={16} /> Slot is open, start de rit
                </button>
                <button
                  onClick={generateCode}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
                  style={{ border: `1px solid ${C.line}`, color: C.ink }}
                >
                  Nieuwe code aanvragen
                </button>
                <button onClick={openHelp} className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium underline" style={{ color: C.inkSoft }}>
                  <LifeBuoy size={13} /> Werkt de code niet? Hulp nodig
                </button>
              </div>
            )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
