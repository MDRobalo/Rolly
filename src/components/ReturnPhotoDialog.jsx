import { useEffect, useState } from "react";
import { Camera, Lock } from "lucide-react";
import { Modal } from "./Modal.jsx";
import { C } from "../lib/theme.js";
import { shrinkImage } from "../lib/image.js";

// Voor het beëindigen van de rit: een foto van de geparkeerde wagen is verplicht.
export function ReturnPhotoDialog({ typeName, onCancel, onConfirm }) {
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState(null); // verkleinde foto als data-URL
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setError("");
    if (!file) { setUrl(null); return; }
    shrinkImage(file)
      .then((u) => { if (!cancelled) setUrl(u); })
      .catch(() => { if (!cancelled) { setUrl(null); setError("Deze foto kan niet worden gelezen. Kies een JPEG- of PNG-foto."); } });
    return () => { cancelled = true; };
  }, [file]);

  return (
    <Modal title="Foto van de geparkeerde wagen" onClose={onCancel}>
      <p className="text-sm mb-4" style={{ color: C.inkSoft }}>
        Maak een foto van de {typeName} op de plek waar je hem achterlaat, met het slot dicht. Zo kunnen we zien dat hij goed staat.
      </p>

      {url ? (
        <img src={url} alt="Foto van de geparkeerde wagen" className="w-full rounded-xl mb-3 object-cover" style={{ maxHeight: 220 }} />
      ) : (
        <div className="rounded-xl mb-3 flex items-center justify-center text-sm" style={{ height: 120, background: C.paperDeep, color: C.inkSoft }}>
          Nog geen foto
        </div>
      )}

      <label className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold cursor-pointer mb-2.5" style={{ border: `1px solid ${C.ink}`, color: C.ink }}>
        <Camera size={16} /> {url ? "Andere foto maken" : "Foto maken of kiezen"}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          aria-label="Foto van de wagen"
          onChange={(e) => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
        />
      </label>

      {error && <p className="text-xs mb-2.5" style={{ color: C.rust }} role="alert">{error}</p>}

      <button
        onClick={() => onConfirm(url)}
        disabled={!url}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold transition-opacity"
        style={{ background: C.rust, color: "#fff", opacity: url ? 1 : 0.5 }}
      >
        <Lock size={16} /> Rit beëindigen
      </button>
      <p className="text-xs mt-3 text-center" style={{ color: C.inkSoft }}>Prototype: de foto blijft op dit apparaat en wordt niet geüpload.</p>
    </Modal>
  );
}
