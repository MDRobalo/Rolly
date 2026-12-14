import { useState, useEffect, useRef } from "react";
import {
  Menu, X, MapPin, Navigation, Clock, Unlock, Lock, Loader2,
  UserRound, Pencil, History, ArrowRight, ArrowLeft, Check,
  ChevronRight, Baby, Search, CreditCard, ShieldCheck, PersonStanding,
  LogIn, LogOut, SlidersHorizontal, Mail, Backpack,
} from "lucide-react";

/* ---------------------------------------------------------------
   Rolly Go — deel-kinderwagens (Check/Felyx-model)
   Tokens
--------------------------------------------------------------- */
const C = {
  ink: "#23342B",
  inkSoft: "#4C5A50",
  paper: "#EFF3EC",
  paperDeep: "#E4EADF",
  card: "#FCFDFB",
  amber: "#DE8F3D",
  amberDark: "#C4762A",
  moss: "#3D6B5C",
  water: "#B9D6DA",
  park: "#CFE0C6",
  rust: "#B85C38",
  line: "#C9D2C2",
  lineLight: "#DCE3D6",
};

const display = { fontFamily: "'Fraunces', serif" };
const body = { fontFamily: "'Public Sans', sans-serif" };
const mono = { fontFamily: "'IBM Plex Mono', monospace" };

const GLOBAL_STYLE = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
@keyframes rollyPulse { 0% { transform: scale(1); opacity: .5; } 100% { transform: scale(2.6); opacity: 0; } }
`;

/* ---------------------------------------------------------------
   Data
--------------------------------------------------------------- */
const TYPES = {
  puck: { name: "Puck", tag: "Lichtgewicht buggy", age: "0–4 jaar", unlock: 1.0, perMin: 0.15, icon: "baby" },
  terrein: { name: "Terrein", tag: "All-terrain wandelwagen", age: "0–4 jaar", unlock: 1.0, perMin: 0.2, icon: "baby" },
  tweeling: { name: "Tweeling", tag: "Duo wandelwagen", age: "0–4 jaar", unlock: 1.5, perMin: 0.25, icon: "baby" },
  compact: { name: "Compact", tag: "Reiswagen", age: "0–3 jaar", unlock: 1.0, perMin: 0.15, icon: "baby" },
  meerijder: { name: "Meerijder", tag: "Buggybord", age: "4–10 jaar", unlock: 0.5, perMin: 0.1, icon: "child" },
};

const PIN_ICONS = { baby: Baby, mid: PersonStanding, child: Backpack };

// Leeftijdsbanden voor het kaartfilter. Een wagen valt in een band zodra
// zijn eigen leeftijdsbereik die band raakt (bijv. de Meerijder, 4–10 jaar,
// valt zowel onder "4–6 jaar" als "6–10 jaar").
const AGE_BANDS = { baby: [0, 4], mid: [4, 6], child: [6, 10] };
function ageOverlapsBand(typeAge, bandKey) {
  const [min, max] = typeAge.replace(" jaar", "").split("–").map((x) => parseInt(x, 10));
  const [bMin, bMax] = AGE_BANDS[bandKey];
  return min <= bMax && max >= bMin;
}

// ---- Google Maps configuratie -----------------------------------------
// Vul hier je eigen Google Maps JavaScript API key in (aan te maken via
// console.cloud.google.com, met facturering ingeschakeld en de "Maps
// JavaScript API" geactiveerd). Zonder sleutel valt de app automatisch
// terug op de zelfgetekende kaart.
const GOOGLE_MAPS_API_KEY = (import.meta.env && import.meta.env.VITE_GOOGLE_MAPS_API_KEY) || "";
// ---- Google-login configuratie ----------------------------------------
// Maak in console.cloud.google.com een OAuth 2.0 Client ID (type "Web
// application") aan en zet bij "Authorized JavaScript origins" het adres
// waarop de app draait. Zet de Client ID in .env als VITE_GOOGLE_CLIENT_ID.
// Zonder Client ID is de Google-knop uitgeschakeld.
const GOOGLE_CLIENT_ID = (import.meta.env && import.meta.env.VITE_GOOGLE_CLIENT_ID) || "";

// Alleen voor de prototype: decodeert het ID-token in de browser, zonder
// handtekening te controleren. Een echte backend moet het token verifiëren.
function decodeJwt(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(payload).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

let gsiPromise = null;
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "https://accounts.google.com/gsi/client";
      el.async = true;
      el.onload = resolve;
      el.onerror = () => { gsiPromise = null; reject(new Error("gsi")); };
      document.head.appendChild(el);
    });
  }
  return gsiPromise;
}

function GoogleButton({ onCredential, label = "signin_with" }) {
  const ref = useRef(null);
  const cbRef = useRef(onCredential);
  cbRef.current = onCredential;
  const [status, setStatus] = useState(GOOGLE_CLIENT_ID ? "loading" : "off"); // off | loading | ready | error
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !ref.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (resp) => cbRef.current(resp.credential),
        });
        window.google.accounts.id.renderButton(ref.current, {
          type: "standard", theme: "outline", size: "large", shape: "pill", text: label, width: 280, locale: "nl",
        });
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => { cancelled = true; };
  }, [label]);
  if (status === "off") {
    return (
      <p className="text-xs" style={{ color: "#6b7a70" }}>
        Inloggen met Google is nog niet ingesteld (VITE_GOOGLE_CLIENT_ID ontbreekt).
      </p>
    );
  }
  return (
    <div>
      <div ref={ref} style={{ minHeight: 44 }} />
      {status === "error" && (
        <p className="text-xs" style={{ color: "#B85C38" }}>Google kon niet geladen worden. Controleer je verbinding.</p>
      )}
    </div>
  );
}

const MAP_CENTER = { lat: 51.9230, lng: 4.4800 }; // Rotterdam centrum (Binnenrotte/Markthal) — vervang door de echte servicelocatie
const NEARBY_RADIUS = 1500; // meters: wagens binnen deze afstand tellen als "in de buurt"
const MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#EFF3EC" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#4C5A50" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#FCFDFB" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#B9D6DA" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#CFE0C6" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#FFFFFF" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
];

const PINS = [
  { id: "p1", type: "puck", top: "27%", left: "33%", distance: 80, position: { lat: 51.9244, lng: 4.4779 } },
  { id: "p2", type: "terrein", top: "58%", left: "64%", distance: 210, position: { lat: 51.9211, lng: 4.4839 } },
  { id: "p3", type: "compact", top: "42%", left: "80%", distance: 340, position: { lat: 51.9227, lng: 4.4872 } },
  { id: "p4", type: "meerijder", top: "70%", left: "20%", distance: 260, position: { lat: 51.92, lng: 4.4752 } },
  { id: "p5", type: "tweeling", top: "16%", left: "68%", distance: 420, position: { lat: 51.9261, lng: 4.4846 } },
  { id: "p6", type: "puck", top: "77%", left: "48%", distance: 190, position: { lat: 51.9194, lng: 4.4804 } },
  { id: "p7", type: "terrein", top: "35%", left: "52%", distance: 130, busy: true, position: { lat: 51.9235, lng: 4.4809 } },
];

const IDEAL_BANKS = ["ABN AMRO", "ING", "Rabobank", "Bunq", "SNS", "Knab", "ASN Bank", "Triodos Bank"];

/* ---------------------------------------------------------------
   Small building blocks
--------------------------------------------------------------- */
function Eyebrow({ children }) {
  return (
    <div className="uppercase tracking-widest text-xs mb-3" style={{ ...mono, color: C.moss, letterSpacing: "0.14em" }}>
      {children}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span style={{ color: C.inkSoft }}>{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}

function TextField({ label, value, onChange, type = "text", touched, valid, placeholder, error }) {
  const showError = touched && !valid;
  return (
    <label className="block text-sm">
      <span className="block mb-1.5 font-medium">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg px-3 py-2.5 text-sm"
        style={{ border: `1px solid ${showError ? C.rust : C.line}`, background: C.card, ...body }}
      />
      {showError && error && <span className="block mt-1.5 text-xs" style={{ color: C.rust }}>{error}</span>}
    </label>
  );
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" }) +
    ", " + d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
}

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function calcCost(type, seconds) {
  const billedMinutes = Math.max(1, Math.ceil(seconds / 60));
  return +(type.unlock + type.perMin * billedMinutes).toFixed(2);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
function isValidPhone(phone) {
  const cleaned = phone.replace(/[\s-]/g, "");
  return /^(\+31|0031|0)[1-9][0-9]{8}$/.test(cleaned);
}
function isValidPostcode(postcode) {
  return /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/.test(postcode.trim());
}
function isValidPassword(password) {
  return password.length >= 8 && /[!@#$%^&*(),.?":{}|<>_\-+=~`[\]\\;'/]/.test(password);
}

// Simulates the iDEAL bank code per bank, used to generate a realistic IBAN
// once the customer verifies via that bank — in a real integration this
// value comes back from the payment provider after a successful payment.
const BANK_CODES = {
  "ABN AMRO": "ABNA", "ING": "INGB", "Rabobank": "RABO", "Bunq": "BUNQ",
  "SNS": "SNSB", "Knab": "KNAB", "ASN Bank": "ASNB", "Triodos Bank": "TRIO",
};
function generateIBAN(bank) {
  const bankCode = BANK_CODES[bank] || "BANK";
  const accountNumber = String(Math.floor(1000000000 + Math.random() * 8999999999));
  const bban = bankCode + accountNumber;
  const rearranged = bban + "NL00";
  const converted = rearranged.replace(/[A-Z]/g, (ch) => (ch.charCodeAt(0) - 55).toString());
  let remainder = converted;
  while (remainder.length > 2) {
    const chunk = remainder.slice(0, 9);
    remainder = String(parseInt(chunk, 10) % 97) + remainder.slice(chunk.length);
  }
  const checkDigits = String(98 - (parseInt(remainder, 10) % 97)).padStart(2, "0");
  return `NL${checkDigits}${bankCode}${accountNumber}`;
}
function maskIBAN(iban) {
  if (!iban) return "";
  const clean = iban.replace(/\s+/g, "");
  return `${clean.slice(0, 4)} •••• ${clean.slice(-4)}`;
}

// Real address lookup via PDOK Locatieserver — a free, keyless Dutch
// government API (Kadaster) that resolves postcode + huisnummer to the
// official straatnaam and woonplaats.
async function fetchAddress(postcode, houseNumber) {
  const query = encodeURIComponent(`${postcode.trim()} ${houseNumber.trim()}`);
  const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${query}&fq=type:adres&rows=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("PDOK-verzoek mislukt");
  const data = await res.json();
  const doc = data && data.response && data.response.docs && data.response.docs[0];
  if (!doc) throw new Error("Geen adres gevonden voor deze postcode en huisnummer");
  return { street: doc.straatnaam || "", city: doc.woonplaatsnaam || "" };
}

// Reverse geocoding (coordinates -> adres) via PDOK, ook gratis en zonder key.
async function reverseGeocode(lat, lng) {
  const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/reverse?lat=${lat}&lon=${lng}&type=adres&rows=1&fl=weergavenaam`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("PDOK reverse mislukt");
  const data = await res.json();
  const doc = data && data.response && data.response.docs && data.response.docs[0];
  if (!doc || !doc.weergavenaam) throw new Error("Geen adres gevonden");
  return doc.weergavenaam;
}

// Zoeken: PDOK (exacte Nederlandse adressen, postcodes, straten, wijken) én Photon
// (OpenStreetMap: plekken zoals parken, stations, winkels en gebouwen). Beide zijn
// gratis en zonder sleutel. Resultaten dicht bij de servicelocatie komen bovenaan.
async function pdokQuery(q, extraFq) {
  const enc = encodeURIComponent(q);
  const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${enc}&fq=type:(adres OR weg OR woonplaats OR postcode OR buurt OR wijk)${extraFq || ""}&rows=6&fl=id,weergavenaam,centroide_ll`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("PDOK");
  const data = await res.json();
  const docs = (data && data.response && data.response.docs) || [];
  return docs
    .map((d) => {
      const m = /POINT\(([-\d.]+) ([-\d.]+)\)/.exec(d.centroide_ll || "");
      return m ? { id: "pdok-" + d.id, label: d.weergavenaam, lat: parseFloat(m[2]), lng: parseFloat(m[1]), src: "pdok" } : null;
    })
    .filter(Boolean);
}
// Eerst resultaten binnen de gemeente Rotterdam, daarna de rest van Nederland.
async function searchPdok(q) {
  const [local, global] = await Promise.allSettled([pdokQuery(q, "&fq=gemeentenaam:Rotterdam"), pdokQuery(q)]);
  if (local.status === "rejected" && global.status === "rejected") throw new Error("PDOK");
  return [...(local.status === "fulfilled" ? local.value : []), ...(global.status === "fulfilled" ? global.value : [])];
}
async function searchPhoton(q) {
  const enc = encodeURIComponent(q);
  const url = `https://photon.komoot.io/api/?q=${enc}&lat=${MAP_CENTER.lat}&lon=${MAP_CENTER.lng}&limit=8`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error("Photon");
  const data = await res.json();
  return ((data && data.features) || [])
    .filter((f) => f.properties && f.properties.countrycode === "NL" && f.geometry && f.geometry.coordinates)
    .map((f) => {
      const pr = f.properties;
      const street = [pr.street, pr.housenumber].filter(Boolean).join(" ");
      const parts = [pr.name, street && street !== pr.name ? street : "", pr.postcode, pr.city || pr.county].filter(Boolean);
      const label = parts.filter((v, i) => parts.indexOf(v) === i).join(", ");
      return { id: "osm-" + pr.osm_type + pr.osm_id, label, lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], src: "osm" };
    });
}
// Google Places (als de kaart geladen is): beste resultaten, ook voor plekken.
async function searchGoogle(q, token) {
  const { AutocompleteSuggestion } = await window.google.maps.importLibrary("places");
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: q,
    sessionToken: token,
    includedRegionCodes: ["nl"],
    language: "nl",
    region: "nl",
    locationBias: { center: { lat: MAP_CENTER.lat, lng: MAP_CENTER.lng }, radius: 20000 },
  });
  return suggestions
    .filter((x) => x.placePrediction)
    .slice(0, 6)
    .map((x) => ({ id: "g-" + x.placePrediction.placeId, label: x.placePrediction.text.text, prediction: x.placePrediction, src: "google" }));
}
async function searchPlaces(query, token) {
  const q = query.trim();
  if (GOOGLE_MAPS_API_KEY && window.google && window.google.maps && window.google.maps.importLibrary) {
    try {
      const g = await searchGoogle(q, token);
      if (g.length > 0) return g;
    } catch {
      /* val terug op PDOK/Photon */
    }
  }
  const [pdok, osm] = await Promise.allSettled([searchPdok(q), searchPhoton(q)]);
  if (pdok.status === "rejected" && osm.status === "rejected") throw new Error("zoeken mislukt");
  const a = pdok.status === "fulfilled" ? pdok.value : [];
  const o = osm.status === "fulfilled" ? osm.value : [];
  // Bevat de zoekterm een huisnummer, dan eerst de PDOK-adressen; anders eerst de plekken.
  const ordered = /\d/.test(q) ? [...a, ...o] : [...o, ...a];
  const seen = [];
  const unique = ordered.filter((r) => {
    const name = (l) => l.split(",")[0].trim().toLowerCase();
    const dup = seen.some((x) => name(x.label) === name(r.label) && distanceMeters(x, r) < 400);
    if (!dup) seen.push(r);
    return !dup;
  });
  const near = unique.filter((r) => distanceMeters(MAP_CENTER, r) < 30000);
  const far = unique.filter((r) => distanceMeters(MAP_CENTER, r) >= 30000);
  return [...near, ...far].slice(0, 6);
}

// Afstand in meters tussen twee coördinaten (haversine, hemelsbreed).
function distanceMeters(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function formatDistanceM(m) {
  if (m < 1000) return `${Math.round(m / 10) * 10 || 10} m`;
  return `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}
function mapsDirectionsUrl(pin, origin) {
  const dest = `${pin.position.lat},${pin.position.lng}`;
  const o = origin ? `&origin=${origin.lat},${origin.lng}` : "";
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}${o}&travelmode=walking`;
}

/* ---------------------------------------------------------------
   Abstract map background (no external map tiles / network needed)
--------------------------------------------------------------- */
function MapCanvas({ pins, onPinClick, dimmed, focus }) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  useEffect(() => { if (focus) setPan({ x: 0, y: 0 }); }, [focus]);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });

  const PAN_LIMIT = 240;
  const clamp = (v) => Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, v));

  function handlePointerDown(e) {
    drag.current = { active: true, startX: e.clientX, startY: e.clientY, originX: pan.x, originY: pan.y, moved: false };
    // Pointer capture pas bij echt slepen (zie handlePointerMove); anders slokt de
    // kaart de klik op en kun je pins niet meer aantikken.
  }
  function handlePointerMove(e) {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    const dy = e.clientY - drag.current.startY;
    if (!drag.current.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      drag.current.moved = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (!drag.current.moved) return;
    setPan({ x: clamp(drag.current.originX + dx), y: clamp(drag.current.originY + dy) });
  }
  function endDrag() {
    drag.current.active = false;
    setIsDragging(false);
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ background: C.paperDeep, touchAction: "none", cursor: isDragging ? "grabbing" : "grab" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
    >
      {/* world layer — pans with the drag gesture */}
      <div
        className="absolute inset-0"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
          transition: isDragging ? "none" : "transform 0.2s ease-out",
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" style={{ zIndex: 0 }}>
          <ellipse cx="78" cy="18" rx="26" ry="16" fill={C.water} opacity="0.6" />
          <ellipse cx="18" cy="82" rx="24" ry="20" fill={C.park} opacity="0.7" />
          <ellipse cx="55" cy="70" rx="16" ry="11" fill={C.park} opacity="0.5" />
          {[12, 30, 48, 66, 84].map((y) => (
            <line key={"h" + y} x1="0" y1={y} x2="100" y2={y} stroke="#FFFFFF" strokeWidth="0.6" opacity="0.6" />
          ))}
          {[10, 32, 54, 76, 92].map((x) => (
            <line key={"v" + x} x1={x} y1="0" x2={x} y2="100" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.6" />
          ))}
        </svg>

        {pins &&
          pins.map((p) => {
            const t = TYPES[p.type];
            const Icon = PIN_ICONS[t.icon] || Baby;
            return (
              <button
                key={p.id}
                data-testid="pin"
                data-busy={p.busy ? "true" : "false"}
                onClick={() => { if (drag.current.moved) return; !p.busy && onPinClick(p); }}
                className="absolute flex items-center justify-center rounded-full transition-transform"
                style={{
                  top: p.top,
                  left: p.left,
                  transform: "translate(-50%,-50%)",
                  width: 34,
                  height: 34,
                  background: p.busy ? C.lineLight : C.ink,
                  border: `2px solid ${p.busy ? C.line : C.amber}`,
                  opacity: p.busy ? 0.7 : 1,
                  cursor: p.busy ? "default" : "pointer",
                  zIndex: 5,
                }}
                aria-label={`${t.name} — ${t.age}`}
              >
                <Icon size={15} color={p.busy ? C.inkSoft : "#fff"} />
              </button>
            );
          })}
      </div>

      {dimmed && <div className="absolute inset-0 pointer-events-none" style={{ background: `${C.ink}33`, zIndex: 1 }} />}

      {/* you-are-here — stays fixed in the viewport, doesn't pan with the map */}
      <div className="absolute pointer-events-none" style={{ top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 2 }}>
        <span
          className="absolute rounded-full"
          style={{ width: 16, height: 16, top: -4, left: -4, background: C.moss, opacity: 0.5, animation: "rollyPulse 2s ease-out infinite" }}
        />
        <span className="block rounded-full" style={{ width: 12, height: 12, background: C.moss, border: "2px solid #fff" }} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   Real Google Maps integration. Requires GOOGLE_MAPS_API_KEY above.
   Falls back to the abstract MapCanvas when no key is set, or when
   the script fails to load (e.g. no network access, invalid key).
--------------------------------------------------------------- */
function GoogleMapCanvas({ pins, onPinClick, dimmed, userPos, focus, pickMode, onPickLocation, userDraggable, onUserDrag }) {
  const mapDivRef = useRef(null);
  const mapObjRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;
  const onDragRef = useRef(onUserDrag);
  onDragRef.current = onUserDrag;
  const searchMarkerRef = useRef(null);
  const [status, setStatus] = useState(GOOGLE_MAPS_API_KEY ? "loading" : "no-key"); // no-key | loading | ready | error

  // Load the Google Maps script once.
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) return;
    if (window.google && window.google.maps) {
      setStatus("ready");
      return;
    }
    const existing = document.getElementById("rolly-gmaps-script");
    if (existing) {
      existing.addEventListener("load", () => setStatus("ready"));
      existing.addEventListener("error", () => setStatus("error"));
      return;
    }
    const script = document.createElement("script");
    script.id = "rolly-gmaps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`;
    script.async = true;
    script.onload = () => setStatus("ready");
    script.onerror = () => setStatus("error");
    document.head.appendChild(script);
  }, []);

  // Create the map once, then keep markers in sync with pins/dimmed.
  useEffect(() => {
    if (status !== "ready" || !mapDivRef.current) return;
    const g = window.google.maps;

    if (!mapObjRef.current) {
      mapObjRef.current = new g.Map(mapDivRef.current, {
        center: MAP_CENTER,
        zoom: 15,
        disableDefaultUI: true,
        zoomControl: true,
        zoomControlOptions: { position: g.ControlPosition.RIGHT_BOTTOM },
        styles: MAP_STYLE,
      });
    }

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    if (pins) {
      pins.forEach((p) => {
        const t = TYPES[p.type];
        const marker = new g.Marker({
          position: p.position,
          map: mapObjRef.current,
          label: { text: t.age.replace(" jaar", ""), color: "#fff", fontSize: "10px", fontWeight: "700" },
          icon: {
            path: g.SymbolPath.CIRCLE,
            scale: 16,
            fillColor: p.busy ? C.lineLight : C.ink,
            fillOpacity: 1,
            strokeColor: p.busy ? C.line : C.amber,
            strokeWeight: 2,
          },
        });
        if (!p.busy) marker.addListener("click", () => onPinClick(p));
        markersRef.current.push(marker);
      });
    }
  }, [status, pins]);

  // Eigen locatie (blauwe stip)
  useEffect(() => {
    if (status !== "ready" || !mapObjRef.current) return;
    const g = window.google.maps;
    if (!userPos) {
      if (userMarkerRef.current) { userMarkerRef.current.setMap(null); userMarkerRef.current = null; }
      return;
    }
    if (!userMarkerRef.current) {
      userMarkerRef.current = new g.Marker({
        map: mapObjRef.current,
        clickable: false,
        zIndex: 999,
        title: "Jouw locatie",
        icon: { path: g.SymbolPath.CIRCLE, scale: 8, fillColor: "#2F6FDE", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 },
      });
      userMarkerRef.current.addListener("dragend", (e) => {
        if (onDragRef.current && e.latLng) onDragRef.current({ lat: e.latLng.lat(), lng: e.latLng.lng() });
      });
    }
    userMarkerRef.current.setPosition(userPos);
    userMarkerRef.current.setOptions({ draggable: !!userDraggable, clickable: !!userDraggable, cursor: userDraggable ? "grab" : undefined });
  }, [status, userPos, userDraggable]);

  // "Kies locatie op de kaart": tik op de kaart om je locatie daar te zetten.
  useEffect(() => {
    if (status !== "ready" || !mapObjRef.current) return;
    const map = mapObjRef.current;
    map.setOptions({ draggableCursor: pickMode ? "crosshair" : null });
    if (!pickMode) return;
    const l = map.addListener("click", (e) => {
      if (e.latLng && onPickRef.current) onPickRef.current({ lat: e.latLng.lat(), lng: e.latLng.lng() });
    });
    return () => l.remove();
  }, [status, pickMode]);

  // Kaart verplaatsen na zoeken of op "mijn locatie"
  useEffect(() => {
    if (status !== "ready" || !mapObjRef.current || !focus) return;
    const g = window.google.maps;
    const map = mapObjRef.current;
    if (focus.points && focus.points.length > 0) {
      const bounds = new g.LatLngBounds();
      bounds.extend({ lat: focus.lat, lng: focus.lng });
      focus.points.forEach((pt) => bounds.extend(pt));
      map.fitBounds(bounds, { top: 110, right: 70, bottom: 190, left: 70 });
      g.event.addListenerOnce(map, "idle", () => { if (map.getZoom() > 17) map.setZoom(17); });
    } else {
      map.panTo({ lat: focus.lat, lng: focus.lng });
      map.setZoom(focus.zoom || 16);
    }
    if (searchMarkerRef.current) { searchMarkerRef.current.setMap(null); searchMarkerRef.current = null; }
    if (focus.marker) {
      searchMarkerRef.current = new g.Marker({
        position: { lat: focus.lat, lng: focus.lng },
        map: mapObjRef.current,
        clickable: false,
        title: focus.label || "Gezocht adres",
        zIndex: 998,
      });
    }
  }, [status, focus]);

  if (status === "no-key" || status === "error") {
    return <MapCanvas pins={pins} onPinClick={onPinClick} dimmed={dimmed} focus={focus} />;
  }

  return (
    <div className="relative w-full h-full">
      <div ref={mapDivRef} className="w-full h-full" />
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: C.paperDeep }}>
          <Loader2 size={22} className="animate-spin" style={{ color: C.moss }} />
        </div>
      )}
      {dimmed && <div className="absolute inset-0 pointer-events-none" style={{ background: `${C.ink}33` }} />}
    </div>
  );
}

/* ---------------------------------------------------------------
   Main app
--------------------------------------------------------------- */
export default function RollyGo() {
  const [view, setView] = useState("map"); // map | riding | payment | receipt | trips | register
  const [navOpen, setNavOpen] = useState(false);

  const [selectedPin, setSelectedPin] = useState(null);
  const [userPos, setUserPos] = useState(null); // { lat, lng } | null
  const [locStatus, setLocStatus] = useState("idle"); // idle | loading | ok | denied | unavailable
  const [mapFocus, setMapFocus] = useState(null); // { lat, lng, zoom, marker, label, nonce }
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchState, setSearchState] = useState("idle"); // idle | loading | done | error
  const [searchOpen, setSearchOpen] = useState(false);
  const [pickMode, setPickMode] = useState(false); // tik op de kaart om je locatie te zetten
  const [nearbyOpen, setNearbyOpen] = useState(false); // kaartje met wagens in de buurt
  const placesTokenRef = useRef(null);
  const skipSearchRef = useRef(""); // label van net gekozen plek: niet opnieuw zoeken
  const [locIsTest, setLocIsTest] = useState(false); // positie komt van een testlocatie
  const [locMsg, setLocMsg] = useState(""); // korte melding bij het locatie-icoon
  const [pinAddresses, setPinAddresses] = useState({}); // pinId -> adres | null (niet gevonden)
  const [sheetStage, setSheetStage] = useState("details"); // details | generating | code
  const [unlockCode, setUnlockCode] = useState(null);
  const [codeSeconds, setCodeSeconds] = useState(0);
  const [ageFilter, setAgeFilter] = useState("all"); // all | baby | child

  const [activeRide, setActiveRide] = useState(null); // { pinId, type, startedAt }
  const [elapsed, setElapsed] = useState(0);
  const [riding, setRiding] = useState(false);
  const [chargeStatus, setChargeStatus] = useState("idle"); // idle | processing

  const [trips, setTrips] = useState([]);
  const [lastTrip, setLastTrip] = useState(null);
  const [showAllTrips, setShowAllTrips] = useState(false);

  const [account, setAccount] = useState(null);
  const [accountForm, setAccountForm] = useState({
    firstName: "", lastName: "", street: "", houseNumber: "", postcode: "", city: "", email: "", phone: "", password: "",
  });
  const [accountTouched, setAccountTouched] = useState(false);
  const [addressStatus, setAddressStatus] = useState("idle"); // idle | loading | done | error
  const [registerStage, setRegisterStage] = useState("form"); // form | verify
  const [pendingAccount, setPendingAccount] = useState(null);
  const [verifyBank, setVerifyBank] = useState(null);
  const [verifyStatus, setVerifyStatus] = useState("idle"); // idle | processing
  const [googleSignup, setGoogleSignup] = useState(false); // formulier is deels ingevuld via Google
  const [authIntent, setAuthIntent] = useState("signup"); // login | signup — which screen to show when there's no session

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loginTouched, setLoginTouched] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  useEffect(() => {
    if (!riding) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [riding]);

  useEffect(() => {
    if (sheetStage !== "code" || codeSeconds <= 0) return;
    const id = setInterval(() => setCodeSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [sheetStage, codeSeconds]);

  // Auto-fill straat + woonplaats via the real PDOK Locatieserver address API
  // once postcode and huisnummer look complete. Debounced so it only fires
  // after the person pauses typing, and fails gracefully to manual entry.
  useEffect(() => {
    if (!isValidPostcode(accountForm.postcode) || !accountForm.houseNumber.trim()) {
      setAddressStatus("idle");
      return;
    }
    let cancelled = false;
    setAddressStatus("loading");
    const timer = setTimeout(() => {
      fetchAddress(accountForm.postcode, accountForm.houseNumber)
        .then(({ street, city }) => {
          if (cancelled) return;
          setAccountForm((f) => ({ ...f, street: street || f.street, city: city || f.city }));
          setAddressStatus("done");
        })
        .catch(() => {
          if (cancelled) return;
          setAddressStatus("error");
        });
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [accountForm.postcode, accountForm.houseNumber]);

  const activeType = activeRide ? TYPES[activeRide.type] : null;
  const liveCost = activeType ? calcCost(activeType, elapsed) : 0;
  const filteredPins = PINS.filter((p) => ageFilter === "all" || ageOverlapsBand(TYPES[p.type].age, ageFilter));

  // Kaart naar een positie en meteen de beschikbare wagens in de buurt in beeld brengen.
  function focusAround(here) {
    const near = filteredPins
      .filter((p) => !p.busy && distanceMeters(here, p.position) <= NEARBY_RADIUS)
      .map((p) => p.position);
    setMapFocus({ lat: here.lat, lng: here.lng, zoom: 16, points: near, marker: false, nonce: Date.now() });
  }

  function openSheet(pin) {
    setSelectedPin(pin);
    setSheetStage("details");
    setUnlockCode(null);
  }
  function closeSheet() {
    setSelectedPin(null);
    setSheetStage("details");
    setUnlockCode(null);
  }

  function requestLocation(focusAfter = false) {
    setLocMsg("");
    // Bekende positie: meteen erheen, daarna eventueel verversen.
    if (focusAfter === true && userPos) {
      focusAround(userPos);
    }
    if (!navigator.geolocation) {
      setLocStatus("unavailable");
      if (focusAfter === true) setLocMsg("Je browser ondersteunt geen locatie.");
      return;
    }
    setLocStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserPos(here);
        setLocStatus("ok");
        setLocIsTest(false);
        if (focusAfter === true) focusAround(here);
      },
      (err) => {
        const code = err && err.code;
        setLocStatus(code === 1 ? "denied" : "unavailable");
        if (focusAfter === true) {
          setLocMsg(
            code === 1
              ? "Locatietoegang is geblokkeerd. Klik op het slotje in de adresbalk, zet Locatie op Toestaan en probeer het opnieuw."
              : code === 3
              ? "Je locatie bepalen duurde te lang. Probeer het opnieuw."
              : "Je locatie is nu niet beschikbaar. Controleer of locatieservices aan staan."
          );
        }
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
    );
  }

  // Testlocatie: handig om de app te proberen zonder locatietoegang te geven.
  function applyTestLocation(pos, refocus = true) {
    const here = pos || { lat: MAP_CENTER.lat, lng: MAP_CENTER.lng };
    setUserPos(here);
    setLocStatus("ok");
    setLocIsTest(true);
    setLocMsg("");
    if (refocus) focusAround(here);
  }

  // Locatiemelding verdwijnt vanzelf.
  useEffect(() => {
    if (!locMsg) return;
    const t = setTimeout(() => setLocMsg(""), 8000);
    return () => clearTimeout(t);
  }, [locMsg]);

  // Zoekbalk: adres of plaats zoeken (met korte vertraging tijdens het typen).
  useEffect(() => {
    const q = searchQuery.trim();
    if (searchQuery === skipSearchRef.current) { setSearchState("idle"); return; }
    if (q.length < 3) { setSearchResults([]); setSearchState("idle"); return; }
    setSearchState("loading");
    let cancelled = false;
    const t = setTimeout(() => {
      (async () => {
        if (!placesTokenRef.current && window.google && window.google.maps && window.google.maps.importLibrary) {
          try {
            const { AutocompleteSessionToken } = await window.google.maps.importLibrary("places");
            placesTokenRef.current = new AutocompleteSessionToken();
          } catch { /* geen token is ook prima */ }
        }
        return searchPlaces(q, placesTokenRef.current || undefined);
      })()
        .then((r) => { if (!cancelled) { setSearchResults(r); setSearchState("done"); } })
        .catch(() => { if (!cancelled) { setSearchResults([]); setSearchState("error"); } });
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
  }, [searchQuery]);

  async function pickPlace(place) {
    skipSearchRef.current = place.label;
    setSearchQuery(place.label);
    setSearchOpen(false);
    setSelectedPin(null);
    let { lat, lng } = place;
    if (place.prediction) {
      try {
        const gp = place.prediction.toPlace();
        await gp.fetchFields({ fields: ["location"] });
        lat = gp.location.lat();
        lng = gp.location.lng();
      } catch {
        setSearchState("error");
        return;
      }
      placesTokenRef.current = null; // nieuwe zoeksessie
    }
    setMapFocus({ lat, lng, zoom: 17, marker: true, label: place.label, nonce: Date.now() });
  }
  function clearSearch() {
    setSearchQuery("");
    setSearchResults([]);
    setSearchState("idle");
    setMapFocus((f) => (f ? { ...f, marker: false, nonce: Date.now() } : f));
  }

  // Bij het aantikken van een pin: adres opzoeken en (eenmalig) locatie vragen.
  useEffect(() => {
    if (!selectedPin) return;
    const id = selectedPin.id;
    if (pinAddresses[id] !== undefined) return;
    let cancelled = false;
    reverseGeocode(selectedPin.position.lat, selectedPin.position.lng)
      .then((addr) => !cancelled && setPinAddresses((m) => ({ ...m, [id]: addr })))
      .catch(() => !cancelled && setPinAddresses((m) => ({ ...m, [id]: null })));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPin && selectedPin.id]);

  function generateCode() {
    if (!selectedPin) return;
    setSheetStage("generating");
    setTimeout(() => {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setUnlockCode(code);
      setCodeSeconds(120);
      setSheetStage("code");
    }, 900);
  }

  function confirmUnlocked() {
    if (!selectedPin) return;
    setActiveRide({ pinId: selectedPin.id, type: selectedPin.type, startedAt: new Date().toISOString() });
    setElapsed(0);
    setRiding(true);
    setSelectedPin(null);
    setSheetStage("details");
    setUnlockCode(null);
    setView("riding");
  }

  const [returnCheck, setReturnCheck] = useState(null); // { distance, withinZone } | null

  function endRide() {
    setRiding(false);
    setChargeStatus("processing");
    setReturnCheck(null);
    setView("payment");

    const rideElapsed = elapsed;
    const rideAccount = account;
    const rideActiveRide = activeRide;

    // Step 1: check whether the stroller was returned near its pickup spot.
    setTimeout(() => {
      const distance = Math.round(Math.random() * 60);
      const withinZone = distance <= 25;
      setReturnCheck({ distance, withinZone });

      // Step 2: automatic incasso — no confirmation needed from the customer.
      setTimeout(() => {
        const type = TYPES[rideActiveRide.type];
        const cost = calcCost(type, rideElapsed);
        const trip = {
          code: "RIT-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
          typeName: type.name,
          duration: rideElapsed,
          cost,
          iban: rideAccount.iban,
          returnDistance: distance,
          returnedAtPickup: withinZone,
          endedAt: new Date().toISOString(),
        };
        setTrips((t) => [trip, ...t]);
        setLastTrip(trip);
        setActiveRide(null);
        setElapsed(0);
        setChargeStatus("idle");
        setReturnCheck(null);
        setView("receipt");
      }, 1400);
    }, 1200);
  }

  const accountValid =
    accountForm.firstName.trim() && accountForm.lastName.trim() && accountForm.street.trim() &&
    accountForm.houseNumber.trim() && isValidPostcode(accountForm.postcode) && accountForm.city.trim() &&
    isValidEmail(accountForm.email) && isValidPhone(accountForm.phone) && (googleSignup || isValidPassword(accountForm.password));

  function updateAccount(field, value) {
    setAccountForm((f) => ({ ...f, [field]: value }));
  }
  function proceedToVerify() {
    setAccountTouched(true);
    if (!accountValid) return;
    setPendingAccount({ ...accountForm });
    setVerifyBank(null);
    setRegisterStage("verify");
  }
  function backToForm() {
    setRegisterStage("form");
    setPendingAccount(null);
  }
  function confirmVerification() {
    if (!verifyBank || verifyStatus === "processing") return;
    setVerifyStatus("processing");
    setTimeout(() => {
      const iban = generateIBAN(verifyBank);
      setAccount({ ...pendingAccount, iban, ibanVerified: true, verifiedBank: verifyBank, provider: googleSignup ? "google" : "password" });
      setGoogleSignup(false);
      setIsLoggedIn(true);
      setPendingAccount(null);
      setVerifyBank(null);
      setVerifyStatus("idle");
      setRegisterStage("form");
    }, 1400);
  }
  function handleGoogleCredential(credential) {
    const info = decodeJwt(credential);
    if (!info || !info.email) {
      setLoginError("Inloggen met Google is mislukt. Probeer het opnieuw.");
      return;
    }
    if (account && account.email.trim().toLowerCase() === info.email.toLowerCase()) {
      setIsLoggedIn(true);
      setLoginError("");
      return;
    }
    // Nieuwe klant: gegevens van Google overnemen, rest nog invullen + iDEAL-verificatie
    setGoogleSignup(true);
    setAccountForm((f) => ({
      ...f,
      firstName: info.given_name || f.firstName,
      lastName: info.family_name || f.lastName,
      email: info.email,
      password: "",
    }));
    setAccountTouched(false);
    setRegisterStage("form");
    setAuthIntent("signup");
    setLoginError("");
    setView("register");
  }
  function editAccount() {
    setAccount(null);
    setAccountTouched(false);
    setIsLoggedIn(false);
    setGoogleSignup(false);
    setRegisterStage("form");
  }

  function updateLogin(field, value) {
    setLoginForm((f) => ({ ...f, [field]: value }));
    setLoginError("");
  }
  function attemptLogin() {
    setLoginTouched(true);
    if (!loginForm.email.trim() || !loginForm.password.trim()) {
      setLoginError("Vul zowel je e-mailadres als je wachtwoord in.");
      return;
    }
    if (!isValidEmail(loginForm.email)) {
      setLoginError("Vul een geldig e-mailadres in.");
      return;
    }
    if (!account) {
      setLoginError("Er is nog geen account met dit e-mailadres.");
      return;
    }
    const emailMatches = loginForm.email.trim().toLowerCase() === account.email.trim().toLowerCase();
    const passwordMatches = loginForm.password === account.password;
    if (!emailMatches || !passwordMatches) {
      setLoginError("E-mailadres of wachtwoord is onjuist.");
      return;
    }
    setIsLoggedIn(true);
    setLoginForm({ email: "", password: "" });
    setLoginError("");
    setLoginTouched(false);
  }
  function logout() {
    setGoogleSignup(false);
    setIsLoggedIn(false);
    setLoginForm({ email: "", password: "" });
  }

  // Demo-only helper: instantly signs in with a sample account so the
  // logged-in state of the app can be previewed without the full
  // registration + iDEAL verification flow.
  function simulateLogin() {
    const demoAccount = {
      firstName: "Eva",
      lastName: "de Vries",
      street: "Coolsingel",
      houseNumber: "40",
      postcode: "3011 AD",
      city: "Rotterdam",
      email: "eva.devries@voorbeeld.nl",
      phone: "0612345678",
      password: "Demo#2026",
      iban: generateIBAN("ING"),
      ibanVerified: true,
      verifiedBank: "ING",
    };
    setAccount(demoAccount);
    setIsLoggedIn(true);
    setLoginForm({ email: "", password: "" });
    setLoginError("");
    setLoginTouched(false);
  }

  function openLogin() {
    setAuthIntent("login");
    setLoginError("");
    setLoginTouched(false);
    setForgotMode(false);
    setForgotSent(false);
    setView("register");
  }
  function openSignup() {
    setAuthIntent("signup");
    setRegisterStage("form");
    setForgotMode(false);
    setForgotSent(false);
    setView("register");
  }
  function openForgotPassword() {
    setForgotEmail(loginForm.email);
    setForgotSent(false);
    setForgotMode(true);
  }
  function backToLogin() {
    setForgotMode(false);
    setForgotSent(false);
  }
  function sendLoginLink() {
    if (!isValidEmail(forgotEmail)) return;
    setForgotSent(true);
  }

  function goMap() {
    setSelectedPin(null);
    setSheetStage("details");
    setUnlockCode(null);
    setView("map");
  }

  const availablePins = filteredPins.filter((p) => !p.busy);
  const nearestInfo = userPos && availablePins.length
    ? availablePins.map((p) => ({ pin: p, d: distanceMeters(userPos, p.position) })).sort((a, b) => a.d - b.d)[0]
    : null;
  const nearbyCount = userPos ? availablePins.filter((p) => distanceMeters(userPos, p.position) <= NEARBY_RADIUS).length : 0;

  return (
    <div style={{ ...body, background: C.paper, color: C.ink, minHeight: "100vh" }} className="flex flex-col">
      <style>{GLOBAL_STYLE}</style>

      {/* ---------------- Header ---------------- */}
      <header className="sticky top-0 z-30" style={{ background: `${C.paper}F5`, backdropFilter: "blur(6px)", borderBottom: `1px solid ${C.line}` }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <button onClick={goMap} className="flex items-center gap-2">
            <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
              <circle cx="8" cy="20" r="3" fill="none" stroke={C.ink} strokeWidth="2" />
              <circle cx="20" cy="20" r="3" fill="none" stroke={C.ink} strokeWidth="2" />
              <path d="M8 20 L8 10 Q8 6 12 6 L16 6" fill="none" stroke={C.amber} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M8 20 L20 20 L18 10 L10 10" fill="none" stroke={C.ink} strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <span style={{ ...display, fontSize: 22, fontWeight: 600 }}>Rolly</span>
          </button>

          <nav className="hidden sm:flex items-center gap-7 text-sm" style={{ ...body, fontWeight: 500 }}>
            <button onClick={goMap} className="hover:opacity-70 transition-opacity">Kaart</button>
            {isLoggedIn && (
              <button onClick={() => setView("trips")} className="hover:opacity-70 transition-opacity flex items-center gap-1.5">
                Mijn ritten
                {trips.length > 0 && (
                  <span className="rounded-full text-xs px-1.5" style={{ background: C.amber, color: "#fff", ...mono, fontWeight: 600 }}>
                    {trips.length}
                  </span>
                )}
              </button>
            )}
            <button onClick={() => setView("about")} className="hover:opacity-70 transition-opacity">Over Rolly</button>
            {isLoggedIn ? (
              <>
                <button onClick={() => setView("register")} className="hover:opacity-70 transition-opacity flex items-center gap-1.5">
                  Mijn account <Check size={14} style={{ color: C.moss }} />
                </button>
                <button onClick={logout} className="hover:opacity-70 transition-opacity flex items-center gap-1.5" style={{ color: C.rust }}>
                  <LogOut size={14} /> Uitloggen
                </button>
              </>
            ) : (
              <>
                <button onClick={openLogin} className="hover:opacity-70 transition-opacity flex items-center gap-1.5">
                  <LogIn size={14} /> Inloggen
                </button>
                <button onClick={openSignup} className="hover:opacity-70 transition-opacity">Account aanmaken</button>
              </>
            )}
          </nav>

          <button className="sm:hidden" onClick={() => setNavOpen((v) => !v)} aria-label="Menu">
            {navOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {navOpen && (
          <div className="sm:hidden px-5 pb-4 flex flex-col gap-3" style={{ borderTop: `1px solid ${C.line}` }}>
            <button onClick={() => { goMap(); setNavOpen(false); }} className="text-left py-1">Kaart</button>
            {isLoggedIn && (
              <button onClick={() => { setView("trips"); setNavOpen(false); }} className="text-left py-1">
                Mijn ritten {trips.length > 0 ? `(${trips.length})` : ""}
              </button>
            )}
            <button onClick={() => { setView("about"); setNavOpen(false); }} className="text-left py-1">Over Rolly</button>
            {isLoggedIn ? (
              <>
                <button onClick={() => { setView("register"); setNavOpen(false); }} className="text-left py-1">
                  Mijn account
                </button>
                <button onClick={() => { logout(); setNavOpen(false); }} className="text-left py-1 flex items-center gap-1.5" style={{ color: C.rust }}>
                  <LogOut size={14} /> Uitloggen
                </button>
              </>
            ) : (
              <>
                <button onClick={() => { openLogin(); setNavOpen(false); }} className="text-left py-1 flex items-center gap-1.5">
                  <LogIn size={14} /> Inloggen
                </button>
                <button onClick={() => { openSignup(); setNavOpen(false); }} className="text-left py-1">
                  Account aanmaken
                </button>
              </>
            )}
          </div>
        )}
      </header>

      {/* ---------------- MAP ---------------- */}
      {view === "map" && (
        <div className="relative flex-1" style={{ height: "calc(100vh - 64px)" }}>
          <div className="absolute inset-0" style={{ zIndex: 0 }}>
            <GoogleMapCanvas
              pins={filteredPins}
              onPinClick={openSheet}
              userPos={userPos}
              focus={mapFocus}
              pickMode={pickMode}
              onPickLocation={(pos) => { setPickMode(false); applyTestLocation(pos, true); }}
              userDraggable={locIsTest}
              onUserDrag={(pos) => applyTestLocation(pos, false)}
            />
          </div>

          {/* search bar overlay */}
          <div className="absolute top-4 left-4 right-4 sm:left-8 sm:right-auto sm:w-96 pointer-events-none" style={{ zIndex: 10 }}>
            <div className="flex items-center gap-2 rounded-full px-4 py-3 shadow-sm pointer-events-auto" style={{ background: C.card, border: `1px solid ${C.line}` }}>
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

          {/* age filter — vertical column on the left, out of the way of the pins */}
          <div
            className="absolute left-4 sm:left-8 flex flex-col items-start gap-2 pointer-events-none"
            style={{ top: "50%", transform: "translateY(-50%)", zIndex: 10 }}
          >
            <span
              className="flex items-center justify-center rounded-full shadow-sm pointer-events-auto"
              style={{ width: 30, height: 30, background: C.card, border: `1px solid ${C.line}` }}
            >
              <SlidersHorizontal size={13} style={{ color: C.moss }} />
            </span>
            {[
              { key: "all", label: "Alle leeftijden", icon: null },
              { key: "baby", label: "0–4 jaar", icon: Baby },
              { key: "mid", label: "4–6 jaar", icon: PersonStanding },
              { key: "child", label: "6–10 jaar", icon: Backpack },
            ].map((opt) => {
              const OptIcon = opt.icon;
              return (
                <button
                  key={opt.key}
                  onClick={() => setAgeFilter(opt.key)}
                  className="rounded-full px-3 py-1.5 text-xs font-medium shadow-sm pointer-events-auto whitespace-nowrap flex items-center gap-1.5"
                  style={{
                    background: ageFilter === opt.key ? C.ink : C.card,
                    color: ageFilter === opt.key ? C.paper : C.ink,
                    border: `1px solid ${ageFilter === opt.key ? C.ink : C.line}`,
                  }}
                >
                  {OptIcon && <OptIcon size={12} />}
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* locate-me button — links naast de zoomknoppen (rechtsonder) */}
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

          {/* wagens in de buurt: opent via de teller linksonder */}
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

          {/* melding tijdens "kies op kaart" */}
          {pickMode && (
            <div
              className="absolute left-4 right-4 sm:left-8 sm:right-auto sm:w-96 rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3"
              style={{ bottom: 146, background: C.ink, color: C.paper, zIndex: 12 }}
              role="status"
            >
              <span className="text-sm">Tik op de kaart om je locatie te zetten.</span>
              <button onClick={() => setPickMode(false)} className="text-sm font-semibold underline whitespace-nowrap">Annuleren</button>
            </div>
          )}

          {/* aantal beschikbare wagens — tik voor de dichtstbijzijnde wagen en navigatie */}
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

          {/* bottom sheet */}
          {selectedPin && (
            <>
              <div className="absolute inset-0" style={{ background: `${C.ink}22`, zIndex: 20 }} onClick={closeSheet} />
              <div
                className="absolute left-0 right-0 bottom-0 rounded-t-2xl p-6 max-w-lg mx-auto"
                style={{ background: C.card, border: `1px solid ${C.line}`, borderBottom: "none", zIndex: 21 }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="mx-auto rounded-full" style={{ width: 36, height: 4, background: C.line }} />
                  <button
                    onClick={closeSheet}
                    aria-label="Sluiten en andere wagen kiezen"
                    className="absolute right-4 top-4 flex items-center justify-center rounded-full"
                    style={{ width: 30, height: 30, background: C.paperDeep }}
                  >
                    <X size={16} style={{ color: C.inkSoft }} />
                  </button>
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

                    {account && account.ibanVerified && isLoggedIn ? (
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
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------------- RIDING ---------------- */}
      {view === "riding" && activeRide && (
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
          </div>
        </div>
      )}

      {/* ---------------- PAYMENT (automatische afhandeling) ---------------- */}
      {view === "payment" && activeRide && account && (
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
      )}

      {/* ---------------- RECEIPT ---------------- */}
      {view === "receipt" && lastTrip && (
        <section className="max-w-lg mx-auto px-5 sm:px-8 py-20 text-center w-full">
          <div className="mx-auto mb-6 flex items-center justify-center rounded-full" style={{ width: 56, height: 56, background: C.moss }}>
            <Check size={26} color="#fff" />
          </div>
          <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-2">Bedankt voor je rit!</h2>
          <p className="mb-6" style={{ color: C.inkSoft }}>Automatische incasso gestart — {maskIBAN(lastTrip.iban)}</p>
          <div className="inline-block rounded-full px-5 py-2 mb-8" style={{ ...mono, background: C.card, border: `1px dashed ${C.line}`, letterSpacing: "0.06em" }}>
            {lastTrip.code}
          </div>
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
      )}

      {/* ---------------- TRIPS ---------------- */}
      {view === "trips" && (
        <section className="max-w-3xl mx-auto px-5 sm:px-8 py-14 w-full">
          <button onClick={goMap} className="flex items-center gap-1.5 text-sm mb-8" style={{ color: C.inkSoft }}>
            <ArrowLeft size={15} /> Terug naar de kaart
          </button>
          <Eyebrow>Overzicht</Eyebrow>
          <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-10">Mijn ritten</h2>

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
        </section>
      )}

      {/* ---------------- OVER ROLLY ---------------- */}
      {view === "about" && (
        <section className="max-w-3xl mx-auto px-5 sm:px-8 py-14 w-full">
          <button onClick={goMap} className="flex items-center gap-1.5 text-sm mb-8" style={{ color: C.inkSoft }}>
            <ArrowLeft size={15} /> Terug naar de kaart
          </button>

          <Eyebrow>Over Rolly</Eyebrow>
          <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl sm:text-4xl mb-5">
            Voor ouders die niet altijd een eigen kinderwagen bij de hand willen hebben
          </h2>
          <p className="max-w-xl mb-10" style={{ color: C.inkSoft }}>
            Rolly is een deelmobiliteitsdienst voor kinderwagens, wandelwagens en buggyborden — te
            vinden en te ontgrendelen op de kaart, net zoals je een deelscooter zou gebruiken. Geen
            reservering vooraf, geen eigen wagen aanschaffen: gewoon de dichtstbijzijnde wagen pakken
            wanneer je 'm nodig hebt.
          </p>

          <div className="mb-14">
            <h3 style={{ ...display, fontWeight: 600 }} className="text-2xl mb-6">Voor wie is Rolly bedoeld?</h3>
            <div className="grid sm:grid-cols-2 gap-6">
              {[
                {
                  title: "Ouders en verzorgers, 0–10 jaar",
                  desc: "Van een lichte buggy voor een baby tot een buggybord voor het oudere kind dat af en toe niet meer wil lopen.",
                },
                {
                  title: "Bezoekers en toeristen",
                  desc: "Op stedentrip zonder eigen wagen meegenomen in het vliegtuig of de trein? Pak er onderweg gewoon een.",
                },
                {
                  title: "Opa's, oma's en oppas",
                  desc: "Pas op zonder zelf een wagen in huis te hebben staan — ideaal voor incidentele oppasmomenten.",
                },
                {
                  title: "Iedereen met een kapotte of vergeten wagen",
                  desc: "De eigen wagen kapot, in de garage, of gewoon niet meegenomen? Rolly is de back-up.",
                },
              ].map((c) => (
                <div key={c.title} className="rounded-xl p-5" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                  <div style={{ ...display, fontWeight: 600 }} className="text-lg mb-1.5">{c.title}</div>
                  <div className="text-sm" style={{ color: C.inkSoft }}>{c.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-14">
            <h3 style={{ ...display, fontWeight: 600 }} className="text-2xl mb-6">Wat Rolly wél en niet is</h3>
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="rounded-xl p-5" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                <div className="flex items-center gap-2 mb-3 font-semibold" style={{ color: C.moss }}>
                  <Check size={16} /> Wel
                </div>
                <ul className="space-y-2 text-sm" style={{ color: C.inkSoft }}>
                  <li>Spontaan gebruik zonder reservering vooraf</li>
                  <li>Betalen per rit, automatisch achteraf</li>
                  <li>Wagens passend bij de leeftijd van je kind, van 0 tot 10 jaar</li>
                  <li>Verzekerd, onderhouden en schoongemaakt</li>
                </ul>
              </div>
              <div className="rounded-xl p-5" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                <div className="flex items-center gap-2 mb-3 font-semibold" style={{ color: C.rust }}>
                  <X size={16} /> Niet
                </div>
                <ul className="space-y-2 text-sm" style={{ color: C.inkSoft }}>
                  <li>Geen langdurige verhuur voor weken of maanden</li>
                  <li>Geen vaste, gereserveerde wagen die op je wacht</li>
                  <li>Geen vervanging voor een eigen wagen bij dagelijks, intensief gebruik</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-6 sm:p-8 text-center" style={{ background: C.paperDeep }}>
            <div style={{ ...display, fontWeight: 600 }} className="text-xl mb-2">Klaar om het te proberen?</div>
            <p className="text-sm mb-6 max-w-md mx-auto" style={{ color: C.inkSoft }}>
              Bekijk welke wagens er nu in de buurt beschikbaar zijn.
            </p>
            <button onClick={goMap} className="rounded-full px-6 py-3 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
              Bekijk de kaart
            </button>
          </div>
        </section>
      )}

      {/* ---------------- REGISTER / ACCOUNT ---------------- */}
      {view === "register" && (() => {
        const showLoginForm = !isLoggedIn && (!!account || authIntent === "login");
        return (
        <section className="max-w-2xl mx-auto px-5 sm:px-8 py-14 w-full">
          <button onClick={goMap} className="flex items-center gap-1.5 text-sm mb-8" style={{ color: C.inkSoft }}>
            <ArrowLeft size={15} /> Terug naar de kaart
          </button>
          <Eyebrow>Account</Eyebrow>
          <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-3">
            {account && isLoggedIn
              ? "Jouw gegevens"
              : showLoginForm
              ? "Inloggen"
              : registerStage === "verify"
              ? "Verifieer via iDEAL"
              : "Account aanmaken"}
          </h2>
          {!showLoginForm && !account && registerStage === "form" && (
            <p className="mb-10 max-w-lg" style={{ color: C.inkSoft }}>
              Leg je NAW-gegevens en een wachtwoord eenmalig vast. In de volgende stap verifiëren we
              je rekening via iDEAL.
            </p>
          )}
          {!showLoginForm && !account && registerStage === "verify" && (
            <p className="mb-10 max-w-lg" style={{ color: C.inkSoft }}>
              Met een verificatiebetaling van €0,01 via iDEAL herkennen we automatisch de IBAN van je
              gekozen bank en stellen we automatische incasso in voor toekomstige ritten. Dit bedrag
              krijg je direct terug.
            </p>
          )}
          {showLoginForm && !forgotMode && (
            <p className="mb-10 max-w-lg" style={{ color: C.inkSoft }}>
              {account
                ? "Log in met het e-mailadres en wachtwoord waarmee je bent geregistreerd."
                : "Log in met je e-mailadres en wachtwoord, of maak hieronder een nieuw account aan."}
            </p>
          )}

          {account && isLoggedIn ? (
            <div className="rounded-2xl p-6" style={{ background: C.card, border: `1px solid ${C.line}` }}>
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center rounded-full flex-shrink-0" style={{ width: 40, height: 40, background: C.paperDeep }}>
                  <UserRound size={19} style={{ color: C.moss }} />
                </div>
                <div className="min-w-0">
                  <div style={{ ...display, fontWeight: 600 }} className="text-lg truncate">{account.firstName} {account.lastName}</div>
                  <div className="text-sm truncate" style={{ color: C.inkSoft }}>{account.email}</div>
                </div>
              </div>
              <div className="space-y-2.5 text-sm pt-5" style={{ borderTop: `1px solid ${C.lineLight}` }}>
                <Row label="Adres" value={`${account.street} ${account.houseNumber}`} />
                <Row label="Postcode / plaats" value={`${account.postcode} ${account.city}`} />
                <Row label="Telefoon" value={account.phone} />
                <Row label="IBAN" value={maskIBAN(account.iban)} />
              </div>
              <div className="flex items-center gap-2 mt-5 pt-5 text-sm" style={{ borderTop: `1px solid ${C.lineLight}`, color: C.moss }}>
                <ShieldCheck size={16} /> Automatische incasso actief — geverifieerd via {account.verifiedBank}
              </div>
              <p className="text-xs mt-3" style={{ color: C.inkSoft }}>
                Een bevestiging van je wachtwoord is verzonden naar {account.email}.
              </p>
              <button onClick={editAccount} className="w-full mt-5 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2.5 text-sm font-semibold" style={{ border: `1px solid ${C.line}` }}>
                <Pencil size={13} /> Bewerken
              </button>
            </div>
          ) : showLoginForm ? (
            forgotMode ? (
              <div className="max-w-sm space-y-4">
                {!forgotSent ? (
                  <>
                    <p className="text-sm" style={{ color: C.inkSoft }}>
                      Vul je e-mailadres in en we sturen je een eenmalige inloglink waarmee je zonder
                      wachtwoord kunt inloggen.
                    </p>
                    <div className="block text-sm">
                      <span className="block mb-1.5 font-medium">E-mailadres</span>
                      <input
                        type="email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="naam@voorbeeld.nl"
                        className="w-full rounded-lg px-3 py-2.5 text-sm"
                        style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={backToLogin}
                        className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
                        style={{ border: `1px solid ${C.line}`, color: C.ink }}
                      >
                        <ArrowLeft size={15} /> Terug
                      </button>
                      <button
                        onClick={sendLoginLink}
                        disabled={!isValidEmail(forgotEmail)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity"
                        style={{ background: C.ink, color: C.paper, opacity: isValidEmail(forgotEmail) ? 1 : 0.4 }}
                      >
                        <Mail size={15} /> Verstuur inloglink
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: C.paperDeep }}>
                      <Mail size={18} style={{ color: C.moss }} />
                      <div className="text-sm">
                        <div className="font-medium">Inloglink verstuurd</div>
                        <div style={{ color: C.inkSoft }}>Check je inbox op {forgotEmail}.</div>
                      </div>
                    </div>
                    <button
                      onClick={backToLogin}
                      className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
                      style={{ border: `1px solid ${C.line}`, color: C.ink }}
                    >
                      <ArrowLeft size={15} /> Terug naar inloggen
                    </button>
                  </>
                )}
              </div>
            ) : (
            <div className="max-w-sm space-y-4">
              <TextField
                label="E-mailadres"
                type="email"
                value={loginForm.email}
                onChange={(v) => updateLogin("email", v)}
                touched={loginTouched}
                valid={isValidEmail(loginForm.email)}
                placeholder="naam@voorbeeld.nl"
                error="Vul een geldig e-mailadres in."
              />
              <div>
                <TextField
                  label="Wachtwoord"
                  type="password"
                  value={loginForm.password}
                  onChange={(v) => updateLogin("password", v)}
                  touched={loginTouched}
                  valid={loginForm.password.trim().length > 0}
                  placeholder="••••••••"
                  error="Vul je wachtwoord in."
                />
                <button onClick={openForgotPassword} className="text-xs font-medium underline mt-1.5" style={{ color: C.inkSoft }}>
                  Wachtwoord vergeten?
                </button>
              </div>
              {loginError && <p className="text-sm" style={{ color: C.rust }}>{loginError}</p>}
              <button
                onClick={attemptLogin}
                className="inline-flex items-center gap-1.5 rounded-full px-6 py-3 text-sm font-semibold"
                style={{ background: C.ink, color: C.paper }}
              >
                <LogIn size={15} /> Inloggen
              </button>
              <div className="flex items-center gap-3 pt-1" style={{ color: C.inkSoft }}>
                <div className="flex-1 h-px" style={{ background: C.line }} />
                <span className="text-xs">of</span>
                <div className="flex-1 h-px" style={{ background: C.line }} />
              </div>
              <GoogleButton onCredential={handleGoogleCredential} label="signin_with" />
              {!account && (
                <p className="text-sm pt-2" style={{ color: C.inkSoft }}>
                  Nog geen account?{" "}
                  <button onClick={openSignup} className="font-semibold underline" style={{ color: C.ink }}>
                    Account aanmaken
                  </button>
                </p>
              )}
              <div className="pt-4 mt-2" style={{ borderTop: `1px dashed ${C.line}` }}>
                <button
                  onClick={simulateLogin}
                  className="text-xs font-medium underline"
                  style={{ color: C.inkSoft }}
                >
                  Demo: bekijk de app alsof je al bent ingelogd
                </button>
              </div>
            </div>
            )
          ) : registerStage === "verify" ? (
            <div className="max-w-md">
              <div className="rounded-xl p-4 mb-6 flex items-center gap-3" style={{ background: C.paperDeep }}>
                <CreditCard size={18} style={{ color: C.moss }} />
                <div className="text-sm">
                  <div className="font-medium">{pendingAccount?.firstName} {pendingAccount?.lastName}</div>
                  <div style={{ color: C.inkSoft }}>IBAN wordt herkend zodra je hieronder je bank kiest en betaalt</div>
                </div>
              </div>

              <p className="text-sm mb-3 font-medium">Kies je bank</p>
              <div className="grid grid-cols-2 gap-2.5 mb-6">
                {IDEAL_BANKS.map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setVerifyBank(bank)}
                    className="rounded-lg py-2.5 px-3 text-sm text-left"
                    style={{
                      border: `1px solid ${verifyBank === bank ? C.ink : C.line}`,
                      background: verifyBank === bank ? C.ink : C.card,
                      color: verifyBank === bank ? C.paper : C.ink,
                    }}
                  >
                    {bank}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={backToForm}
                  disabled={verifyStatus === "processing"}
                  className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
                  style={{ border: `1px solid ${C.line}`, color: C.ink }}
                >
                  <ArrowLeft size={15} /> Terug
                </button>
                <button
                  onClick={confirmVerification}
                  disabled={!verifyBank || verifyStatus === "processing"}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity"
                  style={{ background: C.amber, color: "#fff", opacity: !verifyBank || verifyStatus === "processing" ? 0.6 : 1 }}
                >
                  {verifyStatus === "processing" ? (
                    <><Loader2 size={15} className="animate-spin" /> Verifiëren…</>
                  ) : (
                    <><ShieldCheck size={15} /> Verifieer €0,01</>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-8 max-w-md">
              {googleSignup ? (
                <div className="rounded-xl p-4 text-sm" style={{ background: C.paperDeep }}>
                  Je bent met Google ingelogd als <strong>{accountForm.email}</strong>. Vul hieronder je adres en
                  telefoonnummer aan; een wachtwoord is niet nodig.
                </div>
              ) : (
                <div>
                  <GoogleButton onCredential={handleGoogleCredential} label="signup_with" />
                  <div className="flex items-center gap-3 mt-4" style={{ color: C.inkSoft }}>
                    <div className="flex-1 h-px" style={{ background: C.line }} />
                    <span className="text-xs">of vul zelf in</span>
                    <div className="flex-1 h-px" style={{ background: C.line }} />
                  </div>
                </div>
              )}
              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">Persoonsgegevens</div>
                <div className="grid sm:grid-cols-2 gap-4 mb-4">
                  <TextField label="Voornaam" value={accountForm.firstName} onChange={(v) => updateAccount("firstName", v)} touched={accountTouched} valid={!!accountForm.firstName.trim()} />
                  <TextField label="Achternaam" value={accountForm.lastName} onChange={(v) => updateAccount("lastName", v)} touched={accountTouched} valid={!!accountForm.lastName.trim()} />
                </div>
                <TextField label="Telefoonnummer" type="tel" value={accountForm.phone} onChange={(v) => updateAccount("phone", v)} touched={accountTouched} valid={isValidPhone(accountForm.phone)} placeholder="06 12345678" error="Vul een geldig Nederlands telefoonnummer in." />
              </div>
              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">Adresgegevens</div>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="col-span-2">
                    <TextField label="Straat" value={accountForm.street} onChange={(v) => updateAccount("street", v)} touched={accountTouched} valid={!!accountForm.street.trim()} />
                  </div>
                  <TextField label="Huisnr." value={accountForm.houseNumber} onChange={(v) => updateAccount("houseNumber", v)} touched={accountTouched} valid={!!accountForm.houseNumber.trim()} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <TextField label="Postcode" value={accountForm.postcode} onChange={(v) => updateAccount("postcode", v)} touched={accountTouched} valid={isValidPostcode(accountForm.postcode)} placeholder="1234 AB" error="Gebruik het formaat 1234 AB." />
                  <TextField label="Woonplaats" value={accountForm.city} onChange={(v) => updateAccount("city", v)} touched={accountTouched} valid={!!accountForm.city.trim()} />
                </div>
                {addressStatus === "loading" && (
                  <p className="text-xs mt-2 flex items-center gap-1.5" style={{ color: C.inkSoft }}>
                    <Loader2 size={12} className="animate-spin" /> Straat en woonplaats opzoeken…
                  </p>
                )}
                {addressStatus === "done" && (
                  <p className="text-xs mt-2" style={{ color: C.moss }}>Straat en woonplaats automatisch ingevuld op basis van je postcode en huisnummer.</p>
                )}
                {addressStatus === "error" && (
                  <p className="text-xs mt-2" style={{ color: C.rust }}>Kon geen adres vinden — vul straat en woonplaats zelf in.</p>
                )}
              </div>
              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">Contactgegevens</div>
                <div className="space-y-4">
                  <TextField label="E-mailadres" type="email" value={accountForm.email} onChange={(v) => updateAccount("email", v)} touched={accountTouched} valid={isValidEmail(accountForm.email)} placeholder="naam@voorbeeld.nl" error="Vul een geldig e-mailadres in." />
                  {!googleSignup && (<div>
                    <TextField
                      label="Wachtwoord"
                      type="password"
                      value={accountForm.password}
                      onChange={(v) => updateAccount("password", v)}
                      touched={accountTouched}
                      valid={isValidPassword(accountForm.password)}
                      placeholder="Minimaal 8 tekens, met een speciaal teken"
                      error="Gebruik minimaal 8 tekens, met minstens één speciaal teken (bijv. ! ? # @)."
                    />
                    <p className="text-xs mt-2" style={{ color: C.inkSoft }}>
                      Een bevestiging hiervan sturen we na registratie naar het e-mailadres hierboven.
                    </p>
                  </div>)}
                </div>
              </div>
              <div>
                <button onClick={proceedToVerify} className="inline-flex items-center gap-1.5 rounded-full px-6 py-3 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
                  Doorgaan naar verificatie <ArrowRight size={15} />
                </button>
                <p className="text-xs mt-3 max-w-sm" style={{ color: C.inkSoft }}>
                  In de volgende stap verifiëren we je rekening met een terugbetaalde €0,01-betaling
                  via iDEAL. Daarbij herkennen we automatisch je IBAN bij de bank die je kiest, en
                  stellen we een machtiging in voor automatische incasso van toekomstige ritten.
                </p>
                <p className="text-sm mt-4" style={{ color: C.inkSoft }}>
                  Al een account?{" "}
                  <button onClick={openLogin} className="font-semibold underline" style={{ color: C.ink }}>
                    Inloggen
                  </button>
                </p>
              </div>
            </div>
          )}
        </section>
        );
      })()}
    </div>
  );
}
