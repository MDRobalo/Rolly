// Verkleint een foto in de browser (max. 1280 px, JPEG) en geeft een data-URL terug.
// Telefoonfoto's zijn vaak enkele MB groot; zo blijft het uploaden snel en binnen de limiet van de server.
export async function shrinkImage(file, max = 1280, quality = 0.8) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  if (bitmap.close) bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}
