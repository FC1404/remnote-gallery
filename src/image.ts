// Store only a bounded thumbnail. Avoid sending the original file or EXIF data to RemNote.
export async function thumbnail(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif|avif|bmp)$/i.test(file.type))
    throw Error('Bitte ein PNG-, JPEG-, WebP-, GIF-, AVIF- oder BMP-Bild wählen.');
  if (file.size > 20 * 1024 * 1024) throw Error('Das Bild darf höchstens 20 MB groß sein.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      throw Error('Das Bild konnte nicht gelesen werden.');
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Bildverarbeitung nicht verfügbar.');
    for (const max of [1200, 900, 640, 420]) {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/webp', 0.86);
      if (data.startsWith('data:image/') && data.length < 360000) return data;
    }
    throw Error('Bild zu groß. Bitte ein kleineres Bild wählen.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
