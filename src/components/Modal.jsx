import { useEffect } from "react";
import { X } from "lucide-react";
import { C } from "../lib/theme.js";

// Eenvoudige dialoog: onderaan op een telefoon, gecentreerd op een groter scherm. Escape sluit.
export function Modal({ title, onClose, children, labelledBy = "modal-title" }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 flex items-end sm:items-center justify-center" style={{ zIndex: 60, background: `${C.ink}66` }} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-6"
        style={{ background: C.card, border: `1px solid ${C.line}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4 gap-3">
          <h3 id={labelledBy} className="text-xl font-semibold" style={{ fontFamily: "'Fraunces', serif" }}>{title}</h3>
          <button onClick={onClose} aria-label="Sluiten" className="flex items-center justify-center rounded-full shrink-0" style={{ width: 30, height: 30, background: C.paperDeep }}>
            <X size={16} style={{ color: C.inkSoft }} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
