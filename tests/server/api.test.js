import http from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openDb } from "../../server/db.js";
import { createApp } from "../../server/app.js";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const verify = async (cred) => {
  if (cred.startsWith("good-a")) return { sub: "sub-a", email: "a@example.nl", name: "Anna" };
  if (cred.startsWith("good-b")) return { sub: "sub-b", email: "b@example.nl", name: "Bram" };
  throw new Error("bad");
};

let server, base;
beforeAll(async () => {
  const handler = createApp({ db: openDb(), verifyGoogle: verify, allowedOrigins: ["https://ok.example"], authRateLimit: 1000, rateLimit: 10000 });
  server = http.createServer(handler);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => new Promise((r) => server.close(r)));

async function call(method, path, { token, body, headers } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get("content-type") || "";
  return { status: res.status, headers: res.headers, json: ct.includes("json") ? await res.json() : null, res };
}
async function login(cred) {
  const r = await call("POST", "/api/auth/google", { body: { credential: cred } });
  return r.json.token;
}
const trip = (over = {}) => ({
  wagonType: "puck",
  startedAt: new Date(Date.now() - 600000).toISOString(),
  endedAt: new Date().toISOString(),
  costCents: 250,
  photo: PNG,
  ...over,
});

describe("auth", () => {
  it("weigt een ongeldig Google-token", async () => {
    const r = await call("POST", "/api/auth/google", { body: { credential: "x".repeat(30) } });
    expect(r.status).toBe(401);
  });
  it("weigt een ontbrekend token", async () => {
    expect((await call("POST", "/api/auth/google", { body: {} })).status).toBe(400);
  });
  it("logt in, geeft sessietoken en toont /api/me", async () => {
    const r = await call("POST", "/api/auth/google", { body: { credential: "good-a" + "x".repeat(20) } });
    expect(r.status).toBe(200);
    expect(r.json.user.email).toBe("a@example.nl");
    const me = await call("GET", "/api/me", { token: r.json.token });
    expect(me.json.user.name).toBe("Anna");
  });
  it("tweede login geeft dezelfde gebruiker", async () => {
    const a = await call("POST", "/api/auth/google", { body: { credential: "good-a" + "y".repeat(20) } });
    const b = await call("POST", "/api/auth/google", { body: { credential: "good-a" + "z".repeat(20) } });
    expect(a.json.user.id).toBe(b.json.user.id);
  });
  it("weigt verzoeken zonder of met onbekend sessietoken", async () => {
    expect((await call("GET", "/api/me")).status).toBe(401);
    expect((await call("GET", "/api/me", { token: "a".repeat(43) })).status).toBe(401);
  });
  it("uitloggen maakt de sessie ongeldig", async () => {
    const t = await login("good-a" + "q".repeat(20));
    await call("POST", "/api/auth/logout", { token: t });
    expect((await call("GET", "/api/me", { token: t })).status).toBe(401);
  });
});

describe("ritten", () => {
  it("vereist inloggen", async () => {
    expect((await call("POST", "/api/trips", { body: trip() })).status).toBe(401);
  });
  it("slaat een rit met foto op en toont hem in de lijst", async () => {
    const t = await login("good-a" + "1".repeat(20));
    const r = await call("POST", "/api/trips", { token: t, body: trip() });
    expect(r.status).toBe(201);
    const list = await call("GET", "/api/trips", { token: t });
    const found = list.json.trips.find((x) => x.id === r.json.id);
    expect(found.cost_cents).toBe(250);
    expect(found.has_photo).toBe(true);
    expect(found.seconds).toBeGreaterThanOrEqual(599);
  });
  it("eist een foto", async () => {
    const t = await login("good-a" + "2".repeat(20));
    const r = await call("POST", "/api/trips", { token: t, body: trip({ photo: undefined }) });
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch(/foto/i);
  });
  it("weigt een bestand dat geen afbeelding is, ook met image-type", async () => {
    const t = await login("good-a" + "3".repeat(20));
    const fake = "data:image/png;base64," + Buffer.from("<script>alert(1)</script>").toString("base64");
    expect((await call("POST", "/api/trips", { token: t, body: trip({ photo: fake }) })).status).toBe(400);
  });
  it("weigt een te grote foto", async () => {
    const t = await login("good-a" + "4".repeat(20));
    const big = "data:image/png;base64," + Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(2.2 * 1024 * 1024)]).toString("base64");
    expect([400, 413]).toContain((await call("POST", "/api/trips", { token: t, body: trip({ photo: big }) })).status);
  });
  it("valideert type, tijden en bedrag", async () => {
    const t = await login("good-a" + "5".repeat(20));
    const bad = [
      trip({ wagonType: "Tank!" }),
      trip({ endedAt: new Date(Date.now() - 3600000 * 2).toISOString() }),
      trip({ endedAt: new Date(Date.now() + 3600000).toISOString() }),
      trip({ costCents: -5 }),
      trip({ costCents: 12.5 }),
      trip({ startedAt: "nope" }),
    ];
    for (const b of bad) expect((await call("POST", "/api/trips", { token: t, body: b })).status).toBe(400);
  });
  it("laat gebruikers elkaars ritten en foto's niet zien", async () => {
    const a = await login("good-a" + "6".repeat(20));
    const b = await login("good-b" + "6".repeat(20));
    const r = await call("POST", "/api/trips", { token: a, body: trip() });
    expect((await call("GET", "/api/trips", { token: b })).json.trips.find((x) => x.id === r.json.id)).toBeUndefined();
    expect((await call("GET", `/api/trips/${r.json.id}/photo`, { token: b })).status).toBe(404);
    const own = await call("GET", `/api/trips/${r.json.id}/photo`, { token: a });
    expect(own.status).toBe(200);
    expect(own.headers.get("content-type")).toBe("image/png");
  });
});

describe("meldingen", () => {
  it("maakt een melding met MEL-nummer en toont hem", async () => {
    const t = await login("good-a" + "7".repeat(20));
    const r = await call("POST", "/api/reports", { token: t, body: { category: "Schade", message: "Wiel zit los", context: "Puck, Coolsingel", photo: PNG } });
    expect(r.status).toBe(201);
    expect(r.json.id).toMatch(/^MEL-[0-9A-F]{4}$/);
    const list = await call("GET", "/api/reports", { token: t });
    expect(list.json.reports[0].message).toBe("Wiel zit los");
    expect((await call("GET", `/api/reports/${r.json.id}/photo`, { token: t })).status).toBe(200);
  });
  it("koppelt de melding aan het account van de melder, ook als het verzoek andere gegevens opgeeft", async () => {
    const t = await login("good-a" + "9".repeat(20));
    const r = await call("POST", "/api/reports", { token: t, body: { category: "Schade", message: "Kapot", reporterEmail: "nep@example.nl", reporter_email: "nep@example.nl" } });
    expect(r.json.reporter).toEqual({ name: "Anna", email: "a@example.nl" });
    const list = await call("GET", "/api/reports", { token: t });
    const mine = list.json.reports.find((x) => x.id === r.json.id);
    expect(mine.reporter_email).toBe("a@example.nl");
    expect(mine.reporter_name).toBe("Anna");
  });
  it("meldingen zonder inloggen worden geweigerd", async () => {
    expect((await call("POST", "/api/reports", { body: { category: "Schade", message: "Kapot" } })).status).toBe(401);
  });
  it("werkt zonder foto, maar valideert categorie en toelichting", async () => {
    const t = await login("good-a" + "8".repeat(20));
    expect((await call("POST", "/api/reports", { token: t, body: { category: "Anders", message: "Kort bericht" } })).status).toBe(201);
    expect((await call("POST", "/api/reports", { token: t, body: { category: "Schade", message: "" } })).status).toBe(201);
    expect((await call("POST", "/api/reports", { token: t, body: { category: "Onzin", message: "Kort bericht" } })).status).toBe(400);
    expect((await call("POST", "/api/reports", { token: t, body: { category: "Anders", message: "  " } })).status).toBe(400);
  });
});

describe("account verwijderen", () => {
  it("vereist inloggen", async () => {
    expect((await call("DELETE", "/api/me")).status).toBe(401);
  });
  it("verwijdert account, sessie, ritten, meldingen en foto's, en laat anderen met rust", async () => {
    const del = await login("good-a" + "d".repeat(20));
    const other = await login("good-b" + "d".repeat(20));
    const trip1 = await call("POST", "/api/trips", { token: del, body: trip() });
    const rep = await call("POST", "/api/reports", { token: del, body: { category: "Schade", message: "Kapot", photo: PNG } });
    const otherTrip = await call("POST", "/api/trips", { token: other, body: trip() });
    const me = await call("GET", "/api/me", { token: del });

    const r = await call("DELETE", "/api/me", { token: del });
    expect(r.status).toBe(200);

    expect((await call("GET", "/api/me", { token: del })).status).toBe(401); // sessie is weg
    // opnieuw inloggen geeft een nieuw, leeg account
    const again = await call("POST", "/api/auth/google", { body: { credential: "good-a" + "e".repeat(20) } });
    expect(again.json.user.id).not.toBe(me.json.user.id);
    const t2 = again.json.token;
    expect((await call("GET", "/api/trips", { token: t2 })).json.trips).toEqual([]);
    expect((await call("GET", "/api/reports", { token: t2 })).json.reports).toEqual([]);
    expect((await call("GET", `/api/trips/${trip1.json.id}/photo`, { token: t2 })).status).toBe(404);
    expect((await call("GET", `/api/reports/${rep.json.id}/photo`, { token: t2 })).status).toBe(404);

    // de andere gebruiker is niet geraakt
    expect((await call("GET", `/api/trips/${otherTrip.json.id}/photo`, { token: other })).status).toBe(200);
  });
});

describe("algemeen", () => {
  it("health en onbekende routes", async () => {
    expect((await call("GET", "/api/health")).json.ok).toBe(true);
    expect((await call("GET", "/api/nope")).status).toBe(404);
  });
  it("CORS alleen voor toegestane origins", async () => {
    const ok = await call("GET", "/api/health", { headers: { Origin: "https://ok.example" } });
    expect(ok.headers.get("access-control-allow-origin")).toBe("https://ok.example");
    const no = await call("GET", "/api/health", { headers: { Origin: "https://evil.example" } });
    expect(no.headers.get("access-control-allow-origin")).toBeNull();
  });
  it("ongeldige JSON geeft 400", async () => {
    const res = await fetch(base + "/api/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{kapot" });
    expect(res.status).toBe(400);
  });
  it("beperkt het aantal inlogpogingen", async () => {
    const h = http.createServer(createApp({ db: openDb(), verifyGoogle: verify, authRateLimit: 3 }));
    await new Promise((r) => h.listen(0, "127.0.0.1", r));
    const u = `http://127.0.0.1:${h.address().port}/api/auth/google`;
    const codes = [];
    for (let i = 0; i < 5; i++) codes.push((await fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential: "x".repeat(30) }) })).status);
    await new Promise((r) => h.close(r));
    expect(codes).toContain(429);
  });
});
