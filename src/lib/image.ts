import { MAX_IMAGE_CHARS } from "./types";

/** Redimensiona y comprime en el navegador antes de guardar en n8n. */
export async function compressImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png"].includes(file.type)) throw new Error("Solo se admiten imágenes JPG, JPEG o PNG.");
  if (file.size > 8 * 1024 * 1024) throw new Error("El archivo supera los 8 MB.");
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("No se pudo leer la imagen."); });
  for (const side of [240, 180, 128, 96]) {
    const k = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * k));
    canvas.height = Math.max(1, Math.round(bitmap.height * k));
    const ctx = canvas.getContext("2d")!;
    if (file.type === "image/png") {
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const png = canvas.toDataURL("image/png");
      if (png.length <= MAX_IMAGE_CHARS) return png;
    }
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const jpg = canvas.toDataURL("image/jpeg", 0.8);
    if (jpg.length <= MAX_IMAGE_CHARS) return jpg;
  }
  throw new Error("No se pudo comprimir la imagen lo suficiente.");
}
