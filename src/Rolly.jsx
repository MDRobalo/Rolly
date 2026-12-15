import { useState, useMemo } from "react";
import {
  Menu, X, Check, ArrowRight, ArrowLeft, ShieldCheck, Truck,
  RefreshCw, Wrench, Users, ChevronRight, Baby, CalendarDays,
  UserRound, Pencil, Lock, Loader2,
} from "lucide-react";

/* ---------------------------------------------------------------
   Rolly — kinderwagen verhuur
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
  rust: "#B85C38",
  line: "#C9D2C2",
  lineLight: "#DCE3D6",
};

const display = { fontFamily: "'Fraunces', serif" };
const body = { fontFamily: "'Public Sans', sans-serif" };
const mono = { fontFamily: "'IBM Plex Mono', monospace" };

const FONT_IMPORT = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
`;

/* ---------------------------------------------------------------
   Data
--------------------------------------------------------------- */
const STROLLERS = [
  {
    id: "puck",
    name: "Puck",
    tag: "Lichtgewicht buggy",
    age: "0–4 jaar",
    seats: 1,
    price: 8,
    features: ["Vouwt in met één hand", "Onder de 7 kg", "Past in de meeste treinbagagerekken"],
  },
  {
    id: "terrein",
    name: "Terrein",
    tag: "All-terrain wandelwagen",
    age: "0–4 jaar",
    seats: 1,
    price: 12,
    features: ["Luchtbanden voor bos, strand en duin", "Verstelbare ligstand", "Regenscherm inbegrepen"],
  },
  {
    id: "tweeling",
    name: "Tweeling",
    tag: "Duo wandelwagen",
    age: "0–4 jaar",
    seats: 2,
    price: 16,
    features: ["Naast of achter elkaar te zetten", "Twee onafhankelijke ligstanden", "Breedte past door standaard deuren"],
  },
  {
    id: "compact",
    name: "Compact",
    tag: "Reiswagen",
    age: "0–3 jaar",
    seats: 1,
    price: 9,
    features: ["Handbagageformaat", "Vouwt op met één klik", "Inclusief reishoes"],
  },
  {
    id: "meerijder",
    name: "Meerijder",
    tag: "Buggybord",
    age: "4–10 jaar",
    seats: 1,
    price: 5,
    features: ["Klikt aan de meeste wandelwagens", "Uitklapbaar zitje voor lange dagen", "Max. belasting 25 kg"],
  },
];

const IDEAL_BANKS = ["ABN AMRO", "ING", "Rabobank", "Bunq", "SNS", "Knab", "ASN Bank", "Triodos Bank"];

/* ---------------------------------------------------------------
   Small building blocks
--------------------------------------------------------------- */
function TrackDivider({ tone = C.line }) {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <span style={{ width: 6, height: 6, borderRadius: 999, background: tone }} />
      <span style={{ flex: 1, height: 0, borderTop: `2px dashed ${tone}` }} />
      <span style={{ width: 6, height: 6, borderRadius: 999, background: tone }} />
    </div>
  );
}

function Eyebrow({ children }) {
  return (
    <div
      className="uppercase tracking-widest text-xs mb-3"
      style={{ ...mono, color: C.moss, letterSpacing: "0.14em" }}
    >
      {children}
    </div>
  );
}

function Badge({ icon: Icon, children }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm"
      style={{ ...body, background: C.card, border: `1px solid ${C.line}`, color: C.ink }}
    >
      <Icon size={14} style={{ color: C.moss }} />
      {children}
    </span>
  );
}

function StepTrack({ current, steps }) {
  return (
    <div className="flex items-center w-full mb-8" aria-label="Boekingsstappen">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <div key={label} className="flex items-center" style={{ flex: i === steps.length - 1 ? "0 0 auto" : 1 }}>
            <div className="flex flex-col items-center" style={{ minWidth: 64 }}>
              <div
                className="flex items-center justify-center rounded-full text-sm font-semibold"
                style={{
                  width: 32,
                  height: 32,
                  background: done || active ? C.amber : C.card,
                  border: `2px solid ${done || active ? C.amber : C.line}`,
                  color: done || active ? "#fff" : C.inkSoft,
                  ...mono,
                }}
              >
                {done ? <Check size={16} /> : n}
              </div>
              <span
                className="mt-2 text-xs text-center"
                style={{ ...mono, color: active ? C.ink : C.inkSoft, fontWeight: active ? 600 : 400 }}
              >
                {label}
              </span>
            </div>
            {i !== steps.length - 1 && (
              <div className="flex-1 -mt-5" style={{ borderTop: `2px dashed ${done ? C.amber : C.line}` }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------
   Main app
--------------------------------------------------------------- */
export default function Rolly() {
  const [view, setView] = useState("home"); // home | reserve | booking | confirmation | reservations | register
  const [bookingFrom, setBookingFrom] = useState("home"); // waar "terug" heen gaat
  const [pickAge, setPickAge] = useState(""); // leeftijd van het kind op de pagina Reserveren
  const [navOpen, setNavOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [step, setStep] = useState(1);
  const [reservations, setReservations] = useState([]);
  const [lastReservation, setLastReservation] = useState(null);

  const [account, setAccount] = useState(null);
  const [accountForm, setAccountForm] = useState({
    firstName: "",
    lastName: "",
    street: "",
    houseNumber: "",
    postcode: "",
    city: "",
    email: "",
    phone: "",
  });
  const [accountTouched, setAccountTouched] = useState(false);

  const [form, setForm] = useState({
    start: "",
    end: "",
    childAge: "",
    childCount: 1,
    name: "",
    email: "",
    phone: "",
    delivery: "ophalen",
    address: "",
  });
  const [selectedBank, setSelectedBank] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState("idle"); // idle | processing

  const stroller = STROLLERS.find((s) => s.id === selectedId) || null;

  // When logged in, the "Gegevens" step is skipped entirely.
  const bookingSteps = account
    ? ["periode", "kind", "overzicht", "betalen"]
    : ["periode", "kind", "gegevens", "overzicht", "betalen"];
  const stepLabels = account
    ? ["Periode", "Kind", "Overzicht", "Betalen"]
    : ["Periode", "Kind", "Gegevens", "Overzicht", "Betalen"];
  const stepKey = bookingSteps[step - 1];

  const customerName = account ? `${account.firstName} ${account.lastName}` : form.name;
  const customerEmail = account ? account.email : form.email;
  const customerPhone = account ? account.phone : form.phone;
  const deliveryAddress =
    account && form.delivery === "bezorgen"
      ? `${account.street} ${account.houseNumber}, ${account.postcode} ${account.city}`
      : form.address;

  const nights = useMemo(() => {
    if (!form.start || !form.end) return 0;
    const a = new Date(form.start);
    const b = new Date(form.end);
    const diff = Math.round((b - a) / 86400000);
    return diff > 0 ? diff : 0;
  }, [form.start, form.end]);

  const total = stroller ? nights * stroller.price : 0;

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function startBooking(id, from = "home") {
    setBookingFrom(from);
    setSelectedId(id);
    setStep(1);
    setSelectedBank(null);
    setPaymentStatus("idle");
    setForm({
      start: "",
      end: "",
      childAge: from === "reserve" ? pickAge : "",
      childCount: 1,
      name: account ? `${account.firstName} ${account.lastName}` : "",
      email: account ? account.email : "",
      phone: account ? account.phone : "",
      delivery: "ophalen",
      address: "",
    });
    setView("booking");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goHome() {
    setView("home");
    setSelectedId(null);
  }

  function goReserve() {
    setView("reserve");
    setSelectedId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const stepValid = {
    periode: nights > 0,
    kind: form.childAge !== "" && Number(form.childAge) >= 0 && isAgeSuitable(stroller, form.childAge),
    gegevens: form.name.trim() && isValidEmail(form.email) && isValidPhone(form.phone) && (form.delivery === "ophalen" || form.address.trim()),
    overzicht: true,
    betalen: !!selectedBank,
  }[stepKey];

  const accountValid =
    accountForm.firstName.trim() &&
    accountForm.lastName.trim() &&
    accountForm.street.trim() &&
    accountForm.houseNumber.trim() &&
    isValidPostcode(accountForm.postcode) &&
    accountForm.city.trim() &&
    isValidEmail(accountForm.email) &&
    isValidPhone(accountForm.phone);

  function updateAccount(field, value) {
    setAccountForm((f) => ({ ...f, [field]: value }));
  }

  function submitAccount() {
    setAccountTouched(true);
    if (!accountValid) return;
    setAccount({ ...accountForm });
  }

  function editAccount() {
    setAccount(null);
    setAccountTouched(false);
  }

  function confirmBooking() {
    const code = "RLY-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    const reservation = {
      code,
      strollerId: stroller.id,
      strollerName: stroller.name,
      start: form.start,
      end: form.end,
      nights,
      total,
      childAge: form.childAge,
      name: customerName,
      email: customerEmail,
      phone: customerPhone,
      delivery: form.delivery,
      address: deliveryAddress,
      bank: selectedBank,
      paid: true,
    };
    setReservations((r) => [reservation, ...r]);
    setLastReservation(reservation);
    setPaymentStatus("idle");
    setView("confirmation");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handlePayment() {
    if (!selectedBank || paymentStatus === "processing") return;
    setPaymentStatus("processing");
    setTimeout(() => {
      confirmBooking();
    }, 1400);
  }

  return (
    <div style={{ ...body, background: C.paper, color: C.ink, minHeight: "100vh" }}>
      <style>{FONT_IMPORT}</style>

      {/* ---------------- Header ---------------- */}
      <header
        className="sticky top-0 z-20"
        style={{ background: `${C.paper}F5`, backdropFilter: "blur(6px)", borderBottom: `1px solid ${C.line}` }}
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <button onClick={goHome} className="flex items-center gap-2">
            <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
              <circle cx="8" cy="20" r="3" fill="none" stroke={C.ink} strokeWidth="2" />
              <circle cx="20" cy="20" r="3" fill="none" stroke={C.ink} strokeWidth="2" />
              <path d="M8 20 L8 10 Q8 6 12 6 L16 6" fill="none" stroke={C.amber} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M8 20 L20 20 L18 10 L10 10" fill="none" stroke={C.ink} strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <span style={{ ...display, fontSize: 22, fontWeight: 600 }}>Rolly</span>
          </button>

          <nav className="hidden sm:flex items-center gap-7 text-sm" style={{ ...body, fontWeight: 500 }}>
            <button onClick={goHome} className="hover:opacity-70 transition-opacity" aria-current={view === "home" ? "page" : undefined}>Aanbod</button>
            <button
              onClick={goReserve}
              data-testid="nav-reserve"
              className="hover:opacity-70 transition-opacity"
              aria-current={view === "reserve" || view === "booking" ? "page" : undefined}
              style={view === "reserve" || view === "booking" ? { textDecoration: "underline", textUnderlineOffset: 6, textDecorationColor: C.amber, textDecorationThickness: 2 } : undefined}
            >
              Reserveren
            </button>
            <a href="#hoe" onClick={() => setView("home")} className="hover:opacity-70 transition-opacity">Zo werkt het</a>
            <button onClick={() => setView("register")} className="hover:opacity-70 transition-opacity flex items-center gap-1.5">
              {account ? "Mijn account" : "Account aanmaken"}
              {account && <Check size={14} style={{ color: C.moss }} />}
            </button>
            <button
              onClick={() => setView("reservations")}
              className="hover:opacity-70 transition-opacity flex items-center gap-1.5"
            >
              Mijn reserveringen
              {reservations.length > 0 && (
                <span
                  className="rounded-full text-xs px-1.5"
                  style={{ background: C.amber, color: "#fff", ...mono, fontWeight: 600 }}
                >
                  {reservations.length}
                </span>
              )}
            </button>
          </nav>

          <button className="sm:hidden" onClick={() => setNavOpen((v) => !v)} aria-label="Menu">
            {navOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {navOpen && (
          <div className="sm:hidden px-5 pb-4 flex flex-col gap-3" style={{ borderTop: `1px solid ${C.line}` }}>
            <button onClick={() => { goHome(); setNavOpen(false); }} className="text-left py-1">Aanbod</button>
            <button onClick={() => { goReserve(); setNavOpen(false); }} className="text-left py-1" data-testid="nav-reserve-mobile">Reserveren</button>
            <button onClick={() => { setView("register"); setNavOpen(false); }} className="text-left py-1">
              {account ? "Mijn account" : "Account aanmaken"}
            </button>
            <button onClick={() => { setView("reservations"); setNavOpen(false); }} className="text-left py-1">
              Mijn reserveringen {reservations.length > 0 ? `(${reservations.length})` : ""}
            </button>
          </div>
        )}
      </header>

      {/* ---------------- HOME ---------------- */}
      {view === "home" && (
        <>
          {/* Hero */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-12">
            <Eyebrow>Kinderwagens · 0 tot 10 jaar</Eyebrow>
            <h1
              style={{ ...display, fontWeight: 600, lineHeight: 1.04 }}
              className="text-4xl sm:text-6xl max-w-3xl mb-6"
            >
              Huur een kinderwagen zoals je een fiets huurt.
            </h1>
            <p className="max-w-xl text-lg mb-8" style={{ color: C.inkSoft }}>
              Geen wagen laten stoffen op zolder voor die ene weekendtrip. Reserveer online,
              haal 'm op of laat 'm bezorgen, en breng terug wanneer je klaar bent.
            </p>
            <div className="flex flex-wrap gap-3 mb-10">
              <Badge icon={ShieldCheck}>Verzekerd &amp; schoongemaakt</Badge>
              <Badge icon={Truck}>Bezorging in de stad</Badge>
              <Badge icon={RefreshCw}>Kosteloos wijzigen tot 48u</Badge>
            </div>
            <a
              href="#aanbod"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-transform hover:-translate-y-0.5"
              style={{ background: C.ink, color: C.paper, ...body }}
            >
              Bekijk het aanbod <ArrowRight size={16} />
            </a>
            <div className="mt-14">
              <TrackDivider />
            </div>
          </section>

          {/* Hoe werkt het */}
          <section id="hoe" className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
            <Eyebrow>Zo werkt het</Eyebrow>
            <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-10">
              Vier stappen naar een rijklare wagen
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { n: "01", t: "Kies je wagen", d: "Op leeftijd, terrein en aantal kinderen." },
                { n: "02", t: "Kies je periode", d: "Eén weekend of een heel seizoen." },
                { n: "03", t: "Ontvang 'm", d: "Zelf ophalen in de buurt of laten bezorgen." },
                { n: "04", t: "Breng terug", d: "Wij maken 'm schoon en checken de wagen." },
              ].map((s) => (
                <div key={s.n}>
                  <div style={{ ...mono, color: C.amberDark, fontSize: 13 }} className="mb-2">{s.n}</div>
                  <div style={{ ...display, fontWeight: 600 }} className="text-lg mb-1">{s.t}</div>
                  <div className="text-sm" style={{ color: C.inkSoft }}>{s.d}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Catalogus */}
          <section id="aanbod" className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
            <Eyebrow>Het aanbod</Eyebrow>
            <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-10">
              Vijf wagens, voor elke leeftijd en elk uitje
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {STROLLERS.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col rounded-2xl overflow-hidden"
                  style={{ background: C.card, border: `1px solid ${C.line}` }}
                >
                  <div style={{ height: 6, background: C.amber }} />
                  <div className="p-6 flex flex-col flex-1">
                    <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-2">
                      {s.tag}
                    </div>
                    <div className="flex items-baseline justify-between mb-1">
                      <h3 style={{ ...display, fontWeight: 600 }} className="text-2xl">{s.name}</h3>
                    </div>
                    <div className="flex items-center gap-3 text-sm mb-4" style={{ color: C.inkSoft }}>
                      <span className="flex items-center gap-1"><Baby size={14} /> {s.age}</span>
                      <span className="flex items-center gap-1"><Users size={14} /> {s.seats} {s.seats === 1 ? "kind" : "kinderen"}</span>
                    </div>
                    <ul className="space-y-2 mb-6 flex-1">
                      {s.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-sm">
                          <Check size={15} style={{ color: C.moss, marginTop: 2, flexShrink: 0 }} />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center justify-between pt-4" style={{ borderTop: `1px solid ${C.lineLight}` }}>
                      <div>
                        <span style={{ ...mono, fontSize: 22, fontWeight: 600 }}>€{s.price}</span>
                        <span className="text-sm" style={{ color: C.inkSoft }}> /dag</span>
                      </div>
                      <button
                        onClick={() => startBooking(s.id)}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
                        style={{ background: C.ink, color: C.paper }}
                      >
                        Reserveer <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Waarom Rolly */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 py-14 mb-10">
            <Eyebrow>Waarom Rolly</Eyebrow>
            <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-10">
              Gemaakt om vertrouwd te worden door drukke ouders
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { icon: ShieldCheck, t: "Verzekerd", d: "Elke verhuring is gedekt tegen schade en diefstal." },
                { icon: Wrench, t: "Onderhouden", d: "Wagens worden na elke rit gecontroleerd en gesmeerd." },
                { icon: RefreshCw, t: "Flexibel", d: "Periode wijzigen of annuleren kan tot 48 uur van tevoren." },
                { icon: Truck, t: "Bezorgd of opgehaald", d: "Kies zelf wat het beste past bij jouw dag." },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t}>
                  <Icon size={22} style={{ color: C.amberDark }} className="mb-3" />
                  <div style={{ ...display, fontWeight: 600 }} className="text-lg mb-1">{t}</div>
                  <div className="text-sm" style={{ color: C.inkSoft }}>{d}</div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ---------------- RESERVEREN (aparte pagina) ---------------- */}
      {view === "reserve" && (
        <section className="max-w-5xl mx-auto px-5 sm:px-8 py-10" data-testid="reserve-page">
          <Eyebrow>Reserveren</Eyebrow>
          <h1 style={{ ...display, fontWeight: 600 }} className="text-3xl sm:text-4xl mb-3">Reserveer een kinderwagen</h1>
          <p className="max-w-xl mb-8" style={{ color: C.inkSoft }}>
            Kies een wagen, daarna je periode en of je 'm ophaalt of laat bezorgen. Reserveren kan kosteloos gewijzigd worden tot 48 uur van tevoren.
          </p>

          <div className="mb-8 max-w-sm">
            <label className="block text-sm">
              <span className="block mb-1.5 font-medium">Hoe oud is je kind? (optioneel)</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={10}
                value={pickAge}
                onChange={(e) => setPickAge(e.target.value)}
                placeholder="Bijvoorbeeld 3"
                aria-label="Leeftijd van je kind"
                className="w-full rounded-lg px-3 py-2.5 text-sm"
                style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
              />
            </label>
            <p className="text-xs mt-1.5" style={{ color: C.inkSoft }}>We laten zien welke wagens bij die leeftijd passen.</p>
          </div>

          <div className="space-y-3" role="list">
            {STROLLERS.map((s) => {
              const hasAge = pickAge !== "" && Number(pickAge) >= 0;
              const fits = hasAge && isAgeSuitable(s, pickAge);
              const noFit = hasAge && !fits;
              return (
                <div
                  key={s.id}
                  role="listitem"
                  data-testid={`reserve-option-${s.id}`}
                  data-fits={hasAge ? String(fits) : undefined}
                  className="rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                  style={{ background: C.card, border: `1px solid ${fits ? C.moss : C.line}`, opacity: noFit ? 0.55 : 1 }}
                >
                  <div className="flex-1 min-w-0">
                    <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-1">{s.tag}</div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 style={{ ...display, fontWeight: 600 }} className="text-xl">{s.name}</h3>
                      {fits && (
                        <span className="rounded-full px-2.5 py-0.5 text-xs font-medium flex items-center gap-1" style={{ background: C.paperDeep, color: C.moss }}>
                          <Check size={12} /> Past bij {pickAge} jaar
                        </span>
                      )}
                      {noFit && <span className="text-xs" style={{ color: C.inkSoft }}>Niet geschikt voor {pickAge} jaar</span>}
                    </div>
                    <div className="flex items-center gap-3 text-sm mt-1" style={{ color: C.inkSoft }}>
                      <span className="flex items-center gap-1"><Baby size={14} /> {s.age}</span>
                      <span className="flex items-center gap-1"><Users size={14} /> {s.seats} {s.seats === 1 ? "kind" : "kinderen"}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-5">
                    <div>
                      <span style={{ ...mono, fontSize: 20, fontWeight: 600 }}>€{s.price}</span>
                      <span className="text-sm" style={{ color: C.inkSoft }}> /dag</span>
                    </div>
                    <button
                      onClick={() => startBooking(s.id, "reserve")}
                      disabled={noFit}
                      className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
                      style={{ background: C.ink, color: C.paper, opacity: noFit ? 0.4 : 1, cursor: noFit ? "not-allowed" : "pointer" }}
                    >
                      Kies {s.name} <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-sm mt-8" style={{ color: C.inkSoft }}>
            Wil je eerst alles over de wagens lezen?{" "}
            <button onClick={goHome} className="underline font-medium" style={{ color: C.ink }}>Bekijk het aanbod</button>
          </p>
        </section>
      )}

      {/* ---------------- BOOKING ---------------- */}
      {view === "booking" && stroller && (
        <section className="max-w-5xl mx-auto px-5 sm:px-8 py-10">
          <button
            onClick={bookingFrom === "reserve" ? goReserve : goHome}
            className="flex items-center gap-1.5 text-sm mb-8"
            style={{ color: C.inkSoft }}
          >
            <ArrowLeft size={15} /> {bookingFrom === "reserve" ? "Terug naar wagen kiezen" : "Terug naar aanbod"}
          </button>

          <div className="grid md:grid-cols-[280px_1fr] gap-10">
            {/* summary card */}
            <div className="rounded-2xl p-6 h-fit" style={{ background: C.card, border: `1px solid ${C.line}` }}>
              <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-2">
                {stroller.tag}
              </div>
              <h3 style={{ ...display, fontWeight: 600 }} className="text-2xl mb-3">{stroller.name}</h3>
              <div className="text-sm mb-4" style={{ color: C.inkSoft }}>{stroller.age} · {stroller.seats} {stroller.seats === 1 ? "kind" : "kinderen"}</div>
              <div className="pt-4" style={{ borderTop: `1px solid ${C.lineLight}` }}>
                <div style={{ ...mono, fontSize: 22, fontWeight: 600 }}>€{stroller.price}<span className="text-sm font-normal"> /dag</span></div>
                {nights > 0 && (
                  <div className="mt-3 text-sm space-y-1" style={{ color: C.inkSoft }}>
                    <div className="flex justify-between"><span>{nights} {nights === 1 ? "dag" : "dagen"}</span><span>€{total}</span></div>
                    <div className="flex justify-between font-semibold pt-2" style={{ color: C.ink, borderTop: `1px dashed ${C.line}` }}>
                      <span>Totaal</span><span style={mono}>€{total}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <StepTrack current={step} steps={stepLabels} />

              {stepKey === "periode" && (
                <div className="space-y-5 max-w-sm">
                  <h3 style={{ ...display, fontWeight: 600 }} className="text-xl mb-1">Voor welke periode?</h3>
                  <label className="block text-sm">
                    <span className="block mb-1.5 font-medium">Ophaaldatum</span>
                    <input
                      type="date"
                      value={form.start}
                      onChange={(e) => update("start", e.target.value)}
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                      style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="block mb-1.5 font-medium">Terugbrengdatum</span>
                    <input
                      type="date"
                      value={form.end}
                      onChange={(e) => update("end", e.target.value)}
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                      style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
                    />
                  </label>
                  {form.start && form.end && nights <= 0 && (
                    <p className="text-sm" style={{ color: C.rust }}>Terugbrengdatum moet na de ophaaldatum liggen.</p>
                  )}
                  {nights > 0 && (
                    <p className="text-sm" style={{ color: C.moss }}>{nights} {nights === 1 ? "dag" : "dagen"} — €{total} totaal</p>
                  )}
                </div>
              )}

              {stepKey === "kind" && (
                <div className="space-y-5 max-w-sm">
                  <h3 style={{ ...display, fontWeight: 600 }} className="text-xl mb-1">Voor welk kind?</h3>
                  <label className="block text-sm">
                    <span className="block mb-1.5 font-medium">Leeftijd van het kind (jaar)</span>
                    <input
                      type="number"
                      min="0"
                      max="12"
                      value={form.childAge}
                      onChange={(e) => update("childAge", e.target.value)}
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                      style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
                      placeholder="Bijv. 2"
                    />
                  </label>
                  {stroller.seats === 2 && (
                    <label className="block text-sm">
                      <span className="block mb-1.5 font-medium">Aantal kinderen</span>
                      <select
                        value={form.childCount}
                        onChange={(e) => update("childCount", e.target.value)}
                        className="w-full rounded-lg px-3 py-2.5 text-sm"
                        style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
                      >
                        <option value="1">1</option>
                        <option value="2">2</option>
                      </select>
                    </label>
                  )}
                  {form.childAge !== "" && !isAgeSuitable(stroller, form.childAge) && (
                    <p className="text-sm" style={{ color: C.rust }}>
                      Deze wagen is bedoeld voor {stroller.age}. Kies een leeftijd binnen dat bereik
                      om verder te gaan, of ga terug naar het aanbod voor een passende wagen.
                    </p>
                  )}
                </div>
              )}

              {stepKey === "gegevens" && (
                <div className="space-y-5 max-w-sm">
                  <h3 style={{ ...display, fontWeight: 600 }} className="text-xl mb-1">Jouw gegevens</h3>
                  <label className="block text-sm">
                    <span className="block mb-1.5 font-medium">Naam</span>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                      style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="block mb-1.5 font-medium">E-mailadres</span>
                    <input
                      type="email"
                      inputMode="email"
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                      placeholder="naam@voorbeeld.nl"
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                      style={{
                        border: `1px solid ${form.email.trim() && !isValidEmail(form.email) ? C.rust : C.line}`,
                        background: C.card,
                        ...body,
                      }}
                    />
                    {form.email.trim() && !isValidEmail(form.email) && (
                      <span className="block mt-1.5 text-xs" style={{ color: C.rust }}>
                        Vul een geldig e-mailadres in, bijv. naam@voorbeeld.nl.
                      </span>
                    )}
                  </label>
                  <label className="block text-sm">
                    <span className="block mb-1.5 font-medium">Telefoonnummer</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={form.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      placeholder="06 12345678"
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                      style={{
                        border: `1px solid ${form.phone.trim() && !isValidPhone(form.phone) ? C.rust : C.line}`,
                        background: C.card,
                        ...body,
                      }}
                    />
                    {form.phone.trim() && !isValidPhone(form.phone) && (
                      <span className="block mt-1.5 text-xs" style={{ color: C.rust }}>
                        Vul een geldig Nederlands telefoonnummer in, bijv. 06 12345678 of +31 6 12345678.
                      </span>
                    )}
                  </label>
                  <div className="text-sm">
                    <span className="block mb-1.5 font-medium">Ophalen of bezorgen?</span>
                    <div className="flex gap-2">
                      {["ophalen", "bezorgen"].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => update("delivery", opt)}
                          className="flex-1 rounded-lg py-2.5 text-sm capitalize"
                          style={{
                            border: `1px solid ${form.delivery === opt ? C.ink : C.line}`,
                            background: form.delivery === opt ? C.ink : C.card,
                            color: form.delivery === opt ? C.paper : C.ink,
                          }}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                  {form.delivery === "bezorgen" && (
                    <label className="block text-sm">
                      <span className="block mb-1.5 font-medium">Bezorgadres</span>
                      <input
                        type="text"
                        value={form.address}
                        onChange={(e) => update("address", e.target.value)}
                        className="w-full rounded-lg px-3 py-2.5 text-sm"
                        style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
                        placeholder="Straat, huisnummer, postcode, plaats"
                      />
                    </label>
                  )}
                </div>
              )}

              {stepKey === "overzicht" && (
                <div className="max-w-sm space-y-5">
                  <h3 style={{ ...display, fontWeight: 600 }} className="text-xl mb-1">Klopt dit?</h3>

                  {account && (
                    <div className="space-y-4">
                      <div className="rounded-xl p-4 text-sm" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                        <div className="flex items-center gap-2 mb-1 font-medium">
                          <UserRound size={14} style={{ color: C.moss }} />
                          {customerName}
                        </div>
                        <div style={{ color: C.inkSoft }}>{customerEmail} · {customerPhone}</div>
                      </div>
                      <div className="text-sm">
                        <span className="block mb-1.5 font-medium">Ophalen of bezorgen?</span>
                        <div className="flex gap-2">
                          {["ophalen", "bezorgen"].map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => update("delivery", opt)}
                              className="flex-1 rounded-lg py-2.5 text-sm capitalize"
                              style={{
                                border: `1px solid ${form.delivery === opt ? C.ink : C.line}`,
                                background: form.delivery === opt ? C.ink : C.card,
                                color: form.delivery === opt ? C.paper : C.ink,
                              }}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                        {form.delivery === "bezorgen" && (
                          <p className="text-xs mt-2" style={{ color: C.inkSoft }}>Bezorgd naar {deliveryAddress}</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl p-5 text-sm space-y-2.5" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                    <Row label="Wagen" value={stroller.name} />
                    <Row label="Periode" value={`${formatDate(form.start)} – ${formatDate(form.end)}`} />
                    <Row label="Duur" value={`${nights} ${nights === 1 ? "dag" : "dagen"}`} />
                    <Row label="Leeftijd kind" value={`${form.childAge} jaar`} />
                    <Row label="Naam" value={customerName} />
                    <Row label="E-mail" value={customerEmail} />
                    <Row label="Ontvangst" value={form.delivery === "bezorgen" ? `Bezorgen — ${deliveryAddress}` : "Zelf ophalen"} />
                    <div className="flex justify-between pt-2 font-semibold" style={{ borderTop: `1px dashed ${C.line}` }}>
                      <span>Totaal</span><span style={mono}>€{total}</span>
                    </div>
                  </div>
                </div>
              )}

              {stepKey === "betalen" && (
                <div className="max-w-sm space-y-5">
                  <h3 style={{ ...display, fontWeight: 600 }} className="text-xl mb-1">Betaal met iDEAL</h3>
                  <p className="text-sm" style={{ color: C.inkSoft }}>Kies je bank om de betaling af te ronden.</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {IDEAL_BANKS.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        className="rounded-lg py-2.5 px-3 text-sm text-left"
                        style={{
                          border: `1px solid ${selectedBank === bank ? C.ink : C.line}`,
                          background: selectedBank === bank ? C.ink : C.card,
                          color: selectedBank === bank ? C.paper : C.ink,
                        }}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between rounded-xl p-4" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                    <span className="text-sm" style={{ color: C.inkSoft }}>Te betalen</span>
                    <span style={mono} className="text-lg font-semibold">€{total}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 mt-8">
                {step > 1 && (
                  <button
                    onClick={() => setStep((s) => s - 1)}
                    disabled={paymentStatus === "processing"}
                    className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
                    style={{ border: `1px solid ${C.line}`, color: C.ink, opacity: paymentStatus === "processing" ? 0.5 : 1 }}
                  >
                    <ArrowLeft size={15} /> Vorige
                  </button>
                )}
                {step < bookingSteps.length ? (
                  <button
                    onClick={() => stepValid && setStep((s) => s + 1)}
                    disabled={!stepValid}
                    className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity"
                    style={{ background: C.ink, color: C.paper, opacity: stepValid ? 1 : 0.4 }}
                  >
                    {stepKey === "overzicht" ? "Doorgaan naar betalen" : "Volgende"} <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    onClick={handlePayment}
                    disabled={!selectedBank || paymentStatus === "processing"}
                    className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity"
                    style={{
                      background: C.amber,
                      color: "#fff",
                      opacity: !selectedBank || paymentStatus === "processing" ? 0.6 : 1,
                    }}
                  >
                    {paymentStatus === "processing" ? (
                      <>
                        <Loader2 size={15} className="animate-spin" /> Bezig bij {selectedBank}…
                      </>
                    ) : (
                      <>
                        <Lock size={14} /> Betaal €{total} met iDEAL
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ---------------- CONFIRMATION ---------------- */}
      {view === "confirmation" && lastReservation && (
        <section className="max-w-lg mx-auto px-5 sm:px-8 py-20 text-center">
          <div
            className="mx-auto mb-6 flex items-center justify-center rounded-full"
            style={{ width: 56, height: 56, background: C.moss }}
          >
            <Check size={26} color="#fff" />
          </div>
          <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-2">Betaald en gereserveerd!</h2>
          <p className="mb-6" style={{ color: C.inkSoft }}>
            We hebben een betaalbevestiging gestuurd naar {lastReservation.email}.
          </p>
          <div
            className="inline-block rounded-full px-5 py-2 mb-8"
            style={{ ...mono, background: C.card, border: `1px dashed ${C.line}`, letterSpacing: "0.06em" }}
          >
            {lastReservation.code}
          </div>
          <div className="rounded-xl p-5 text-sm text-left space-y-2.5 mb-8" style={{ background: C.card, border: `1px solid ${C.line}` }}>
            <Row label="Wagen" value={lastReservation.strollerName} />
            <Row label="Periode" value={`${formatDate(lastReservation.start)} – ${formatDate(lastReservation.end)}`} />
            <Row label="Ontvangst" value={lastReservation.delivery === "bezorgen" ? "Bezorgen" : "Zelf ophalen"} />
            <Row label="Betaalmethode" value={`iDEAL — ${lastReservation.bank}`} />
            <div className="flex justify-between pt-2 font-semibold" style={{ borderTop: `1px dashed ${C.line}` }}>
              <span>Betaald</span><span style={mono}>€{lastReservation.total}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => setView("reservations")}
              className="rounded-full px-5 py-2.5 text-sm font-semibold"
              style={{ background: C.ink, color: C.paper }}
            >
              Naar mijn reserveringen
            </button>
            <button onClick={goHome} className="rounded-full px-5 py-2.5 text-sm font-semibold" style={{ border: `1px solid ${C.line}` }}>
              Terug naar aanbod
            </button>
          </div>
        </section>
      )}

      {/* ---------------- REGISTER / ACCOUNT ---------------- */}
      {view === "register" && (
        <section className="max-w-2xl mx-auto px-5 sm:px-8 py-14">
          <Eyebrow>Account</Eyebrow>
          <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-3">
            {account ? "Jouw gegevens" : "Account aanmaken"}
          </h2>
          {!account && (
            <p className="mb-10 max-w-lg" style={{ color: C.inkSoft }}>
              Leg je NAW-gegevens eenmalig vast. Zo hoef je deze niet meer in te vullen bij
              het reserveren — je rondt straks alleen de betaling via iDEAL af.
            </p>
          )}

          {account ? (
            <div className="rounded-2xl p-6" style={{ background: C.card, border: `1px solid ${C.line}` }}>
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center justify-center rounded-full"
                    style={{ width: 40, height: 40, background: C.paperDeep }}
                  >
                    <UserRound size={19} style={{ color: C.moss }} />
                  </div>
                  <div>
                    <div style={{ ...display, fontWeight: 600 }} className="text-lg">
                      {account.firstName} {account.lastName}
                    </div>
                    <div className="text-sm" style={{ color: C.inkSoft }}>{account.email}</div>
                  </div>
                </div>
                <button
                  onClick={editAccount}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold"
                  style={{ border: `1px solid ${C.line}` }}
                >
                  <Pencil size={13} /> Bewerken
                </button>
              </div>
              <div className="space-y-2.5 text-sm pt-5" style={{ borderTop: `1px solid ${C.lineLight}` }}>
                <Row label="Adres" value={`${account.street} ${account.houseNumber}`} />
                <Row label="Postcode / plaats" value={`${account.postcode} ${account.city}`} />
                <Row label="Telefoon" value={account.phone} />
              </div>
            </div>
          ) : (
            <div className="space-y-8 max-w-md">
              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">
                  Persoonsgegevens
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <TextField label="Voornaam" value={accountForm.firstName} onChange={(v) => updateAccount("firstName", v)} touched={accountTouched} valid={!!accountForm.firstName.trim()} />
                  <TextField label="Achternaam" value={accountForm.lastName} onChange={(v) => updateAccount("lastName", v)} touched={accountTouched} valid={!!accountForm.lastName.trim()} />
                </div>
              </div>

              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">
                  Adresgegevens
                </div>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="col-span-2">
                    <TextField label="Straat" value={accountForm.street} onChange={(v) => updateAccount("street", v)} touched={accountTouched} valid={!!accountForm.street.trim()} />
                  </div>
                  <TextField label="Huisnr." value={accountForm.houseNumber} onChange={(v) => updateAccount("houseNumber", v)} touched={accountTouched} valid={!!accountForm.houseNumber.trim()} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label="Postcode"
                    value={accountForm.postcode}
                    onChange={(v) => updateAccount("postcode", v)}
                    touched={accountTouched}
                    valid={isValidPostcode(accountForm.postcode)}
                    placeholder="1234 AB"
                    error="Gebruik het formaat 1234 AB."
                  />
                  <TextField label="Woonplaats" value={accountForm.city} onChange={(v) => updateAccount("city", v)} touched={accountTouched} valid={!!accountForm.city.trim()} />
                </div>
              </div>

              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">
                  Contactgegevens
                </div>
                <div className="space-y-4">
                  <TextField
                    label="E-mailadres"
                    type="email"
                    value={accountForm.email}
                    onChange={(v) => updateAccount("email", v)}
                    touched={accountTouched}
                    valid={isValidEmail(accountForm.email)}
                    placeholder="naam@voorbeeld.nl"
                    error="Vul een geldig e-mailadres in."
                  />
                  <TextField
                    label="Telefoonnummer"
                    type="tel"
                    value={accountForm.phone}
                    onChange={(v) => updateAccount("phone", v)}
                    touched={accountTouched}
                    valid={isValidPhone(accountForm.phone)}
                    placeholder="06 12345678"
                    error="Vul een geldig Nederlands telefoonnummer in."
                  />
                </div>
              </div>

              <button
                onClick={submitAccount}
                className="inline-flex items-center gap-1.5 rounded-full px-6 py-3 text-sm font-semibold"
                style={{ background: C.ink, color: C.paper }}
              >
                Account opslaan <ArrowRight size={15} />
              </button>
            </div>
          )}
        </section>
      )}

      {/* ---------------- RESERVATIONS ---------------- */}
      {view === "reservations" && (
        <section className="max-w-3xl mx-auto px-5 sm:px-8 py-14">
          <Eyebrow>Overzicht</Eyebrow>
          <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-10">Mijn reserveringen</h2>

          {reservations.length === 0 ? (
            <div className="rounded-2xl p-10 text-center" style={{ background: C.card, border: `1px dashed ${C.line}` }}>
              <CalendarDays size={26} style={{ color: C.moss }} className="mx-auto mb-3" />
              <p className="mb-5" style={{ color: C.inkSoft }}>Nog geen reserveringen. Kies een wagen uit het aanbod om te beginnen.</p>
              <button onClick={goHome} className="rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
                Bekijk het aanbod
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {reservations.map((r) => (
                <div key={r.code} className="rounded-xl p-5" style={{ background: C.card, border: `1px solid ${C.line}` }}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div style={{ ...display, fontWeight: 600 }} className="text-lg">{r.strollerName}</div>
                      <div style={{ ...mono, fontSize: 12, color: C.inkSoft }}>{r.code}</div>
                    </div>
                    <span
                      className="text-xs rounded-full px-2.5 py-1 font-semibold"
                      style={{ background: `${C.moss}1A`, color: C.moss, ...mono }}
                    >
                      Betaald
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2 text-sm" style={{ color: C.inkSoft }}>
                    <span>{formatDate(r.start)} – {formatDate(r.end)}</span>
                    <span>{r.nights} {r.nights === 1 ? "dag" : "dagen"}</span>
                    <span style={mono}>€{r.total} · iDEAL {r.bank}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <footer className="mt-10 py-10" style={{ borderTop: `1px solid ${C.line}` }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4 text-sm" style={{ color: C.inkSoft }}>
          <span style={{ ...display, fontWeight: 600, color: C.ink }}>Rolly</span>
          <span>Kinderwagens huren voor ouders met kinderen tot 10 jaar.</span>
        </div>
      </footer>
    </div>
  );
}

/* ---------------------------------------------------------------
   Helpers
--------------------------------------------------------------- */
function TextField({ label, value, onChange, type = "text", touched, valid, placeholder, error, mono: useMono }) {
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
        style={{
          border: `1px solid ${showError ? C.rust : C.line}`,
          background: C.card,
          ...(useMono ? mono : body),
        }}
      />
      {showError && error && (
        <span className="block mt-1.5 text-xs" style={{ color: C.rust }}>{error}</span>
      )}
    </label>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span style={{ color: "#4C5A50" }}>{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" });
}

function isAgeSuitable(stroller, age) {
  if (!stroller) return false;
  const n = Number(age);
  const [min, max] = stroller.age.replace(" jaar", "").split("–").map((x) => parseInt(x, 10));
  return n >= min && n <= max;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function isValidPhone(phone) {
  const cleaned = phone.replace(/[\s-]/g, "");
  // Nederlandse mobiele en vaste nummers: 06XXXXXXXX, 0XXXXXXXXX of +31 variant
  return /^(\+31|0031|0)[1-9][0-9]{8}$/.test(cleaned);
}

function isValidPostcode(postcode) {
  return /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/.test(postcode.trim());
}
