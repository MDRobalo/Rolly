import http from "node:http";
import { openDb } from "./db.js";
import { createApp } from "./app.js";
import { makeGoogleVerifier } from "./google.js";

const clientId = process.env.GOOGLE_CLIENT_ID;
if (!clientId) {
  console.error("GOOGLE_CLIENT_ID ontbreekt. Zie de README (sectie Backend).");
  process.exit(1);
}
const port = Number(process.env.PORT || 8787);
const db = openDb(process.env.DB_FILE || "rolly.db");
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "https://mdrobalo.github.io,http://localhost:5173")
  .split(",").map((s) => s.trim()).filter(Boolean);

const handler = createApp({ db, verifyGoogle: makeGoogleVerifier(clientId), allowedOrigins });
http.createServer(handler).listen(port, () => console.log(`Rolly API luistert op poort ${port}`));
