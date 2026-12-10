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

## Notes

Prototype only: passwords live in React state, payments and mail are simulated.
Optional: set `GOOGLE_MAPS_API_KEY` in `src/RollyGo.jsx` to use Google Maps instead of the built-in map.
