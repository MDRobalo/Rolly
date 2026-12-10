# Rolly

Dutch stroller service for parents of children up to 10 years old. Both apps are React prototypes (no backend, no real payments).

- `rolly-go.jsx` - dockless stroller sharing (map, unlock code, ride timer, SEPA incasso afterwards)
- `rolly.jsx` - stroller rental/reservation web app (catalog, booking, iDEAL)

Prototype only: passwords live in React state, payments and mail are simulated.
Optional: set `GOOGLE_MAPS_API_KEY` in `rolly-go.jsx` to use Google Maps instead of the built-in map.
