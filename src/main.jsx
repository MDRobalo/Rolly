import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import RollyGo from "./RollyGo.jsx";
import Rolly from "./Rolly.jsx";

// "/" or "#/go" -> Rolly Go (sharing app), "#rental" -> Rolly (reservation app)
function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  const forced = window.__ROLLY_APP; // gezet in de losse prototype-build
  return forced === "rental" || hash === "#rental" ? <Rolly /> : <RollyGo />;
}

// Installeerbaar maken: service worker alleen in de echte (productie)build en niet tijdens geautomatiseerde tests.
if ("serviceWorker" in navigator && import.meta.env.PROD && !navigator.webdriver) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
