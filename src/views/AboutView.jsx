import { X, ArrowLeft, Check } from "lucide-react";
import { Eyebrow } from "../components/ui.jsx";
import { C, display } from "../lib/theme.js";

export function AboutView({ goMap, setView }) {
  return (
    <>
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
              <li>Geen wagen die dagen vooraf voor je klaarstaat (reserveren kan hooguit 10 minuten)</li>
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
        <div className="mt-4">
          <button onClick={() => setView("guide")} data-testid="about-guide" className="text-sm underline font-medium" style={{ color: C.ink }}>
            Lees hoe de app werkt
          </button>
        </div>
      </div>
    </section>
    </>
  );
}
