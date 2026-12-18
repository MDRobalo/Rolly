import { createHash, randomBytes, randomUUID } from "node:crypto";
import { parsePhoto, MAX_PHOTO_BYTES } from "./photo.js";

const SESSION_MS = 30 * 24 * 3600 * 1000;
const WAGON_TYPE = /^[a-z0-9_-]{2,30}$/;
const CATEGORIES = new Set(["Schade", "Vervuild", "Slot of code werkt niet", "Anders"]);
const BODY_LIMIT = Math.ceil(MAX_PHOTO_BYTES * 1.4) + 4096;

const sha = (s) => createHash("sha256").update(s).digest("hex");

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let tooBig = false;
    req.on("data", (c) => {
      size += c.length;
      if (tooBig) return; // rest van de body weggooien, zodat we netjes 413 kunnen antwoorden
      if (size > BODY_LIMIT) {
        tooBig = true;
        chunks.length = 0;
        reject(new HttpError(413, "Verzoek is te groot."));
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      if (tooBig) return;
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new HttpError(400, "Ongeldige JSON."));
      }
    });
    req.on("error", reject);
  });
}

// Eenvoudige rate limiter per IP en minuut (geheugen; voldoende voor één instantie).
function makeLimiter(max, windowMs = 60000) {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    const h = hits.get(key);
    if (!h || now > h.reset) {
      hits.set(key, { n: 1, reset: now + windowMs });
      if (hits.size > 5000) for (const [k, v] of hits) if (now > v.reset) hits.delete(k);
      return true;
    }
    h.n += 1;
    return h.n <= max;
  };
}

export function createApp({ db, verifyGoogle, allowedOrigins = [], rateLimit = 120, authRateLimit = 20 }) {
  const limitAll = makeLimiter(rateLimit);
  const limitAuth = makeLimiter(authRateLimit);

  function corsHeaders(req) {
    const origin = req.headers.origin;
    const h = { Vary: "Origin" };
    if (origin && (allowedOrigins.includes("*") || allowedOrigins.includes(origin))) {
      h["Access-Control-Allow-Origin"] = origin;
      h["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
      h["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS";
      h["Access-Control-Max-Age"] = "600";
    }
    return h;
  }

  function authUser(req) {
    const m = /^Bearer ([A-Za-z0-9_-]{20,})$/.exec(req.headers.authorization || "");
    if (!m) throw new HttpError(401, "Niet ingelogd.");
    const row = db
      .prepare(
        `SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`
      )
      .get(sha(m[1]), Date.now());
    if (!row) throw new HttpError(401, "Sessie verlopen. Log opnieuw in.");
    return row;
  }

  const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name });

  const routes = {
    "GET /api/health": async () => ({ ok: true }),

    "POST /api/auth/google": async (req) => {
      const body = await readJson(req);
      if (typeof body.credential !== "string" || body.credential.length < 20) throw new HttpError(400, "Token ontbreekt.");
      let info;
      try {
        info = await verifyGoogle(body.credential);
      } catch {
        throw new HttpError(401, "Google-token is ongeldig.");
      }
      let user = db.prepare("SELECT id, email, name FROM users WHERE google_sub = ?").get(info.sub);
      if (user) {
        db.prepare("UPDATE users SET email = ?, name = ? WHERE id = ?").run(info.email, info.name, user.id);
        user = { id: user.id, email: info.email, name: info.name };
      } else {
        user = { id: randomUUID(), email: info.email, name: info.name };
        db.prepare("INSERT INTO users (id, google_sub, email, name, created_at) VALUES (?,?,?,?,?)").run(
          user.id, info.sub, user.email, user.name, new Date().toISOString()
        );
      }
      const token = randomBytes(32).toString("base64url");
      db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
      db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?,?,?)").run(sha(token), user.id, Date.now() + SESSION_MS);
      return { status: 200, body: { token, user: publicUser(user) } };
    },

    "POST /api/auth/logout": async (req) => {
      const m = /^Bearer (\S+)$/.exec(req.headers.authorization || "");
      if (m) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(m[1]));
      return { ok: true };
    },

    "GET /api/me": async (req) => ({ user: publicUser(authUser(req)) }),

    // Account verwijderen: gebruiker, sessies, ritten, meldingen en foto's gaan weg (ON DELETE CASCADE).
    "DELETE /api/me": async (req) => {
      const u = authUser(req);
      db.prepare("DELETE FROM users WHERE id = ?").run(u.id);
      return { ok: true };
    },

    "GET /api/trips": async (req) => {
      const u = authUser(req);
      const rows = db
        .prepare(
          `SELECT id, wagon_type, started_at, ended_at, seconds, cost_cents, photo IS NOT NULL AS has_photo
           FROM trips WHERE user_id = ? ORDER BY created_at DESC LIMIT 200`
        )
        .all(u.id);
      return { trips: rows.map((r) => ({ ...r, has_photo: !!r.has_photo })) };
    },

    "POST /api/trips": async (req) => {
      const u = authUser(req);
      const b = await readJson(req);
      if (typeof b.wagonType !== "string" || !WAGON_TYPE.test(b.wagonType)) throw new HttpError(400, "Onbekend wagentype.");
      const s = Date.parse(b.startedAt);
      const e = Date.parse(b.endedAt);
      if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) throw new HttpError(400, "Ongeldige begin- of eindtijd.");
      if (e > Date.now() + 5 * 60000) throw new HttpError(400, "Eindtijd ligt in de toekomst.");
      if (!Number.isInteger(b.costCents) || b.costCents < 0 || b.costCents > 100000) throw new HttpError(400, "Ongeldig bedrag.");
      const photo = parsePhoto(b.photo);
      if (!photo) throw new HttpError(400, "Een foto van de geparkeerde wagen is verplicht.");
      const id = randomUUID();
      db.prepare(
        `INSERT INTO trips (id, user_id, wagon_type, started_at, ended_at, seconds, cost_cents, photo, photo_mime, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?)`
      ).run(id, u.id, b.wagonType, new Date(s).toISOString(), new Date(e).toISOString(), Math.round((e - s) / 1000), b.costCents, photo.buf, photo.mime, new Date().toISOString());
      return { status: 201, body: { id } };
    },

    "GET /api/reports": async (req) => {
      const u = authUser(req);
      const rows = db
        .prepare("SELECT id, category, context, message, reporter_name, reporter_email, created_at FROM reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 200")
        .all(u.id);
      return { reports: rows };
    },

    "POST /api/reports": async (req) => {
      const u = authUser(req);
      const b = await readJson(req);
      if (!CATEGORIES.has(b.category)) throw new HttpError(400, "Onbekende soort melding.");
      const message = typeof b.message === "string" ? b.message.trim() : "";
      if (message.length > 2000) throw new HttpError(400, "Toelichting mag maximaal 2000 tekens zijn.");
      if (b.category === "Anders" && message.length < 3) throw new HttpError(400, "Vertel kort wat er aan de hand is.");
      const context = typeof b.context === "string" ? b.context.slice(0, 200) : null;
      const photo = parsePhoto(b.photo);
      const id = "MEL-" + randomBytes(3).toString("hex").slice(0, 4).toUpperCase();
      // Gegevens van de melder komen van het account op de server, niet uit het verzoek, zodat ze niet te vervalsen zijn.
      db.prepare(
        `INSERT INTO reports (id, user_id, category, context, message, photo, photo_mime, reporter_name, reporter_email, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?)`
      ).run(id, u.id, b.category, context, message, photo ? photo.buf : null, photo ? photo.mime : null, u.name || "", u.email, new Date().toISOString());
      return { status: 201, body: { id, reporter: { name: u.name || "", email: u.email } } };
    },
  };

  // Foto's zijn alleen voor de eigenaar zichtbaar.
  async function photoRoute(req, res, kind, id) {
    const u = authUser(req);
    const table = kind === "trips" ? "trips" : "reports";
    const row = db.prepare(`SELECT photo, photo_mime FROM ${table} WHERE id = ? AND user_id = ?`).get(id, u.id);
    if (!row || !row.photo) throw new HttpError(404, "Niet gevonden.");
    res.writeHead(200, {
      ...corsHeaders(req),
      "Content-Type": row.photo_mime,
      "Content-Length": row.photo.length,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(Buffer.from(row.photo));
  }

  return async function handler(req, res) {
    const send = (status, body) => {
      const data = JSON.stringify(body);
      res.writeHead(status, {
        ...corsHeaders(req),
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(data),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      });
      res.end(data);
    };
    try {
      const url = new URL(req.url, "http://localhost");
      if (req.method === "OPTIONS") {
        res.writeHead(204, corsHeaders(req));
        return res.end();
      }
      const ip = req.socket.remoteAddress || "?";
      if (!limitAll(ip)) throw new HttpError(429, "Te veel verzoeken. Probeer het zo opnieuw.");
      if (url.pathname.startsWith("/api/auth/") && !limitAuth(ip)) throw new HttpError(429, "Te veel inlogpogingen.");

      const pm = /^\/api\/(trips|reports)\/([A-Za-z0-9-]{3,40})\/photo$/.exec(url.pathname);
      if (pm && req.method === "GET") return await photoRoute(req, res, pm[1], pm[2]);

      const route = routes[`${req.method} ${url.pathname}`];
      if (!route) throw new HttpError(404, "Niet gevonden.");
      const out = await route(req);
      if (out && out.status) send(out.status, out.body);
      else send(200, out);
    } catch (err) {
      if (err instanceof HttpError) return send(err.status, { error: err.message });
      if (err && err.status) return send(err.status, { error: err.message });
      console.error(err);
      send(500, { error: "Er ging iets mis op de server." });
    }
  };
}
