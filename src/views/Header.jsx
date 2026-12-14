import { Menu, X, Check, LogIn, LogOut } from "lucide-react";
import { C, body, display, mono } from "../lib/theme.js";

export function Header({ setView, navOpen, setNavOpen, trips, isLoggedIn, logout, openLogin, openSignup, goMap }) {
  return (
    <>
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
    </>
  );
}
