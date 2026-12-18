// Koppeling met de Rolly-backend (map server/). Zonder VITE_API_URL draait de app in demo-modus: alles blijft lokaal.
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
export const backendEnabled = !!API_URL;

const KEY = "rolly-session";
function loadToken() {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}
function saveToken(t) {
  try {
    if (t) sessionStorage.setItem(KEY, t);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* opslag niet beschikbaar */
  }
}
let token = loadToken();

async function request(method, path, body) {
  if (!backendEnabled) return { ok: false, error: "Backend niet ingesteld." };
  try {
    const res = await fetch(API_URL + path, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && token) {
      token = "";
      saveToken("");
    }
    if (!res.ok) return { ok: false, status: res.status, error: data.error || "Er ging iets mis." };
    return { ok: true, ...data };
  } catch {
    return { ok: false, error: "Geen verbinding met de server." };
  }
}

export const hasSession = () => !!token;

export async function backendLogin(credential) {
  const r = await request("POST", "/api/auth/google", { credential });
  if (r.ok) {
    token = r.token;
    saveToken(token);
  }
  return r;
}
export async function backendLogout() {
  const r = await request("POST", "/api/auth/logout");
  token = "";
  saveToken("");
  return r;
}
export async function backendDeleteAccount() {
  const r = await request("DELETE", "/api/me");
  if (r.ok) {
    token = "";
    saveToken("");
  }
  return r;
}
export const backendTrips = () => request("GET", "/api/trips");
export const backendReports = () => request("GET", "/api/reports");
export const backendSaveTrip = (trip) => request("POST", "/api/trips", trip);
export const backendSaveReport = (report) => request("POST", "/api/reports", report);

// Vertaalt een serverrit naar de vorm die de app lokaal gebruikt.
export function tripFromServer(t, typeNames) {
  return {
    code: "RIT-" + t.id.slice(0, 4).toUpperCase(),
    serverId: t.id,
    typeName: typeNames[t.wagon_type] || t.wagon_type,
    duration: t.seconds,
    cost: t.cost_cents / 100,
    iban: "",
    returnDistance: 0,
    returnedAtPickup: true,
    endedAt: t.ended_at,
    photo: null,
  };
}
