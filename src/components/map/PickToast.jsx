import { C } from "../../lib/theme.js";

export function PickToast({ pickMode, setPickMode }) {
  return (
    <>
      {pickMode && (
        <div
          className="absolute left-4 right-4 sm:left-8 sm:right-auto sm:w-96 rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3"
          style={{ bottom: 146, background: C.ink, color: C.paper, zIndex: 12 }}
          role="status"
        >
          <span className="text-sm">Tik op de kaart om je locatie te zetten.</span>
          <button onClick={() => setPickMode(false)} className="text-sm font-semibold underline whitespace-nowrap">Annuleren</button>
        </div>
      )}
    </>
  );
}
