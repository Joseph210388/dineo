/**
 * Comprime una imagen del disco antes de subir a Storage.
 * Usa WebP (≈30 % más ligero que JPEG) y cae a JPEG si el navegador no lo soporta.
 * Limita lado y peso para no saturar el almacenamiento.
 * (El nombre se mantiene por compatibilidad con los usos existentes.)
 */

export async function fileToCompressedJpegFile(
  file,
  { maxSide = 1200, quality = 0.8, maxBytes = 450_000 } = {}
) {
  const blob = await fileToCompressedJpegBlob(file, { maxSide, quality, maxBytes });
  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  const baseName = String(file.name || "image")
    .replace(/\.[^.]+$/, "")
    .replace(/[^\w.-]+/g, "_")
    .slice(0, 40);
  return new File([blob], `${baseName || "image"}.${extension}`, { type: blob.type });
}

/** @deprecated Preferir fileToCompressedJpegFile + upload a Storage */
export async function fileToCompressedDataUrl(file, options = {}) {
  const blob = await fileToCompressedJpegBlob(file, options);
  return blobToDataUrl(blob);
}

async function fileToCompressedJpegBlob(file, { maxSide = 1200, quality = 0.8, maxBytes = 450_000 } = {}) {
  if (!file?.type?.startsWith("image/")) {
    throw new Error("Elige un archivo de imagen");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    let side = maxSide;

    // Si aun bajando la calidad pesa demasiado, reducimos también las dimensiones (hasta 3 veces)
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const scale = Math.min(1, side / Math.max(image.width, image.height));
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("No se pudo leer la imagen");
      }
      context.drawImage(image, 0, 0, width, height);

      let currentQuality = quality;
      let blob = await canvasToBlob(canvas, currentQuality);
      while (blob.size > maxBytes && currentQuality > 0.45) {
        currentQuality -= 0.1;
        blob = await canvasToBlob(canvas, currentQuality);
      }
      if (blob.size <= maxBytes) {
        return blob;
      }
      side = Math.round(side * 0.8);
    }

    throw new Error("La imagen pesa demasiado. Usa otra más ligera o una URL.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// Pide WebP; si el navegador devuelve otro formato (p. ej. PNG), usamos JPEG
async function canvasToBlob(canvas, quality) {
  const webp = await canvasToTypedBlob(canvas, "image/webp", quality);
  if (webp?.type === "image/webp") {
    return webp;
  }
  const jpeg = await canvasToTypedBlob(canvas, "image/jpeg", quality);
  if (!jpeg) {
    throw new Error("No se pudo comprimir la imagen");
  }
  return jpeg;
}

function canvasToTypedBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(blob);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo abrir esa imagen"));
    image.src = src;
  });
}
