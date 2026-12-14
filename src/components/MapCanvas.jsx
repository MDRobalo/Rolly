import { useState, useEffect, useRef } from "react";
import { Baby } from "lucide-react";
import { PIN_ICONS, TYPES } from "../lib/constants.js";
import { C } from "../lib/theme.js";

export function MapCanvas({ pins, onPinClick, dimmed, focus }) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  useEffect(() => { if (focus) setPan({ x: 0, y: 0 }); }, [focus]);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });

  const PAN_LIMIT = 240;
  const clamp = (v) => Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, v));

  function handlePointerDown(e) {
    drag.current = { active: true, startX: e.clientX, startY: e.clientY, originX: pan.x, originY: pan.y, moved: false };
    // Pointer capture pas bij echt slepen (zie handlePointerMove); anders slokt de
    // kaart de klik op en kun je pins niet meer aantikken.
  }
  function handlePointerMove(e) {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    const dy = e.clientY - drag.current.startY;
    if (!drag.current.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      drag.current.moved = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (!drag.current.moved) return;
    setPan({ x: clamp(drag.current.originX + dx), y: clamp(drag.current.originY + dy) });
  }
  function endDrag() {
    drag.current.active = false;
    setIsDragging(false);
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ background: C.paperDeep, touchAction: "none", cursor: isDragging ? "grabbing" : "grab" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
    >
      {/* world layer — pans with the drag gesture */}
      <div
        className="absolute inset-0"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
          transition: isDragging ? "none" : "transform 0.2s ease-out",
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" style={{ zIndex: 0 }}>
          <ellipse cx="78" cy="18" rx="26" ry="16" fill={C.water} opacity="0.6" />
          <ellipse cx="18" cy="82" rx="24" ry="20" fill={C.park} opacity="0.7" />
          <ellipse cx="55" cy="70" rx="16" ry="11" fill={C.park} opacity="0.5" />
          {[12, 30, 48, 66, 84].map((y) => (
            <line key={"h" + y} x1="0" y1={y} x2="100" y2={y} stroke="#FFFFFF" strokeWidth="0.6" opacity="0.6" />
          ))}
          {[10, 32, 54, 76, 92].map((x) => (
            <line key={"v" + x} x1={x} y1="0" x2={x} y2="100" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.6" />
          ))}
        </svg>

        {pins &&
          pins.map((p) => {
            const t = TYPES[p.type];
            const Icon = PIN_ICONS[t.icon] || Baby;
            return (
              <button
                key={p.id}
                data-testid="pin"
                data-busy={p.busy ? "true" : "false"}
                onClick={() => { if (drag.current.moved) return; !p.busy && onPinClick(p); }}
                className="absolute flex items-center justify-center rounded-full transition-transform"
                style={{
                  top: p.top,
                  left: p.left,
                  transform: "translate(-50%,-50%)",
                  width: 34,
                  height: 34,
                  background: p.busy ? C.lineLight : C.ink,
                  border: `2px solid ${p.busy ? C.line : C.amber}`,
                  opacity: p.busy ? 0.7 : 1,
                  cursor: p.busy ? "default" : "pointer",
                  zIndex: 5,
                }}
                aria-label={`${t.name} — ${t.age}`}
              >
                <Icon size={15} color={p.busy ? C.inkSoft : "#fff"} />
              </button>
            );
          })}
      </div>

      {dimmed && <div className="absolute inset-0 pointer-events-none" style={{ background: `${C.ink}33`, zIndex: 1 }} />}

      {/* you-are-here — stays fixed in the viewport, doesn't pan with the map */}
      <div className="absolute pointer-events-none" style={{ top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 2 }}>
        <span
          className="absolute rounded-full"
          style={{ width: 16, height: 16, top: -4, left: -4, background: C.moss, opacity: 0.5, animation: "rollyPulse 2s ease-out infinite" }}
        />
        <span className="block rounded-full" style={{ width: 12, height: 12, background: C.moss, border: "2px solid #fff" }} />
      </div>
    </div>
  );
}
