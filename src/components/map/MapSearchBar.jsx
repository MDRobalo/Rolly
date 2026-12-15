import { X, MapPin, Navigation, Loader2, Search } from "lucide-react";
import { C } from "../../lib/theme.js";
import { AgeFilter } from "./AgeFilter.jsx";

export function MapSearchBar({ ageFilter, setAgeFilter, userPos, mapFocus, searchQuery, setSearchQuery, searchResults, searchState, searchOpen, setSearchOpen, locIsTest, applyTestLocation, pickPlace, clearSearch }) {
  return (
    <>
      <div className="absolute top-4 left-4 right-4 sm:left-8 sm:right-auto sm:w-96 pointer-events-none" style={{ zIndex: 10 }}>
        <div className="flex items-start gap-2">
        {/* filter links naast het zoekveld */}
        <AgeFilter ageFilter={ageFilter} setAgeFilter={setAgeFilter} onOpen={() => setSearchOpen(false)} />
        <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 rounded-full px-4 shadow-sm pointer-events-auto" style={{ background: C.card, border: `1px solid ${C.line}`, height: 46 }}>
          <Search size={16} style={{ color: C.moss }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searchResults[0]) pickPlace(searchResults[0]);
              if (e.key === "Escape") setSearchOpen(false);
            }}
            placeholder="Zoek een adres of plaats…"
            aria-label="Zoek een adres of plaats"
            className="flex-1 min-w-0 bg-transparent outline-none text-sm"
            style={{ color: C.ink }}
          />
          {searchState === "loading" && <Loader2 size={14} className="animate-spin" style={{ color: C.inkSoft }} />}
          {searchQuery && (
            <button onClick={clearSearch} aria-label="Zoekopdracht wissen" className="flex items-center justify-center">
              <X size={15} style={{ color: C.inkSoft }} />
            </button>
          )}
        </div>
        {mapFocus && mapFocus.marker && !searchOpen && !(userPos && locIsTest && userPos.lat === mapFocus.lat && userPos.lng === mapFocus.lng) && (
          <button
            onClick={() => applyTestLocation({ lat: mapFocus.lat, lng: mapFocus.lng }, false)}
            className="mt-2 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm pointer-events-auto flex items-center gap-1.5"
            style={{ background: C.card, border: `1px solid ${C.line}`, color: C.ink }}
          >
            <Navigation size={12} /> Gebruik als mijn locatie
          </button>
        )}
        {searchOpen && searchQuery.trim().length >= 3 && (searchState === "done" || searchState === "error") && (
          <div className="mt-2 rounded-2xl shadow-sm overflow-hidden pointer-events-auto" style={{ background: C.card, border: `1px solid ${C.line}` }}>
            {searchState === "error" ? (
              <div className="px-4 py-3 text-sm" style={{ color: C.rust }}>Zoeken lukt nu niet. Probeer het later opnieuw.</div>
            ) : searchResults.length === 0 ? (
              <div className="px-4 py-3 text-sm" style={{ color: C.inkSoft }}>Geen adres gevonden.</div>
            ) : (
              searchResults.map((r) => (
                <button
                  key={r.id}
                  onClick={() => pickPlace(r)}
                  className="w-full text-left px-4 py-2.5 text-sm flex items-start gap-2"
                  style={{ borderBottom: `1px solid ${C.line}` }}
                >
                  <MapPin size={14} className="mt-0.5 shrink-0" style={{ color: C.moss }} />
                  <span>{r.label}</span>
                </button>
              ))
            )}
          </div>
        )}
        </div>
        </div>
      </div>
    </>
  );
}
