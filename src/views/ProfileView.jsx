import { ArrowLeft, Map, History, Settings, BookOpen, Info, LogOut, ChevronRight, ShieldCheck } from "lucide-react";
import { Eyebrow } from "../components/ui.jsx";
import { C, display, mono } from "../lib/theme.js";

function initials(account) {
  const f = (account.firstName || "").trim()[0] || "";
  const l = (account.lastName || "").trim()[0] || "";
  return (f + l).toUpperCase() || (account.email || "?")[0].toUpperCase();
}

// Profielpagina voor ingelogde gebruikers: menu naar de belangrijkste onderdelen en de knop om uit te loggen.
export function ProfileView({ account, trips, synced, setView, goMap, logout }) {
  if (!account) return null;
  const name = `${account.firstName || ""} ${account.lastName || ""}`.trim() || account.email;
  const items = [
    { key: "map", icon: Map, label: "Kaart", hint: "Zoek en ontgrendel een wagen", onClick: goMap },
    { key: "trips", icon: History, label: "Mijn ritten", hint: trips.length ? `${trips.length} ${trips.length === 1 ? "rit" : "ritten"}` : "Nog geen ritten", onClick: () => setView("trips") },
    { key: "settings", icon: Settings, label: "Instellingen", hint: "Gegevens en account verwijderen", onClick: () => setView("settings") },
    { key: "guide", icon: BookOpen, label: "Handleiding", hint: "Zo werkt de app", onClick: () => setView("guide") },
    { key: "about", icon: Info, label: "Over Rolly", hint: "Wie we zijn en voor wie", onClick: () => setView("about") },
  ];

  return (
    <section className="max-w-xl mx-auto px-5 sm:px-8 py-10 w-full" data-testid="profile-page">
      <button onClick={goMap} className="flex items-center gap-1.5 text-sm mb-8" style={{ color: C.inkSoft }}>
        <ArrowLeft size={15} /> Terug naar de kaart
      </button>

      <Eyebrow>Profiel</Eyebrow>
      <div className="flex items-center gap-4 mb-8">
        <div
          aria-hidden="true"
          className="flex items-center justify-center rounded-full shrink-0"
          style={{ width: 64, height: 64, background: C.ink, color: C.paper, ...display, fontWeight: 600, fontSize: 24 }}
        >
          {initials(account)}
        </div>
        <div className="min-w-0">
          <h2 style={{ ...display, fontWeight: 600, overflowWrap: "anywhere" }} className="text-2xl" data-testid="profile-name">{name}</h2>
          <div className="text-sm" style={{ color: C.inkSoft, overflowWrap: "anywhere" }} data-testid="profile-email">{account.email}</div>
          <div className="flex items-center gap-1.5 text-xs mt-1" style={{ color: C.moss }}>
            <ShieldCheck size={13} /> {synced ? "Gekoppeld met de server" : "Demo-modus: gegevens staan op dit apparaat"}
          </div>
        </div>
      </div>

      <nav aria-label="Profielmenu" className="rounded-2xl overflow-hidden mb-8" style={{ background: C.card, border: `1px solid ${C.line}` }}>
        {items.map((it, i) => {
          const Icon = it.icon;
          return (
            <button
              key={it.key}
              onClick={it.onClick}
              data-testid={`profile-${it.key}`}
              className="w-full flex items-center gap-3.5 px-4 py-4 text-left"
              style={{ borderTop: i ? `1px solid ${C.lineLight}` : "none" }}
            >
              <Icon size={19} style={{ color: C.moss }} />
              <span className="flex-1 min-w-0">
                <span className="block font-medium">{it.label}</span>
                <span className="block text-xs" style={{ color: C.inkSoft, ...(it.key === "trips" ? mono : {}) }}>{it.hint}</span>
              </span>
              <ChevronRight size={16} style={{ color: C.inkSoft }} />
            </button>
          );
        })}
      </nav>

      <button
        onClick={logout}
        data-testid="profile-logout"
        className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
        style={{ border: `1px solid ${C.rust}`, color: C.rust, background: "transparent" }}
      >
        <LogOut size={16} /> Uitloggen
      </button>
    </section>
  );
}
