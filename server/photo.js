// Foto's komen binnen als data-URL. We controleren type (aan de hand van de eerste bytes, niet aan de opgegeven
// MIME-waarde) en grootte voordat we iets opslaan.
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

function sniff(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 12 && buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

// Geeft { buf, mime } terug, null als er geen foto is, of gooit een fout met .status = 400.
export function parsePhoto(dataUrl) {
  if (dataUrl === undefined || dataUrl === null || dataUrl === "") return null;
  const bad = (m) => Object.assign(new Error(m), { status: 400 });
  if (typeof dataUrl !== "string") throw bad("Ongeldige foto.");
  const m = /^data:[a-z/+.-]+;base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
  if (!m) throw bad("Ongeldige foto.");
  const buf = Buffer.from(m[1], "base64");
  if (buf.length > MAX_PHOTO_BYTES) throw Object.assign(new Error("Foto is te groot (max 2 MB)."), { status: 413 });
  const mime = sniff(buf);
  if (!mime) throw bad("Alleen JPEG, PNG of WebP-foto's zijn toegestaan.");
  return { buf, mime };
}
