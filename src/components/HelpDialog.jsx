import { useState } from "react";
import { Camera, Check, LifeBuoy, UserRound, LogIn } from "lucide-react";
import { Modal } from "./Modal.jsx";
import { C, mono } from "../lib/theme.js";
import { shrinkImage } from "../lib/image.js";

const CATEGORIES = ["Schade", "Vervuild", "Slot of code werkt niet", "Anders"];
const TIPS = [
  ["De code werkt niet", "Vraag in het venster van de wagen een nieuwe code aan. Een code is 2 minuten geldig."],
  ["Het slot gaat niet open", "Controleer of je alle 6 cijfers hebt ingetoetst. Lukt het niet, kies een andere wagen of doe hieronder een melding."],
  ["De wagen is kapot of vies", "Doe hieronder een melding, het liefst met een foto."],
];

// reporter: { name, email } van het ingelogde account, of null. Een melding wordt altijd aan een account gekoppeld.
export function HelpDialog({ context, reporter, synced = false, onLogin, onClose, onSubmit }) {
  const [category, setCategory] = useState("");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState(null); // { name, dataUrl }
  const [photoError, setPhotoError] = useState("");

  function pickPhoto(file) {
    setPhotoError("");
    if (!file) { setPhoto(null); return; }
    shrinkImage(file)
      .then((dataUrl) => setPhoto({ name: file.name, dataUrl }))
      .catch(() => { setPhoto(null); setPhotoError("Deze foto kan niet worden gelezen."); });
  }
  const [touched, setTouched] = useState(false);
  const [done, setDone] = useState(null);

  const valid = !!category && (category !== "Anders" || text.trim().length > 0);

  async function submit() {
    setTouched(true);
    if (!valid || !reporter) return;
    const report = {
      reporter: { name: reporter.name || "", email: reporter.email },
      id: "MEL-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
      category,
      text: text.trim(),
      photoName: photo ? photo.name : null,
      photo: photo ? photo.dataUrl : null,
      context: context || null,
      at: new Date().toISOString(),
    };
    const saved = (await onSubmit(report)) || report;
    setDone(saved);
  }

  if (done) {
    return (
      <Modal title="Melding ontvangen" onClose={onClose}>
        <div className="text-center">
          <div className="mx-auto mb-4 flex items-center justify-center rounded-full" style={{ width: 48, height: 48, background: C.moss }}>
            <Check size={22} color="#fff" />
          </div>
          <p className="text-sm mb-3" style={{ color: C.inkSoft }}>Bedankt. Je referentie is</p>
          <div className="inline-block rounded-full px-5 py-2 mb-4" style={{ ...mono, background: C.paperDeep, border: `1px dashed ${C.line}` }} data-testid="report-ref">
            {done.id}
          </div>
          {done.reporter && (
            <p className="text-sm mb-3" style={{ color: C.inkSoft }} data-testid="report-reporter-done">
              Gekoppeld aan je account ({done.reporter.email}). Als we vragen hebben, nemen we contact met je op via dit adres.
            </p>
          )}
          <p className="text-xs mb-5" style={{ color: C.inkSoft }}>
            {synced ? "Je melding is op de server opgeslagen." : "Demo-modus: de melding wordt alleen op dit apparaat bewaard."}
          </p>
          <button onClick={onClose} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>Sluiten</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Hulp nodig?" onClose={onClose}>
      <div className="space-y-2.5 mb-5">
        {TIPS.map(([q, a]) => (
          <div key={q} className="rounded-xl p-3.5 text-sm" style={{ background: C.paperDeep }}>
            <div className="font-medium">{q}</div>
            <div style={{ color: C.inkSoft }}>{a}</div>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-2 text-sm mb-5" style={{ color: C.inkSoft }}>
        <LifeBuoy size={16} className="mt-0.5 shrink-0" style={{ color: C.moss }} />
        <span>Klantenservice: nog geen echt telefoonnummer of e-mailadres ingesteld (prototype).</span>
      </div>

      <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-2">Melding doen</div>

      {!reporter ? (
        <div className="rounded-xl p-4 text-sm text-center" style={{ background: C.paperDeep }} data-testid="help-login-required">
          <p className="mb-3" style={{ color: C.inkSoft }}>
            Log in om een melding te doen. We koppelen je melding aan je account, zodat we je kunnen bereiken.
          </p>
          <button
            onClick={onLogin}
            data-testid="help-login"
            className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
            style={{ background: C.ink, color: C.paper }}
          >
            <LogIn size={15} /> Inloggen
          </button>
        </div>
      ) : (
      <>
      <div className="flex items-start gap-2 rounded-xl px-3.5 py-2.5 mb-3 text-sm" style={{ background: C.paperDeep }} data-testid="report-reporter">
        <UserRound size={16} className="mt-0.5 shrink-0" style={{ color: C.moss }} />
        <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
          Je melding wordt gekoppeld aan je account:{" "}
          <strong>{reporter.name ? `${reporter.name} · ` : ""}{reporter.email}</strong>
        </span>
      </div>
      {context && <p className="text-xs mb-3" style={{ color: C.inkSoft }}>Over: {context}</p>}

      <fieldset className="mb-3">
        <legend className="sr-only">Soort melding</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name="report-category" value={c} checked={category === c} onChange={() => setCategory(c)} className="sr-only" />
              <span
                className="inline-block rounded-full px-3.5 py-1.5 text-sm"
                style={{
                  background: category === c ? C.ink : C.card,
                  color: category === c ? C.paper : C.ink,
                  border: `1px solid ${category === c ? C.ink : C.line}`,
                }}
              >
                {c}
              </span>
            </label>
          ))}
        </div>
        {touched && !category && <p className="text-xs mt-1.5" style={{ color: C.rust }}>Kies een soort melding.</p>}
      </fieldset>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={500}
        rows={3}
        aria-label="Toelichting"
        placeholder="Wat is er aan de hand?"
        className="w-full rounded-xl p-3 text-sm outline-none mb-1"
        style={{ border: `1px solid ${touched && category === "Anders" && !text.trim() ? C.rust : C.line}`, background: C.paper }}
      />
      {touched && category === "Anders" && !text.trim() && (
        <p className="text-xs mb-2" style={{ color: C.rust }}>Vertel kort wat er aan de hand is.</p>
      )}

      <label className="flex items-center gap-2 text-sm cursor-pointer mb-5 mt-2" style={{ color: C.inkSoft }}>
        <Camera size={16} />
        <span>{photo ? photo.name : "Foto toevoegen (optioneel)"}</span>
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => pickPhoto(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
      </label>
      {photoError && <p className="text-xs mb-3" style={{ color: C.rust }} role="alert">{photoError}</p>}

      <button onClick={submit} className="w-full rounded-full py-3 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
        Melding versturen
      </button>
      </>
      )}
    </Modal>
  );
}
