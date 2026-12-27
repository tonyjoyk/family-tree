/**
 * Header checks for uploaded photos (photos-architecture.md section 2). Only the simple lossy WebP
 * format is accepted: `RIFF`, a length that matches the bytes exactly, `WEBP`, one `VP8 ` chunk and
 * nothing after it. That format has no room for location data (EXIF, XMP), an alpha layer or
 * animation, so a file that passes holds the picture and nothing else.
 *
 * Header only: the picture data itself is not decoded on the server (no decoder in the function).
 * A file whose data is broken past the header passes; it then fails to load on the phone, which
 * shows the figure or letter instead. Production may re-encode on the server (production-readiness.md).
 */

export type WebpInfo = { ok: true; width: number; height: number } | { ok: false; reason: string };

const ascii = (b: Uint8Array, at: number, text: string) => {
  for (let i = 0; i < text.length; i++) if (b[at + i] !== text.charCodeAt(i)) return false;
  return true;
};
const u32 = (b: Uint8Array, at: number) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0;
const u16 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8);

/** Reads a simple lossy WebP header: its picture size, or why the file is refused. */
export function readWebp(b: Uint8Array): WebpInfo {
  if (b.length < 30) return { ok: false, reason: 'too short to be a WebP file' };
  if (!ascii(b, 0, 'RIFF') || !ascii(b, 8, 'WEBP')) return { ok: false, reason: 'not a WebP file' };
  if (u32(b, 4) + 8 !== b.length) return { ok: false, reason: 'the file length does not match its header' };
  if (!ascii(b, 12, 'VP8 ')) return { ok: false, reason: 'only simple lossy WebP is accepted' };
  const chunk = u32(b, 16);
  if (20 + chunk + (chunk & 1) !== b.length) return { ok: false, reason: 'the file holds more than one picture' };
  // VP8 frame tag: bit 0 clear means a key frame; then the start code 9d 01 2a and the size.
  if ((b[20] & 1) !== 0) return { ok: false, reason: 'not a still picture' };
  // The frame tag's top 19 bits: the size of the first data partition, which must fit in the chunk
  // after the 10-byte frame header.
  const firstPart = ((b[20] | (b[21] << 8) | (b[22] << 16)) >>> 5) & 0x7ffff;
  if (!firstPart || 10 + firstPart > chunk) return { ok: false, reason: 'broken picture data' };
  if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return { ok: false, reason: 'broken picture data' };
  const width = u16(b, 26) & 0x3fff;
  const height = u16(b, 28) & 0x3fff;
  if (!width || !height) return { ok: false, reason: 'the picture has no size' };
  return { ok: true, width, height };
}
