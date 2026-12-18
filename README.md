# Rolly

Dutch stroller service for parents of children up to 10 years old. Both apps are React prototypes (no backend, no real payments).

- `src/RollyGo.jsx` - dockless stroller sharing (map, unlock code, ride timer, SEPA incasso afterwards). Opens at `/`.
- `src/Rolly.jsx` - stroller rental/reservation web app (catalog, booking, iDEAL). Opens at `/#rental`.

## Run locally

```
npm install
npm run dev
```

Build: `npm run build`.

## Testen

- `npm run lint` — ESLint (vangt o.a. niet-bestaande variabelen en hook-fouten)
- `npm test` — unit tests (Vitest) voor de hulpfuncties in `src/lib`
- `npm run test:e2e` — browsertests (Playwright) voor kaart, inloggen, registreren en een volledige rit. Bouwt de app zelf en draait op de getekende kaart, zonder Google-sleutels.
  Eerste keer: `npx playwright install chromium`.

## Structuur

- `src/lib/` — hulpfuncties en gegevens (validatie, formattering, afstanden, API-aanroepen, constanten)
- `src/components/` — kaartcomponenten en kleine UI-onderdelen; `components/map/` zijn de lagen over de kaart
- `src/views/` — schermen (rit, betaling, bonnetje, ritten, over, registreren) en de header
- `src/RollyGo.jsx` — de hoofdcomponent met alle toestand en logica
- `tests/unit`, `tests/e2e` — tests

Stack: Vite, React 18, Tailwind CSS 4, lucide-react.

## Google-login

1. Maak in console.cloud.google.com een OAuth 2.0 Client ID (type "Web application").
2. Zet bij "Authorized JavaScript origins" het adres van de app (bijv. `http://localhost:5173` en je Pages-URL).
3. Lokaal: kopieer `.env.example` naar `.env` en vul `VITE_GOOGLE_CLIENT_ID` in.
4. Online: GitHub repo -> Settings -> Secrets and variables -> Actions -> Variables -> `VITE_GOOGLE_CLIENT_ID`.

Het ID-token wordt in de browser uitgelezen (prototype); een echte backend moet het token verifieren.

## Online zetten (GitHub Pages)

Repo -> Settings -> Pages -> Source: "GitHub Actions". Elke push naar `main` bouwt en publiceert de app (`.github/workflows/deploy.yml`).
Let op: Pages op een privé-repo vereist een betaald GitHub-plan.

## Notes

Prototype only: passwords live in React state, payments and mail are simulated.
Optional: set `GOOGLE_MAPS_API_KEY` in `src/RollyGo.jsx` to use Google Maps instead of the built-in map.


## Functies voor reizigers

- **Tarief vooraf**: bij elke wagen staan voorbeeldkosten (10, 30 en 60 minuten) voordat je ontgrendelt.
- **Reserveren**: een ingelogde gebruiker met geverifieerde bank kan een wagen 10 minuten gratis vasthouden (`src/lib/pricing.js`, `RESERVE_SECONDS`).
- **Foto bij inleveren**: een rit kan pas worden beëindigd met een foto van de geparkeerde wagen; de foto staat op het bonnetje.
- **Meldingen horen bij een account**: je moet ingelogd zijn om te melden; naam en e-mailadres van je account gaan mee. Met de backend komen die gegevens van het account op de server, niet uit het verzoek.
- **Hulp en meldingen**: via "Hulp nodig?" meld je schade, vervuiling of een slot dat niet werkt. Meldingen staan onder "Mijn ritten". Dit is nog een prototype: er is geen backend, dus er wordt niets verstuurd.
- **Profiel** (alleen ingelogd, via het menu): menu naar Kaart, Mijn ritten, Instellingen, Handleiding en Over Rolly, plus de knop Uitloggen.
- **Instellingen**: je gegevens bekijken of bewerken en je account verwijderen (bevestigen door VERWIJDER te typen). Met de backend verwijdert `DELETE /api/me` ook de ritten, meldingen en foto's op de server.
- **Handleiding**: zeven stappen, de tarieven (uit dezelfde gegevens als de app) en veelgestelde vragen.
- **Installeerbaar (PWA)**: `public/manifest.webmanifest`, iconen en `public/sw.js`. De service worker wordt alleen in de productiebuild geregistreerd.

## Nog niet gebouwd (vereist een backend of externe partijen)

Echte accounts en tokenverificatie, echte betalingen (bijv. Mollie of Stripe SEPA), beheer van het wagenpark, en verzekering en juridische afspraken.


## Backend (map `server/`)

Een kleine API met Node 22 (ingebouwde SQLite, geen native pakketten):

- Inloggen alleen via Google: de server controleert het ID-token (handtekening, vervaltijd en of het voor ons Client ID is) en geeft een eigen sessietoken (30 dagen, alleen de hash staat in de database).
- Ritten (met verplichte foto), meldingen (foto optioneel) en foto's zijn alleen zichtbaar voor de eigenaar.
- Foto's worden gecontroleerd op echt JPEG/PNG/WebP (aan de bytes, niet aan de opgegeven naam) en maximaal 2 MB. De app verkleint foto's vooraf tot 1280 px.
- Verzoeken zijn beperkt per IP, en CORS staat alleen de ingestelde sites toe.

Starten:

```bash
GOOGLE_CLIENT_ID=<jouw client id> npm run server          # poort 8787, database rolly.db
# optioneel: PORT, DB_FILE, ALLOWED_ORIGINS="https://mdrobalo.github.io,http://localhost:5173"
```

Koppelen aan de app: zet `VITE_API_URL` (bijvoorbeeld `http://localhost:8787` of de URL waar de server draait) in `.env`, of als repository variable voor de Pages-build. Zonder `VITE_API_URL` blijft de app in demo-modus en staat alles alleen op het apparaat; dat staat ook zo bij "Mijn ritten".

Hosten: de `Dockerfile` werkt op elke container-host (Fly.io, Render, Railway of een eigen server). Koppel een blijvende schijf aan `/data`, anders verdwijnt de database bij een herstart. GitHub Pages kan alleen statische bestanden dienen, dus de server moet ergens anders draaien.

Wat de server **niet** doet: echte betalingen en incasso, wachtwoord-accounts (de wachtwoordvelden in de app blijven demo), en een beheerscherm voor meldingen. Meldingen staan nu in de database en moeten door iemand uitgelezen worden.


## Live zetten in drie stappen

1. **Server hosten.** Kies één van de twee:
   - Fly.io: `fly launch --no-deploy --copy-config`, daarna `fly volumes create rolly_data --size 1 --region ams` en `fly deploy` (zie `fly.toml`).
   - Render: New → Blueprint → deze repo (zie `render.yaml`; een blijvende schijf vraagt een betaald plan).
   Controleer daarna `https://<jouw-server>/api/health`: dat moet `{"ok":true}` geven.
2. **App koppelen.** GitHub → Settings → Secrets and variables → Actions → Variables → nieuwe variabele `VITE_API_URL` met de server-URL (zonder `/` aan het eind). Draai daarna de workflow "Deploy to GitHub Pages" opnieuw.
3. **Google Cloud.**
   - OAuth-client: voeg `https://mdrobalo.github.io` toe als geautoriseerde JavaScript-bron, en jezelf als testgebruiker zolang de app op "Testing" staat.
   - Maps-sleutel: beperk op HTTP-verwijzer (`https://mdrobalo.github.io/*`) en op de API's Maps JavaScript API en Places.
   - Kosten: stel een budgetmelding in (Billing → Budgets & alerts) en een dagquota voor Places.
