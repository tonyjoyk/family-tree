import { createContext } from 'react';
import { thumbHashToDataURL } from 'thumbhash';

import type { PersonPhoto } from '@/beta/model/types';

/**
 * Where a person's photo is shown from (photos-architecture.md section 1): this phone's own copy
 * while it waits to upload, else `<photoBase><id>.t.webp` in rows (128 px) and `<id>.webp` (up to
 * 512 px) in the person heading. Kept apart from the figure and letter, which change on their own.
 */
export function photoUri(base: string | null | undefined, photo: PersonPhoto | null | undefined, size: 'thumb' | 'profile'): string | null {
  if (!photo) return null;
  if (photo.local) return photo.local;
  if (!base) return null;
  return `${base}${photo.id}${size === 'thumb' ? '.t' : ''}.webp`;
}

const blurs = new Map<string, string | null>();

/** The blur preview as a tiny PNG data URL, from the thumbhash in the person record. Null if it can't be read. */
export function blurUri(hash: string | null | undefined): string | null {
  if (!hash) return null;
  let uri = blurs.get(hash);
  if (uri !== undefined) return uri;
  try {
    const bin = atob(hash);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    uri = thumbHashToDataURL(bytes);
  } catch {
    uri = null;
  }
  if (blurs.size > 500) blurs.clear();
  blurs.set(hash, uri);
  return uri;
}

/** The open tree's photo folder, for every avatar under a tree screen. */
export const PhotoBaseContext = createContext<string | undefined>(undefined);
