import { ageOn, ageText, compareElder, elderKey, formatDateWords, isRoughAge, parsePartial } from './dates';
import type { TreeIndex } from './graph';
import type { Id, Person, Relation } from './types';

/**
 * Lines relative to a named person ("Joy's son", "Mini's husband").
 * Never "you": the beta has no viewer.
 */

export const NAME_NOT_ADDED = 'Name not added';
/** Our fixed words for someone whose birth family is not known (RULES.md 6.5). */
export const NO_FAMILY_YET = 'No family yet';

export function displayName(p: Person): string {
  return p.isPlaceholder || !p.calledName.trim() ? NAME_NOT_ADDED : p.calledName;
}

/**
 * The name inside an action label or a sentence: "Edit Joy's details", "Remove Joy from the tree".
 * Without a name it is "this person" ("Edit this person's details"), never "Name not added's" or
 * "Remove  from the tree". Start a sentence with `cap()`.
 */
export function nameInLabel(p: Pick<Person, 'calledName' | 'isPlaceholder'> | undefined): string {
  const n = p && !p.isPlaceholder ? (p.calledName ?? '').trim() : '';
  return n || 'this person';
}

/** Text without soft hyphens (U+00AD): what was copied from a page shown at large text, typed into search or a name field. */
export function plainText(text: string): string {
  return text.replace(/\u00AD/g, '');
}

export function childWord(p: Pick<Person, 'gender'>): string {
  return p.gender === 'm' ? 'son' : p.gender === 'f' ? 'daughter' : 'child';
}

export function parentWord(p: Pick<Person, 'gender'>): string {
  return p.gender === 'm' ? 'father' : p.gender === 'f' ? 'mother' : 'parent';
}

export function spouseWord(p: Pick<Person, 'gender'>): string {
  return p.gender === 'm' ? 'husband' : p.gender === 'f' ? 'wife' : 'husband or wife';
}

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "Kokkad family". A name typed as "Kokkad family" is not doubled. */
export function familyLabel(name: string): string {
  const n = name.trim();
  return /\bfamily$/i.test(n) ? n : `${n} family`;
}

/** Strip a trailing "family" so "Kokkad family" is stored as "Kokkad". */
export function cleanFamilyName(name: string): string {
  return plainText(name).trim().replace(/\s+family$/i, '').replace(/\s+/g, ' ');
}

/** The family a person was born in, if it still exists. */
export function birthFamilyId(index: TreeIndex, p: Person): Id | null {
  return p.familyId && index.family(p.familyId) ? p.familyId : null;
}

export function familyNameOf(index: TreeIndex, p: Person): string | null {
  const f = index.family(birthFamilyId(index, p));
  return f ? familyLabel(f.name) : null;
}

/**
 * The families a person is on besides their birth family (beta-married-in-flow.md):
 * `linked` by rule 2 (a husband or wife born there) or rule 3 (a child born there), and
 * `notLinked` by rule 4 (added from that family, nothing else ties them to it yet).
 * familyPage.pagePeople places people by the same rules, seen from the family's side.
 */
export function otherFamilies(index: TreeIndex, p: Person): { linked: Id[]; notLinked: Id | null } {
  const own = birthFamilyId(index, p);
  const linked: Id[] = [];
  if (p.isPlaceholder) return { linked, notLinked: null };
  const push = (f: Id | null) => {
    if (f && f !== own && !linked.includes(f)) linked.push(f);
  };
  for (const s of index.spouses(p)) if (!s.isPlaceholder) push(birthFamilyId(index, s));
  for (const c of index.children(p)) if (!c.isPlaceholder) push(birthFamilyId(index, c));
  if (childByJoin(index, p)) push(p.joinedFamilyId!);
  const j = p.joinedFamilyId;
  const notLinked = j && j !== own && index.family(j) && !linked.includes(j) ? j : null;
  return { linked, notLinked };
}

/**
 * Someone with no birth family yet, added from family F's page (`joinedFamilyId`), whose father
 * or mother was born in F: they are that parent's child on F's page, a normal card, not "Not
 * linked yet" (S4b "She is someone's daughter" for a person whose family is "Not sure yet").
 * A person with a birth family of their own shows only as a name in the parent's Children row.
 */
export function childByJoin(index: TreeIndex, p: Person): boolean {
  const j = p.joinedFamilyId;
  if (p.isPlaceholder || !j || !index.family(j) || birthFamilyId(index, p) !== null) return false;
  return index.parents(p).some((q) => !q.isPlaceholder && birthFamilyId(index, q) === j);
}

/**
 * True when `p` shows on family F's page without `joinedFamilyId`: born there, a husband, wife
 * or child born there (rules 1 to 3), or a name in a Children row (a birth family of their own
 * and a father or mother born in F). Only then may a link clear `joinedFamilyId`.
 */
export function showsWithoutJoin(index: TreeIndex, p: Person, familyId: Id): boolean {
  const own = birthFamilyId(index, p);
  if (own === familyId) return true;
  const bornHere = (q: Person) => !q.isPlaceholder && birthFamilyId(index, q) === familyId;
  if (index.spouses(p).some(bornHere) || index.children(p).some(bornHere)) return true;
  return own !== null && index.parents(p).some(bornHere);
}

/** "Mathew's son": the father's name first, else the mother's. Placeholders are skipped. */
export function parentLine(index: TreeIndex, p: Person): string | null {
  const parent = [index.father(p), index.mother(p)].find((x) => x && !x.isPlaceholder);
  return parent ? `${parent.calledName}'s ${childWord(p)}` : null;
}

/** "Joy's wife" for the first husband or wife who is a real person. */
export function spouseLine(index: TreeIndex, p: Person, partner?: Person): string | null {
  const s = partner ?? index.spouses(p).find((x) => !x.isPlaceholder);
  return s ? `${s.calledName}'s ${spouseWord(p)}` : null;
}

export const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

/** A phrase of this many words or more flows with the line (UX audit M1; code review M1). */
const LONG_PHRASE_WORDS = 4;

/** One phrase of a row's second line as shown: `keep` when it is short enough to keep whole. */
export interface PhraseRun {
  /** The phrase as native shows it (keepPhrases joins kept phrases' words by no-break spaces). */
  text: string;
  keep: boolean;
  /**
   * The web's inline blocks, plain spaces inside: the whole phrase when kept; else its first two
   * words, each middle word, and its last two words (with the dot). A block moves to the next line
   * whole and wraps at its own spaces only when it is wider than the line.
   */
  blocks: string[];
}

/**
 * A row's second line as shown (batch 1 audit, B1; UX audit M1), one run per " · " phrase; one rule
 * for the web and native. The dot ends its phrase (a no-break space, U+00A0, before it); the space
 * after it stays plain.
 * - A phrase of three words or fewer is kept whole (`keep`): "Jojy's son · age 34" never breaks as
 *   "age / 34". The web shows it as an inline block, which still wraps at its own (plain) spaces when
 *   it is longer than the line; native joins its words by no-break spaces (keepPhrases).
 * - A phrase of four words or more flows with the line on both: only its first two and its last two
 *   words are joined ("from the" + "Chempakamattom family"), so it never strands the phrase before
 *   it ("Wife ·" alone) and never forces a cut inside a word on native.
 * Spoken labels keep the plain line.
 */
export function phraseRuns(line: string): PhraseRun[] {
  if (!line) return [];
  const parts = line.split(' · ');
  return parts.map((phrase, i) => {
    const words = phrase.split(' ');
    const keep = words.length < LONG_PHRASE_WORDS;
    const dot = i < parts.length - 1 ? '\u00A0·' : '';
    const text = keep ? phrase : [words.slice(0, 2).join('\u00A0'), ...words.slice(2, -2), words.slice(-2).join('\u00A0')].join(' ');
    const blocks = keep ? [phrase + dot] : [words.slice(0, 2).join(' '), ...words.slice(2, -2), words.slice(-2).join(' ') + dot];
    return { text: text + dot, keep, blocks };
  });
}

/** phraseRuns as one string for native text (kit.tsx Phrases): a kept phrase's words joined by no-break spaces. */
export function keepPhrases(line: string): string {
  return phraseRuns(line)
    .map((r) => (r.keep ? r.text.replace(/ /g, '\u00A0') : r.text))
    .join(' ');
}

/**
 * Line 2 of a person card on a family page (S2).
 * - Married in: "Joy's wife" (the link alone, search-first audit section 5); with no birth
 *   family "Mathew's wife · about 84".
 * - Has a parent: "Mathew's son · age 62".
 * - Neither: "Kokkad family · age 90".
 */
export function familyCardLine(index: TreeIndex, p: Person, pageFamilyId: Id | null, today: Date, partner?: Person): string {
  return familyCardInfo(index, p, pageFamilyId, today, partner).text;
}

/**
 * familyCardLine, and whether it was built from a relation of the person ("Mathew's son", "Joy's
 * wife"; not "Kokkad family · age 90"): screen readers then hear "man" or "woman" only when it was
 * not (backlog batch 1, item 1; decided from the relation, not the words).
 */
export function familyCardInfo(index: TreeIndex, p: Person, pageFamilyId: Id | null, today: Date, partner?: Person): { text: string; relation: boolean } {
  const own = birthFamilyId(index, p);
  const age = ageText(p, today);
  // Under their husband or wife: married in, or born here too with no father or mother on the
  // page (backlog batch 1, item 4, case A). The link alone.
  if (partner) {
    if (!own) return { text: join(spouseLine(index, p, partner), age), relation: true };
    return { text: spouseLine(index, p, partner)!, relation: true };
  }
  const parent = parentLine(index, p);
  if (parent) return { text: join(parent, age), relation: true };
  const fam = familyNameOf(index, p);
  if (fam) return { text: join(fam, age), relation: false };
  const spouse = spouseLine(index, p);
  return { text: join(spouse ?? NO_FAMILY_YET, age), relation: !!spouse };
}

/**
 * Search and Dates: "Joy's son · Kokkad family".
 * Married in: "Joy's wife · from the Chempakamattom family".
 * Not linked yet: "Chempakamattom family · also in the Kokkad family".
 */
export function searchLine(index: TreeIndex, p: Person): string {
  return searchInfo(index, p).text;
}

/** searchLine, and whether it was built from a relation of the person (see familyCardInfo). */
export function searchInfo(index: TreeIndex, p: Person): { text: string; relation: boolean } {
  const own = familyNameOf(index, p);
  const ownId = birthFamilyId(index, p);
  const { notLinked } = otherFamilies(index, p);
  if (notLinked) return { text: join(own ?? NO_FAMILY_YET, `also in the ${familyLabel(index.family(notLinked)!.name)}`), relation: false };
  const parent = parentLine(index, p);
  if (parent) return { text: join(parent, own ?? NO_FAMILY_YET), relation: true };
  const spouse = index.spouses(p).find((x) => !x.isPlaceholder);
  if (spouse) {
    const theirs = birthFamilyId(index, spouse);
    const from = own && theirs && theirs !== ownId;
    return { text: join(spouseLine(index, p, spouse), from ? `from the ${own}` : (own ?? NO_FAMILY_YET)), relation: true };
  }
  // A mother or father of someone in another family, with no husband or wife link (rule 3).
  const child = own ? index.children(p).find((c) => !c.isPlaceholder && birthFamilyId(index, c) && birthFamilyId(index, c) !== ownId) : undefined;
  if (child) return { text: join(`${child.calledName}'s ${parentWord(p)}`, `from the ${own}`), relation: true };
  return { text: own ?? NO_FAMILY_YET, relation: false };
}

/** Header line on S3 under the name: "Mathew's son", else "Mini's husband". */
export function headerRelationLine(index: TreeIndex, p: Person): string | null {
  return parentLine(index, p) ?? spouseLine(index, p);
}

export type RelativeKind = 'parent' | 'spouse' | 'child' | 'sibling';

/**
 * The role line of a relative, relative to the person on screen (S3):
 * "Father", "Wife · from the Chiramel family", "Son · age 30",
 * "Elder brother", "Younger sister", "Brother" when an age is unknown.
 */
export function roleLine(index: TreeIndex, anchor: Person, rel: Person, kind: RelativeKind, today: Date): string {
  if (rel.isPlaceholder) {
    const word = kind === 'parent' ? (index.isFatherOf(rel, anchor) ? 'Father' : 'Mother') : cap(kind);
    return `${word} · ${NAME_NOT_ADDED}`;
  }
  switch (kind) {
    case 'parent':
      return join(index.isFatherOf(rel, anchor) ? 'Father' : 'Mother', ageText(rel, today));
    case 'spouse': {
      const own = birthFamilyId(index, rel);
      const anchorFam = birthFamilyId(index, anchor);
      const from = own && own !== anchorFam ? `from the ${familyLabel(index.family(own)!.name)}` : null;
      return join(cap(spouseWord(rel)), from ?? ageText(rel, today));
    }
    case 'child':
      return join(cap(childWord(rel)), ageText(rel, today));
    case 'sibling': {
      const word = rel.gender === 'm' ? 'brother' : rel.gender === 'f' ? 'sister' : 'brother or sister';
      const known = elderKey(rel) != null && elderKey(anchor) != null;
      const cmp = known ? compareElder(rel, anchor) : 0;
      const prefix = cmp < 0 ? 'Elder ' : cmp > 0 ? 'Younger ' : '';
      return join(prefix ? `${prefix}${word}` : cap(word), ageText(rel, today));
    }
  }
}

/** "Added Appu as Joy's son." */
export function addedMessage(name: string, anchorName: string | null, relationWord: string | null): string {
  return anchorName && relationWord ? `Added ${name} as ${anchorName}'s ${relationWord}.` : `Added ${name}.`;
}

/**
 * S3: the person's own details, shown as lines right under the heading (Tony, 27 Dec 2026).
 * A detail not added yet is left out: Edit is where it gets added, and an empty line tells a
 * reader nothing ("Not added yet", "Age not added", "Ormma day not added" are not shown).
 */
export interface PersonDetail {
  key: 'full' | 'birth' | 'ormma';
  icon: 'people' | 'cake' | 'lamp';
  label: string;
  value: string;
}

export function personDetails(p: Person, today: Date): PersonDetail[] {
  const out: PersonDetail[] = [];
  if (p.legalName?.trim()) out.push({ key: 'full', icon: 'people', label: 'Full name', value: p.legalName.trim() });
  if (isRoughAge(p)) {
    const age = ageOn(p, today);
    if (!p.inMemory && age != null) out.push({ key: 'birth', icon: 'cake', label: 'Age', value: `About ${age} years old` });
  } else {
    const birth = parsePartial(p.birthDate);
    if (birth.year != null || birth.month != null) {
      out.push({ key: 'birth', icon: 'cake', label: birth.day != null ? 'Birthday' : 'Born', value: [formatDateWords(p.birthDate ?? undefined), ageText(p, today)].filter(Boolean).join(' · ') });
    }
  }
  if (p.inMemory && p.deathDate) out.push({ key: 'ormma', icon: 'lamp', label: 'Ormma', value: formatDateWords(p.deathDate) });
  return out;
}

/**
 * S3 Families group: one row per family the person is on, birth family first.
 * "Born in this family", "Also in this family" (a husband, wife or child born there), "Not linked yet".
 */
export function familyRows(index: TreeIndex, p: Person): { id: Id; line: string }[] {
  const own = birthFamilyId(index, p);
  const other = otherFamilies(index, p);
  return [
    ...(own ? [{ id: own, line: 'Born in this family' }] : []),
    ...other.linked.filter((id) => index.family(id)).map((id) => ({ id, line: 'Also in this family' })),
    ...(other.notLinked ? [{ id: other.notLinked, line: 'Not linked yet' }] : []),
  ];
}

/**
 * Soft hyphens in long words (10 letters and more), so "Chempakamattom" breaks as "Chempaka-" /
 * "mattom" at 200% text instead of at a random letter (wireframe D). Break points: vowel |
 * consonant-vowel and vowel-consonant | consonant-vowel, with at least 4 letters on each side.
 * Only for text that is shown; spoken labels keep the plain word.
 */
export function softHyphens(text: string): string {
  const isV = (c: string | undefined) => !!c && 'aeiouyAEIOUY'.includes(c);
  const isC = (c: string | undefined) => !!c && /[a-z]/i.test(c) && !isV(c);
  return text.replace(/[A-Za-z]{10,}/g, (w) => {
    let out = '';
    for (let i = 0; i < w.length; i++) {
      const ok = i >= 4 && w.length - i >= 4 && isC(w[i]) && isV(w[i + 1]) && (isV(w[i - 1]) || (isC(w[i - 1]) && isV(w[i - 2])));
      out += (ok ? '\u00AD' : '') + w[i];
    }
    return out;
  });
}
