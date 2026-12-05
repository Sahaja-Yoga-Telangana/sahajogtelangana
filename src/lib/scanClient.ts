// Browser helpers for reading seekers off a photo or PDF of a registration sheet.

export type ScannedSeeker = {
  id: string;
  name: string;
  phone: string;
  city: string;
  email: string;
  preferredLanguage: string;
  notes: string;
};

const MAX_SIDE = 2000;
export const MAX_PDF_BYTES = 3 * 1024 * 1024;

export function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}

/** Phone photos are often 5–10 MB: scale to at most 2000px and re-encode as JPEG so the upload stays small. */
export async function shrinkImage(file: File): Promise<string> {
  const original = await readAsDataUrl(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not open the image.'));
      el.src = original;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return original;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    // HEIC and other formats the browser can't draw: send as is and let the server decide.
    return original;
  }
}

/** Sends a photo or PDF to /api/ocr and returns the seekers it found (possibly none). Throws with a readable message. */
export async function extractSeekers(dataUri: string, fileType: 'image' | 'pdf'): Promise<ScannedSeeker[]> {
  const res = await fetch('/api/ocr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: dataUri, fileType }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      res.status === 413
        ? 'This file is too large to scan. Please use a smaller photo.'
        : data?.message && res.status < 500
          ? data.message
          : 'We could not read this sheet right now.'
    );
  }
  return (Array.isArray(data?.data) ? data.data : []).map((s: any, i: number) => ({
    id: String(s.id || `scan-${Date.now()}-${i}`),
    name: String(s.name || ''),
    phone: String(s.phone || ''),
    city: String(s.city || ''),
    email: String(s.email || ''),
    preferredLanguage: String(s.preferredLanguage || 'English'),
    notes: String(s.notes || 'Scanned from sheet'),
  }));
}
