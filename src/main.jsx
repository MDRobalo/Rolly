import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import RollyGo from "./RollyGo.jsx";
import Rolly from "./Rolly.jsx";

// "/" or "#/go" -> Rolly Go (sharing app), "#/rental" -> Rolly (reservation app)
function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash === "#/rental" ? <Rolly /> : <RollyGo />;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
