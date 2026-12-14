import { C, body, mono } from "../lib/theme.js";

export function Eyebrow({ children }) {
  return (
    <div className="uppercase tracking-widest text-xs mb-3" style={{ ...mono, color: C.moss, letterSpacing: "0.14em" }}>
      {children}
    </div>
  );
}

export function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span style={{ color: C.inkSoft }}>{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}

export function TextField({ label, value, onChange, type = "text", touched, valid, placeholder, error }) {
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
        style={{ border: `1px solid ${showError ? C.rust : C.line}`, background: C.card, ...body }}
      />
      {showError && error && <span className="block mt-1.5 text-xs" style={{ color: C.rust }}>{error}</span>}
    </label>
  );
}
