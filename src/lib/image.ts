/** Longest side we send for analysis. Vendors need well under this; it keeps uploads small. */
const MAX_SIDE = 2048;

/**
 * Re-encodes a picked photo as a JPEG of at most MAX_SIDE px, so phone photos
 * (WebP, huge JPEGs, etc.) meet the backend's "JPEG/PNG under 10 MB" rule.
 * Falls back to the original file when the browser can't decode it.
 */
export async function toUploadableJpeg(file: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    return jpeg ?? file;
  } catch {
    return file;
  }
}
