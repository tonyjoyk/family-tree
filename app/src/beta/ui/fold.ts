/**
 * Folded lines on the family page (F1, Tony 28 Dec 2026), remembered on this phone only: per tree,
 * per family, the lines the person folded or opened ("choices"), and when the page last unfolded the
 * lines of someone just opened, added or linked ("seen"). People opened elsewhere (Search, a person
 * page) are noted here so their family page opens their line (fold-lines-check, should-fix 1).
 * Web storage when there is one; otherwise this session only.
 */
export interface FoldMemory {
  choices: Record<string, boolean>;
  seen: number;
}

export interface Opened {
  id: string;
  at: number;
}

const memory = new Map<string, string>();
const store = {
  get(k: string): string | null {
    try {
      if (typeof localStorage !== 'undefined') return localStorage.getItem(k);
    } catch {
      // Storage switched off: this session only.
    }
    return memory.get(k) ?? null;
  },
  set(k: string, v: string) {
    try {
      if (typeof localStorage !== 'undefined') return localStorage.setItem(k, v);
    } catch {
      // Storage full or switched off: this session only.
    }
    memory.set(k, v);
  },
};

const foldKey = (tree: string, family: string) => `veedu.fold.${tree}.${family}`;
const openedKey = (tree: string) => `veedu.opened.${tree}`;
/** People noted as opened: enough for a visit, never a growing list. */
const OPENED_KEEP = 20;

function parse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function readFold(tree: string, family: string): FoldMemory {
  const m = parse<Partial<FoldMemory>>(store.get(foldKey(tree, family)), {});
  return { choices: m.choices && typeof m.choices === 'object' ? m.choices : {}, seen: typeof m.seen === 'number' ? m.seen : 0 };
}

export function writeFold(tree: string, family: string, m: FoldMemory) {
  store.set(foldKey(tree, family), JSON.stringify(m));
}

/** A line folded (true) or opened (false) by the person. */
export function chooseFold(tree: string, family: string, key: string, folded: boolean) {
  const m = readFold(tree, family);
  writeFold(tree, family, { ...m, choices: { ...m.choices, [key]: folded } });
}

/** Someone was opened (their page): their family pages open the lines they hang in. */
export function noteOpened(tree: string, id: string, at = Date.now()) {
  const list = readOpened(tree).filter((o) => o.id !== id);
  store.set(openedKey(tree), JSON.stringify([...list, { id, at }].slice(-OPENED_KEEP)));
}

export function readOpened(tree: string): Opened[] {
  const list = parse<unknown>(store.get(openedKey(tree)), []);
  return Array.isArray(list) ? list.filter((o): o is Opened => !!o && typeof o.id === 'string' && typeof o.at === 'number') : [];
}
