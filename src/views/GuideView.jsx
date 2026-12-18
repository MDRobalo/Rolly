import { ArrowLeft, UserPlus, MapPin, Clock, Unlock, Route, Camera, CreditCard, LifeBuoy } from "lucide-react";
import { Eyebrow } from "../components/ui.jsx";
import { TYPES } from "../lib/constants.js";
import { RESERVE_SECONDS } from "../lib/pricing.js";
import { C, display, mono } from "../lib/theme.js";

const eur = (n) => `€${n.toFixed(2).replace(".", ",")}`;

const STEPS = [
  { icon: UserPlus, title: "Maak een account en verifieer je bank", text: "Maak een account aan of log in met Google. Met een verificatiebetaling van €0,01 via iDEAL herkennen we je IBAN en stellen we automatische incasso in. Dat bedrag krijg je terug." },
  { icon: MapPin, title: "Zoek een wagen op de kaart", text: "Elke pin is een wagen. Zoek een adres in de zoekbalk of tik op het locatie-icoon om naar jezelf te springen. Met de filterknop links van de zoekbalk kies je de leeftijd van je kind. Tik op een pin voor het adres, de afstand en de route." },
  { icon: Clock, title: "Reserveer (optioneel)", text: `Wil je zeker zijn van je wagen, reserveer hem dan. Dat is gratis en je houdt hem ${RESERVE_SECONDS / 60} minuten vast. Een aftelbalk bovenaan de kaart laat zien hoe lang nog, met een knop om ernaartoe te navigeren.` },
  { icon: Unlock, title: "Ontgrendel met een code", text: "Sta je bij de wagen? Tik op “Ontgrendel deze wagen”. Je krijgt een code van 6 cijfers, die 2 minuten geldig is. Toets die in op het slot. Werkt het niet, vraag dan een nieuwe code aan." },
  { icon: Route, title: "Rij", text: "Tik op “Slot is open, start de rit” zodra het slot open is. De teller loopt: je betaalt de ontgrendelkosten plus een tarief per minuut." },
  { icon: Camera, title: "Zet de wagen neer en maak een foto", text: "Tik op “Rit beëindigen” en maak een foto van de geparkeerde wagen. Zonder foto kun je de rit niet afronden. Zo zien we dat de wagen netjes staat." },
  { icon: CreditCard, title: "Betaal automatisch", text: "De kosten worden automatisch van je rekening geïncasseerd. Je ziet een bonnetje en vindt de rit terug onder “Mijn ritten”." },
];

const FAQ = [
  ["De code werkt niet. Wat nu?", "Controleer of je alle 6 cijfers hebt ingetoetst. Een code is 2 minuten geldig, dus vraag zo nodig een nieuwe aan. Lukt het nog niet, kies dan een andere wagen of doe een melding via “Hulp nodig”."],
  ["Wat doe ik bij schade of een vieze wagen?", "Gebruik “Hulp nodig of iets melden” in het wagenvenster of tijdens de rit. Kies de soort melding, beschrijf kort wat er is en voeg eventueel een foto toe. Je melding wordt aan je account gekoppeld."],
  ["Wat kost een rit?", "Je betaalt de ontgrendelkosten plus een bedrag per minuut. Per begonnen minuut wordt afgerond; de minimale rit is één minuut. Bij elke wagen zie je voorbeeldkosten voordat je ontgrendelt."],
  ["Kan ik een reservering annuleren?", "Ja, altijd en kosteloos: tik op “Annuleren” in de reserveringsbalk of in het wagenvenster. Na het verstrijken van de tijd vervalt hij vanzelf."],
  ["Ik wil mijn locatie niet delen. Kan ik de app toch proberen?", "Ja. Kies “Gebruik testlocatie” bij het locatie-icoon, of zet zelf een punt op de kaart. Je ziet dan wagens en afstanden vanaf die plek."],
  ["Hoe verwijder ik mijn account?", "Ga naar Profiel → Instellingen → Account verwijderen. Je account, ritten, meldingen en foto's worden dan definitief gewist."],
];

export function GuideView({ goMap, setView, isLoggedIn }) {
  return (
    <section className="max-w-3xl mx-auto px-5 sm:px-8 py-10 w-full" data-testid="guide-page">
      <button
        onClick={isLoggedIn ? () => setView("profile") : goMap}
        className="flex items-center gap-1.5 text-sm mb-8"
        style={{ color: C.inkSoft }}
      >
        <ArrowLeft size={15} /> {isLoggedIn ? "Terug naar profiel" : "Terug naar de kaart"}
      </button>

      <Eyebrow>Handleiding</Eyebrow>
      <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl sm:text-4xl mb-4">Zo werkt Rolly</h2>
      <p className="max-w-xl mb-10" style={{ color: C.inkSoft }}>
        Van een wagen vinden tot afrekenen in zeven stappen. De app staat nu in demo-modus: kaart, code en betaling zijn nagebootst.
      </p>

      <ol className="space-y-4 mb-14">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={s.title} className="rounded-2xl p-5 flex gap-4" style={{ background: C.card, border: `1px solid ${C.line}` }} data-testid="guide-step">
              <div className="shrink-0 flex flex-col items-center gap-2">
                <span style={{ ...mono, fontSize: 13, color: C.amberDark }}>{String(i + 1).padStart(2, "0")}</span>
                <Icon size={20} style={{ color: C.moss }} />
              </div>
              <div className="min-w-0">
                <h3 style={{ ...display, fontWeight: 600 }} className="text-lg mb-1">{s.title}</h3>
                <p className="text-sm" style={{ color: C.inkSoft }}>{s.text}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <h3 style={{ ...display, fontWeight: 600 }} className="text-2xl mb-5">Tarieven</h3>
      <div className="rounded-2xl overflow-hidden mb-3" style={{ background: C.card, border: `1px solid ${C.line}` }}>
        <table className="w-full text-sm" data-testid="guide-tariffs">
          <thead>
            <tr style={{ background: C.paperDeep, textAlign: "left" }}>
              <th className="px-4 py-3 font-medium">Wagen</th>
              <th className="px-4 py-3 font-medium">Leeftijd</th>
              <th className="px-4 py-3 font-medium">Ontgrendelen</th>
              <th className="px-4 py-3 font-medium">Per minuut</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(TYPES).map(([key, t]) => (
              <tr key={key} style={{ borderTop: `1px solid ${C.lineLight}` }}>
                <td className="px-4 py-3 font-medium">{t.name}</td>
                <td className="px-4 py-3" style={{ color: C.inkSoft }}>{t.age}</td>
                <td className="px-4 py-3" style={mono}>{eur(t.unlock)}</td>
                <td className="px-4 py-3" style={mono}>{eur(t.perMin)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs mb-14" style={{ color: C.inkSoft }}>Prototypetarieven. Afgerond per begonnen minuut, met een minimum van één minuut.</p>

      <h3 style={{ ...display, fontWeight: 600 }} className="text-2xl mb-5">Veelgestelde vragen</h3>
      <div className="space-y-2.5 mb-10">
        {FAQ.map(([q, a]) => (
          <details key={q} className="rounded-xl px-5 py-4" style={{ background: C.card, border: `1px solid ${C.line}` }} data-testid="guide-faq">
            <summary className="cursor-pointer font-medium">{q}</summary>
            <p className="text-sm mt-2.5" style={{ color: C.inkSoft }}>{a}</p>
          </details>
        ))}
      </div>

      <div className="flex items-start gap-3 rounded-xl px-5 py-4 text-sm" style={{ background: C.paperDeep }}>
        <LifeBuoy size={18} className="shrink-0 mt-0.5" style={{ color: C.moss }} />
        <span style={{ color: C.inkSoft }}>Kom je er niet uit? Open een wagen op de kaart en tik op “Hulp nodig of iets melden”.</span>
      </div>
    </section>
  );
}
