# Rolly

Dutch stroller service for parents of children up to 10 years old. Both apps are React prototypes (no backend, no real payments).

- `src/RollyGo.jsx` - dockless stroller sharing (map, unlock code, ride timer, SEPA incasso afterwards). Opens at `/`.
- `src/Rolly.jsx` - stroller rental/reservation web app (catalog, booking, iDEAL). Opens at `/#/rental`.

## Run locally

```
npm install
npm run dev
```

Build: `npm run build`.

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
