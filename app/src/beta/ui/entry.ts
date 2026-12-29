/**
 * Opening a tree (your-families-step1.md, section 4), read once when the page loads, before the
 * router can change the address:
 * - `#p=<person id>` (a link for one person) is read here, on the phone, and removed from the address
 *   bar at once. The part after `#` never reaches the server.
 * - Whether this load is someone opening the tree (`/t/<key>` itself, typed, tapped in a message or
 *   a new tab) rather than coming back to Home (a reload, or the browser's Back into a page that was
 *   reloaded): only an opening goes on to a family page. In-app openings (Start's list, `/`
 *   reopening the last tree) ask for it with `openTreeEntry`.
 */

interface Load {
  path: string;
  named: string | null;
  /** 'navigate', 'reload', 'back_forward' or 'prerender' (the Navigation Timing type). */
  type: string;
}

const PERSON_IN_HASH = /(?:^#|&)p=([^&]*)/;

/** The person named after `#p=`, or null. */
export function namedInHash(hash: string): string | null {
  const m = hash.match(PERSON_IN_HASH);
  if (!m) return null;
  try {
    const id = decodeURIComponent(m[1]).trim();
    return id || null;
  } catch {
    return null;
  }
}

/** The address without its `p=` part (other hash parts kept). */
export function withoutPerson(path: string, search: string, hash: string): string {
  const rest = hash
    .replace(/^#/, '')
    .split('&')
    .filter((part) => part && !part.startsWith('p='))
    .join('&');
  return `${path}${search}${rest ? `#${rest}` : ''}`;
}

/** Takes `p=` out of the address bar, if it is there (again: the router may write back the address it started with). */
export function clearPersonHash() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !window.location?.hash) return;
  const { pathname, search, hash } = window.location;
  if (!namedInHash(hash) && !/(?:^#|&)p=/.test(hash)) return;
  try {
    window.history.replaceState(window.history.state, '', withoutPerson(pathname, search, hash));
  } catch {
    // An address that can't be rewritten.
  }
}

function readLoad(): Load | null {
  // The web only: a phone app has no address bar (and no `document`).
  if (typeof window === 'undefined' || typeof document === 'undefined' || !window.location?.pathname) return null;
  const { pathname, search, hash } = window.location;
  const named = namedInHash(hash);
  if (named) {
    try {
      window.history.replaceState(window.history.state, '', withoutPerson(pathname, search, hash));
    } catch {
      // An address that can't be rewritten: the name still counts for this visit.
    }
  }
  let type = 'navigate';
  try {
    const nav = performance.getEntriesByType?.('navigation')?.[0] as { type?: string } | undefined;
    if (nav?.type) type = nav.type;
  } catch {
    // Older browsers: an opening.
  }
  return { path: pathname.replace(/\/+$/, ''), named, type };
}

const load = readLoad();
let loadTaken = false;
let requested: { key: string; at: number; ask: boolean } | null = null;
/** A request not taken by a Home this soon (the tree's Home was already open) lapses. */
const REQUEST_MS = 3000;

/**
 * In-app: the next Home of this tree is an opening (Start's list, `/` reopening the last tree).
 * `ask`: joining with the name and code, which asks "Which one is you?" with no welcome (routing rule 9).
 */
export function openTreeEntry(key: string, { now = Date.now(), ask = false }: { now?: number; ask?: boolean } = {}) {
  requested = { key, at: now, ask };
}

/**
 * True once per opening: for the first Home of a page loaded at `/t/<key>` by an opening (not a
 * reload, not Back into a reloaded page), or after openTreeEntry. `named` is the `#p=` of that load.
 */
export function takeEntry(key: string, now = Date.now()): { named: string | null; ask?: boolean } | null {
  const asked = requested;
  requested = null;
  if (asked && asked.key === key && now - asked.at < REQUEST_MS) {
    loadTaken = true;
    return { named: null, ask: asked.ask };
  }
  if (loadTaken || !load) return null;
  loadTaken = true;
  if (load.path !== `/t/${key}`) return null;
  if (load.type === 'reload' || load.type === 'back_forward') return null;
  return { named: load.named };
}

/** Trees shown in this visit (joined, started, or opened by a deep link): no longer new to this phone. */
const shown = new Set<string>();
export const noteTreeShown = (key: string) => void shown.add(key);
export const treeShown = (key: string) => shown.has(key);
