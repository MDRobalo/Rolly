import { MapPin, Navigation, Loader2 } from "lucide-react";
import { GOOGLE_MAPS_API_KEY } from "../../lib/constants.js";
import { C } from "../../lib/theme.js";

export function MapControls({ userPos, locStatus, pickMode, setPickMode, setNearbyOpen, locMsg, requestLocation, applyTestLocation }) {
  return (
    <>
      {locMsg && (
        <div
          className="absolute left-4 right-4 sm:left-auto sm:right-5 sm:w-80 rounded-xl px-4 py-3 text-sm shadow-sm"
          style={{ bottom: 92, background: C.card, border: `1px solid ${C.rust}`, color: C.ink, zIndex: 12 }}
          role="status"
        >
          {locMsg}
          <button
            onClick={() => applyTestLocation()}
            className="mt-2 block w-full rounded-full py-2 text-sm font-semibold"
            style={{ background: C.ink, color: C.paper }}
          >
            Gebruik testlocatie (Rotterdam centrum)
          </button>
        </div>
      )}
      {GOOGLE_MAPS_API_KEY && (
        <button
          className="absolute rounded-full flex items-center justify-center shadow-sm"
          style={{ bottom: 86, right: 64, width: 44, height: 44, background: pickMode ? C.ink : C.card, border: `1px solid ${C.line}`, zIndex: 10 }}
          aria-label="Kies mijn locatie op de kaart"
          aria-pressed={pickMode}
          onClick={() => { setPickMode((m) => !m); setNearbyOpen(false); }}
        >
          <MapPin size={18} style={{ color: pickMode ? C.paper : C.ink }} />
        </button>
      )}
      <button
        className="absolute rounded-full flex items-center justify-center shadow-sm"
        style={{ bottom: 34, right: 64, width: 44, height: 44, background: C.card, border: `1px solid ${C.line}`, zIndex: 10 }}
        aria-label="Ga naar mijn huidige locatie"
        onClick={() => requestLocation(true)}
      >
        {locStatus === "loading" ? (
          <Loader2 size={18} className="animate-spin" style={{ color: C.moss }} />
        ) : (
          <Navigation size={18} style={{ color: userPos ? "#2F6FDE" : C.ink }} />
        )}
      </button>
    </>
  );
}
