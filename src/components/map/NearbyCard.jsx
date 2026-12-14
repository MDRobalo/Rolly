import { X, Navigation } from "lucide-react";
import { GOOGLE_MAPS_API_KEY, NEARBY_RADIUS, TYPES } from "../../lib/constants.js";
import { formatDistanceM } from "../../lib/format.js";
import { mapsDirectionsUrl } from "../../lib/geo.js";
import { C } from "../../lib/theme.js";

export function NearbyCard({ selectedPin, userPos, pickMode, setPickMode, nearbyOpen, setNearbyOpen, locIsTest, locMsg, openSheet, requestLocation, nearestInfo, nearbyCount }) {
  return (
    <>
      {nearbyOpen && !selectedPin && !locMsg && !pickMode && (
        <div
          className="absolute left-4 right-4 sm:left-8 sm:right-auto sm:w-96 rounded-2xl p-3.5 shadow-sm"
          style={{ bottom: 146, background: C.card, border: `1px solid ${C.line}`, zIndex: 11 }}
          role="status"
        >
          <button
            onClick={() => setNearbyOpen(false)}
            aria-label="Sluiten"
            className="absolute right-3 top-3 flex items-center justify-center rounded-full"
            style={{ width: 24, height: 24, background: C.paperDeep }}
          >
            <X size={13} style={{ color: C.inkSoft }} />
          </button>
          {!userPos ? (
            <>
              <div className="text-sm font-medium pr-7">Waar ben je?</div>
              <div className="text-xs mt-0.5 mb-3" style={{ color: C.inkSoft }}>
                Kies je locatie om de dichtstbijzijnde wagen te zien en ernaartoe te navigeren.
              </div>
              <div className="flex gap-2">
                <button onClick={() => requestLocation(true)} className="flex-1 rounded-full py-2 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
                  Mijn locatie
                </button>
                {GOOGLE_MAPS_API_KEY && (
                  <button onClick={() => { setPickMode(true); setNearbyOpen(false); }} className="flex-1 rounded-full py-2 text-sm font-semibold" style={{ border: `1px solid ${C.ink}`, color: C.ink }}>
                    Kies op kaart
                  </button>
                )}
              </div>
            </>
          ) : nearestInfo ? (
            <>
              <div className="text-sm font-medium pr-7">
                {nearestInfo.d <= NEARBY_RADIUS
                  ? `${nearbyCount} ${nearbyCount === 1 ? "wagen" : "wagens"} in de buurt`
                  : `Geen wagens binnen ${formatDistanceM(NEARBY_RADIUS)}`}
              </div>
              <div className="text-xs mt-0.5 mb-3" style={{ color: C.inkSoft }}>
                Dichtstbijzijnde: {TYPES[nearestInfo.pin.type].name} · {formatDistanceM(nearestInfo.d)}
                {locIsTest ? " (vanaf gekozen locatie)" : ""}
              </div>
              <div className="flex gap-2">
                <a
                  href={mapsDirectionsUrl(nearestInfo.pin, userPos)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-sm font-semibold"
                  style={{ background: C.ink, color: C.paper }}
                >
                  <Navigation size={14} /> Navigeer naar wagen
                </a>
                <button
                  onClick={() => openSheet(nearestInfo.pin)}
                  className="rounded-full px-4 py-2 text-sm font-semibold"
                  style={{ border: `1px solid ${C.ink}`, color: C.ink }}
                >
                  Bekijk
                </button>
              </div>
            </>
          ) : (
            <div className="text-sm pr-7" style={{ color: C.inkSoft }}>Geen beschikbare wagens voor deze leeftijd.</div>
          )}
        </div>
      )}
    </>
  );
}
