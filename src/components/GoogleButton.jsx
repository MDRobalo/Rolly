import { useState, useEffect, useRef } from "react";
import { GOOGLE_CLIENT_ID } from "../lib/constants.js";

let gsiPromise = null;

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "https://accounts.google.com/gsi/client";
      el.async = true;
      el.onload = resolve;
      el.onerror = () => { gsiPromise = null; reject(new Error("gsi")); };
      document.head.appendChild(el);
    });
  }
  return gsiPromise;
}

export function GoogleButton({ onCredential, label = "signin_with" }) {
  const ref = useRef(null);
  const cbRef = useRef(onCredential);
  cbRef.current = onCredential;
  const [status, setStatus] = useState(GOOGLE_CLIENT_ID ? "loading" : "off"); // off | loading | ready | error
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !ref.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (resp) => cbRef.current(resp.credential),
        });
        window.google.accounts.id.renderButton(ref.current, {
          type: "standard", theme: "outline", size: "large", shape: "pill", text: label, width: 280, locale: "nl",
        });
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => { cancelled = true; };
  }, [label]);
  if (status === "off") {
    return (
      <p className="text-xs" style={{ color: "#6b7a70" }}>
        Inloggen met Google is nog niet ingesteld (VITE_GOOGLE_CLIENT_ID ontbreekt).
      </p>
    );
  }
  return (
    <div>
      <div ref={ref} style={{ minHeight: 44 }} />
      {status === "error" && (
        <p className="text-xs" style={{ color: "#B85C38" }}>Google kon niet geladen worden. Controleer je verbinding.</p>
      )}
    </div>
  );
}
