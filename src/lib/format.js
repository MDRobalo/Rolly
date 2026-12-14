export function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" }) +
    ", " + d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function calcCost(type, seconds) {
  const billedMinutes = Math.max(1, Math.ceil(seconds / 60));
  return +(type.unlock + type.perMin * billedMinutes).toFixed(2);
}

export function maskIBAN(iban) {
  if (!iban) return "";
  const clean = iban.replace(/\s+/g, "");
  return `${clean.slice(0, 4)} •••• ${clean.slice(-4)}`;
}

export function formatDistanceM(m) {
  if (m < 1000) return `${Math.round(m / 10) * 10 || 10} m`;
  return `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}
