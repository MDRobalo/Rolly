import { useState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { MapCanvas } from "./MapCanvas.jsx";
import { GOOGLE_MAPS_API_KEY, MAP_CENTER, MAP_STYLE, TYPES } from "../lib/constants.js";
import { C } from "../lib/theme.js";

export function GoogleMapCanvas({ pins, onPinClick, dimmed, userPos, focus, pickMode, onPickLocation, userDraggable, onUserDrag }) {
  const mapDivRef = useRef(null);
  const mapObjRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;
  const onDragRef = useRef(onUserDrag);
  onDragRef.current = onUserDrag;
  const searchMarkerRef = useRef(null);
  const [status, setStatus] = useState(GOOGLE_MAPS_API_KEY ? "loading" : "no-key"); // no-key | loading | ready | error

  // Load the Google Maps script once.
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) return;
    if (window.google && window.google.maps) {
      setStatus("ready");
      return;
    }
    const existing = document.getElementById("rolly-gmaps-script");
    if (existing) {
      existing.addEventListener("load", () => setStatus("ready"));
      existing.addEventListener("error", () => setStatus("error"));
      return;
    }
    const script = document.createElement("script");
    script.id = "rolly-gmaps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`;
    script.async = true;
    script.onload = () => setStatus("ready");
    script.onerror = () => setStatus("error");
    document.head.appendChild(script);
  }, []);

  // Create the map once, then keep markers in sync with pins/dimmed.
  useEffect(() => {
    if (status !== "ready" || !mapDivRef.current) return;
    const g = window.google.maps;

    if (!mapObjRef.current) {
      mapObjRef.current = new g.Map(mapDivRef.current, {
        center: MAP_CENTER,
        zoom: 15,
        disableDefaultUI: true,
        zoomControl: true,
        zoomControlOptions: { position: g.ControlPosition.RIGHT_BOTTOM },
        styles: MAP_STYLE,
      });
    }

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    if (pins) {
      pins.forEach((p) => {
        const t = TYPES[p.type];
        const marker = new g.Marker({
          position: p.position,
          map: mapObjRef.current,
          label: { text: t.age.replace(" jaar", ""), color: "#fff", fontSize: "10px", fontWeight: "700" },
          icon: {
            path: g.SymbolPath.CIRCLE,
            scale: 16,
            fillColor: p.busy ? C.lineLight : C.ink,
            fillOpacity: 1,
            strokeColor: p.busy ? C.line : C.amber,
            strokeWeight: 2,
          },
        });
        if (!p.busy) marker.addListener("click", () => onPinClick(p));
        markersRef.current.push(marker);
      });
    }
  }, [status, pins]);

  // Eigen locatie (blauwe stip)
  useEffect(() => {
    if (status !== "ready" || !mapObjRef.current) return;
    const g = window.google.maps;
    if (!userPos) {
      if (userMarkerRef.current) { userMarkerRef.current.setMap(null); userMarkerRef.current = null; }
      return;
    }
    if (!userMarkerRef.current) {
      userMarkerRef.current = new g.Marker({
        map: mapObjRef.current,
        clickable: false,
        zIndex: 999,
        title: "Jouw locatie",
        icon: { path: g.SymbolPath.CIRCLE, scale: 8, fillColor: "#2F6FDE", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 },
      });
      userMarkerRef.current.addListener("dragend", (e) => {
        if (onDragRef.current && e.latLng) onDragRef.current({ lat: e.latLng.lat(), lng: e.latLng.lng() });
      });
    }
    userMarkerRef.current.setPosition(userPos);
    userMarkerRef.current.setOptions({ draggable: !!userDraggable, clickable: !!userDraggable, cursor: userDraggable ? "grab" : undefined });
  }, [status, userPos, userDraggable]);

  // "Kies locatie op de kaart": tik op de kaart om je locatie daar te zetten.
  useEffect(() => {
    if (status !== "ready" || !mapObjRef.current) return;
    const map = mapObjRef.current;
    map.setOptions({ draggableCursor: pickMode ? "crosshair" : null });
    if (!pickMode) return;
    const l = map.addListener("click", (e) => {
      if (e.latLng && onPickRef.current) onPickRef.current({ lat: e.latLng.lat(), lng: e.latLng.lng() });
    });
    return () => l.remove();
  }, [status, pickMode]);

  // Kaart verplaatsen na zoeken of op "mijn locatie"
  useEffect(() => {
    if (status !== "ready" || !mapObjRef.current || !focus) return;
    const g = window.google.maps;
    const map = mapObjRef.current;
    if (focus.points && focus.points.length > 0) {
      const bounds = new g.LatLngBounds();
      bounds.extend({ lat: focus.lat, lng: focus.lng });
      focus.points.forEach((pt) => bounds.extend(pt));
      map.fitBounds(bounds, { top: 110, right: 70, bottom: 190, left: 70 });
      g.event.addListenerOnce(map, "idle", () => { if (map.getZoom() > 17) map.setZoom(17); });
    } else {
      map.panTo({ lat: focus.lat, lng: focus.lng });
      map.setZoom(focus.zoom || 16);
    }
    if (searchMarkerRef.current) { searchMarkerRef.current.setMap(null); searchMarkerRef.current = null; }
    if (focus.marker) {
      searchMarkerRef.current = new g.Marker({
        position: { lat: focus.lat, lng: focus.lng },
        map: mapObjRef.current,
        clickable: false,
        title: focus.label || "Gezocht adres",
        zIndex: 998,
      });
    }
  }, [status, focus]);

  if (status === "no-key" || status === "error") {
    return <MapCanvas pins={pins} onPinClick={onPinClick} dimmed={dimmed} focus={focus} />;
  }

  return (
    <div className="relative w-full h-full">
      <div ref={mapDivRef} className="w-full h-full" />
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: C.paperDeep }}>
          <Loader2 size={22} className="animate-spin" style={{ color: C.moss }} />
        </div>
      )}
      {dimmed && <div className="absolute inset-0 pointer-events-none" style={{ background: `${C.ink}33` }} />}
    </div>
  );
}
