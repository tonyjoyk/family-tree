/**
 * The phone's small, synchronous memory for screen choices (folded lines, who is looking): web
 * storage when there is one; when storage is off or full (private browsing), this visit only.
 * Never sent to the server. Shared by fold.ts and me.ts.
 */
const memory = new Map<string, string>();

export const safeStore = {
  get(k: string): string | null {
    // A write that fell back to memory (storage full, or off) is newer than what storage holds.
    if (memory.has(k)) return memory.get(k)!;
    try {
      if (typeof localStorage !== 'undefined') return localStorage.getItem(k);
    } catch {
      // Storage switched off: this session only.
    }
    return null;
  },
  set(k: string, v: string) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(k, v);
        memory.delete(k);
        return;
      }
    } catch {
      // Storage full or switched off: this session only.
    }
    memory.set(k, v);
  },
  remove(k: string) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(k);
    } catch {
      // Storage switched off.
    }
    memory.delete(k);
  },
};
