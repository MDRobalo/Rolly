import { Baby, PersonStanding, Backpack } from "lucide-react";

export const TYPES = {
  puck: { name: "Puck", tag: "Lichtgewicht buggy", age: "0–4 jaar", unlock: 1.0, perMin: 0.15, icon: "baby" },
  terrein: { name: "Terrein", tag: "All-terrain wandelwagen", age: "0–4 jaar", unlock: 1.0, perMin: 0.2, icon: "baby" },
  tweeling: { name: "Tweeling", tag: "Duo wandelwagen", age: "0–4 jaar", unlock: 1.5, perMin: 0.25, icon: "baby" },
  compact: { name: "Compact", tag: "Reiswagen", age: "0–3 jaar", unlock: 1.0, perMin: 0.15, icon: "baby" },
  meerijder: { name: "Meerijder", tag: "Buggybord", age: "4–10 jaar", unlock: 0.5, perMin: 0.1, icon: "child" },
};

export const PIN_ICONS = { baby: Baby, mid: PersonStanding, child: Backpack };

// Leeftijdsbanden voor het kaartfilter. Een wagen valt in een band zodra
// zijn eigen leeftijdsbereik die band raakt (bijv. de Meerijder, 4–10 jaar,
// valt zowel onder "4–6 jaar" als "6–10 jaar").
export const AGE_BANDS = { baby: [0, 4], mid: [4, 6], child: [6, 10] };

export function ageOverlapsBand(typeAge, bandKey) {
  const [min, max] = typeAge.replace(" jaar", "").split("–").map((x) => parseInt(x, 10));
  const [bMin, bMax] = AGE_BANDS[bandKey];
  return min <= bMax && max >= bMin;
}

// ---- Google Maps configuratie -----------------------------------------
// Vul hier je eigen Google Maps JavaScript API key in (aan te maken via
// console.cloud.google.com, met facturering ingeschakeld en de "Maps
// JavaScript API" geactiveerd). Zonder sleutel valt de app automatisch
// terug op de zelfgetekende kaart.
export const GOOGLE_MAPS_API_KEY = (import.meta.env && import.meta.env.VITE_GOOGLE_MAPS_API_KEY) || "";

// ---- Google-login configuratie ----------------------------------------
// Maak in console.cloud.google.com een OAuth 2.0 Client ID (type "Web
// application") aan en zet bij "Authorized JavaScript origins" het adres
// waarop de app draait. Zet de Client ID in .env als VITE_GOOGLE_CLIENT_ID.
// Zonder Client ID is de Google-knop uitgeschakeld.
export const GOOGLE_CLIENT_ID = (import.meta.env && import.meta.env.VITE_GOOGLE_CLIENT_ID) || "";

export const MAP_CENTER = { lat: 51.9230, lng: 4.4800 }; // Rotterdam centrum (Binnenrotte/Markthal) — vervang door de echte servicelocatie

export const NEARBY_RADIUS = 1500; // meters: wagens binnen deze afstand tellen als "in de buurt"

export const MAP_STYLE = [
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

export const PINS = [
  { id: "p1", type: "puck", top: "27%", left: "33%", distance: 80, position: { lat: 51.9244, lng: 4.4779 } },
  { id: "p2", type: "terrein", top: "58%", left: "64%", distance: 210, position: { lat: 51.9211, lng: 4.4839 } },
  { id: "p3", type: "compact", top: "42%", left: "80%", distance: 340, position: { lat: 51.9227, lng: 4.4872 } },
  { id: "p4", type: "meerijder", top: "70%", left: "20%", distance: 260, position: { lat: 51.92, lng: 4.4752 } },
  { id: "p5", type: "tweeling", top: "16%", left: "68%", distance: 420, position: { lat: 51.9261, lng: 4.4846 } },
  { id: "p6", type: "puck", top: "77%", left: "48%", distance: 190, position: { lat: 51.9194, lng: 4.4804 } },
  { id: "p7", type: "terrein", top: "35%", left: "52%", distance: 130, busy: true, position: { lat: 51.9235, lng: 4.4809 } },
];

export const IDEAL_BANKS = ["ABN AMRO", "ING", "Rabobank", "Bunq", "SNS", "Knab", "ASN Bank", "Triodos Bank"];

// Simulates the iDEAL bank code per bank, used to generate a realistic IBAN
// once the customer verifies via that bank — in a real integration this
// value comes back from the payment provider after a successful payment.
export const BANK_CODES = {
  "ABN AMRO": "ABNA", "ING": "INGB", "Rabobank": "RABO", "Bunq": "BUNQ",
  "SNS": "SNSB", "Knab": "KNAB", "ASN Bank": "ASNB", "Triodos Bank": "TRIO",
};
