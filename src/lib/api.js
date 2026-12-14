import { GOOGLE_MAPS_API_KEY, MAP_CENTER } from "./constants.js";
import { distanceMeters } from "./geo.js";

// Alleen voor de prototype: decodeert het ID-token in de browser, zonder
// handtekening te controleren. Een echte backend moet het token verifiëren.
export function decodeJwt(token) {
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

// Real address lookup via PDOK Locatieserver — a free, keyless Dutch
// government API (Kadaster) that resolves postcode + huisnummer to the
// official straatnaam and woonplaats.
export async function fetchAddress(postcode, houseNumber) {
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
export async function reverseGeocode(lat, lng) {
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
export async function pdokQuery(q, extraFq) {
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
export async function searchPdok(q) {
  const [local, global] = await Promise.allSettled([pdokQuery(q, "&fq=gemeentenaam:Rotterdam"), pdokQuery(q)]);
  if (local.status === "rejected" && global.status === "rejected") throw new Error("PDOK");
  return [...(local.status === "fulfilled" ? local.value : []), ...(global.status === "fulfilled" ? global.value : [])];
}

export async function searchPhoton(q) {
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
export async function searchGoogle(q, token) {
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

export async function searchPlaces(query, token) {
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
