import { useState } from "react";
import { ArrowLeft, Loader2, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { Eyebrow, Row } from "../components/ui.jsx";
import { Modal } from "../components/Modal.jsx";
import { maskIBAN } from "../lib/format.js";
import { C, display } from "../lib/theme.js";

export const DELETE_WORD = "VERWIJDER";

function DeleteDialog({ onCancel, onConfirm, synced }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ok = text.trim().toUpperCase() === DELETE_WORD;

  async function confirm() {
    if (!ok || busy) return;
    setBusy(true);
    setError("");
    const r = await onConfirm();
    if (r && !r.ok) {
      setError(r.error || "Het verwijderen is niet gelukt. Probeer het later opnieuw.");
      setBusy(false);
    }
  }

  return (
    <Modal title="Account verwijderen?" onClose={busy ? () => {} : onCancel}>
      <p className="text-sm mb-3" style={{ color: C.inkSoft }}>
        Hiermee verwijder je je account, je ritten en je meldingen{synced ? " (ook op de server)" : ""}. Dit kan niet ongedaan worden gemaakt.
      </p>
      <label className="block text-sm mb-4">
        <span className="block mb-1.5 font-medium">Typ <strong>{DELETE_WORD}</strong> om te bevestigen</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          aria-label="Bevestigingswoord"
          className="w-full rounded-lg px-3 py-2.5 text-sm"
          style={{ border: `1px solid ${C.line}`, background: C.card }}
        />
      </label>
      {error && <p className="text-sm mb-3" style={{ color: C.rust }} role="alert">{error}</p>}
      <div className="flex gap-2.5">
        <button
          onClick={onCancel}
          disabled={busy}
          className="flex-1 rounded-full py-3 text-sm font-semibold"
          style={{ border: `1px solid ${C.line}`, color: C.ink }}
        >
          Annuleren
        </button>
        <button
          onClick={confirm}
          disabled={!ok || busy}
          data-testid="delete-confirm"
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
          style={{ background: C.rust, color: "#fff", opacity: ok && !busy ? 1 : 0.4 }}
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} Definitief verwijderen
        </button>
      </div>
    </Modal>
  );
}

export function SettingsView({ account, synced, riding, setView, deleteAccount }) {
  const [confirming, setConfirming] = useState(false);
  if (!account) return null;

  return (
    <section className="max-w-xl mx-auto px-5 sm:px-8 py-10 w-full" data-testid="settings-page">
      <button onClick={() => setView("profile")} className="flex items-center gap-1.5 text-sm mb-8" style={{ color: C.inkSoft }}>
        <ArrowLeft size={15} /> Terug naar profiel
      </button>
      <Eyebrow>Instellingen</Eyebrow>
      <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-8">Instellingen</h2>

      <div className="rounded-2xl p-6 mb-6" style={{ background: C.card, border: `1px solid ${C.line}` }}>
        <h3 style={{ ...display, fontWeight: 600 }} className="text-lg mb-4">Mijn gegevens</h3>
        <div className="space-y-2.5 text-sm">
          <Row label="Naam" value={`${account.firstName || ""} ${account.lastName || ""}`.trim() || "—"} />
          <Row label="E-mailadres" value={account.email} />
          {account.phone && <Row label="Telefoon" value={account.phone} />}
          {account.street && <Row label="Adres" value={`${account.street} ${account.houseNumber}, ${account.postcode} ${account.city}`} />}
          {account.iban && <Row label="IBAN" value={maskIBAN(account.iban)} />}
        </div>
        {account.iban && (
          <div className="flex items-center gap-2 mt-4 text-sm" style={{ color: C.moss }}>
            <ShieldCheck size={15} /> Automatische incasso actief
          </div>
        )}
        <button
          onClick={() => setView("register")}
          data-testid="settings-edit"
          className="mt-5 inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold"
          style={{ border: `1px solid ${C.line}`, color: C.ink }}
        >
          <Pencil size={13} /> Gegevens bewerken
        </button>
      </div>

      <div className="rounded-2xl p-6 mb-6" style={{ background: C.card, border: `1px solid ${C.line}` }}>
        <h3 style={{ ...display, fontWeight: 600 }} className="text-lg mb-2">Opslag</h3>
        <p className="text-sm" style={{ color: C.inkSoft }} data-testid="settings-storage">
          {synced
            ? "Je ritten, meldingen en foto's worden op de server bewaard en zijn alleen voor jou zichtbaar."
            : "Demo-modus: je gegevens staan alleen op dit apparaat en verdwijnen als je de browser leegmaakt."}
        </p>
      </div>

      <div className="rounded-2xl p-6" style={{ background: C.card, border: `1px solid ${C.rust}55` }}>
        <h3 style={{ ...display, fontWeight: 600, color: C.rust }} className="text-lg mb-2">Account verwijderen</h3>
        <p className="text-sm mb-4" style={{ color: C.inkSoft }}>
          Je account, ritten, meldingen en foto's worden definitief verwijderd. Je Google-account zelf blijft bestaan; alleen de koppeling met Rolly verdwijnt.
        </p>
        {riding && (
          <p className="text-sm mb-3" style={{ color: C.rust }} data-testid="delete-blocked">
            Je hebt nog een rit lopen. Beëindig die eerst voordat je je account verwijdert.
          </p>
        )}
        <button
          onClick={() => setConfirming(true)}
          disabled={riding}
          data-testid="delete-account"
          className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          style={{ background: "transparent", border: `1px solid ${C.rust}`, color: C.rust, opacity: riding ? 0.4 : 1 }}
        >
          <Trash2 size={15} /> Account verwijderen
        </button>
      </div>

      {confirming && <DeleteDialog synced={synced} onCancel={() => setConfirming(false)} onConfirm={deleteAccount} />}
    </section>
  );
}
