import { birthYearOf, ageText, compareElder } from './dates';
import { linkRefusal } from './edits';
import type { TreeIndex } from './graph';
import { birthFamilyId, familyLabel, firstName, otherFamilies, plainText, searchInfo, spouseWord } from './labels';
import { matchName, type NameMatch } from './names';
import type { Id, Person, Relation, Snapshot } from './types';

/**
 * Search first when adding a relative (search-first-add-relative.md section 4, with the audits'
 * changes). Who the find screen suggests, why, and whether a person can be linked at all.
 */

/** What the find screen is for: one relation, or a pair Man or Woman decides ("brother or sister"). */
export type FindTarget = Relation | 'parent' | 'child' | 'sibling';

/** The title words: "brother or sister" in "Joy's brother or sister". */
export function targetWords(target: FindTarget): string {
  return target === 'parent' ? 'father or mother' : target === 'child' ? 'son or daughter' : target === 'sibling' ? 'brother or sister' : target;
}

/**
 * The relation a person would be linked as. Null when it needs Man or Woman and the person has
 * neither ("Father or mother?" sheet). A brother or sister, or a son or daughter, with neither is
 * linked the same way either way, so it reads "brother or sister".
 */
export function relationFor(target: FindTarget, gender: 'm' | 'f' | null | undefined): Relation | null {
  switch (target) {
    case 'parent':
      return gender === 'm' ? 'father' : gender === 'f' ? 'mother' : null;
    case 'child':
      return gender === 'f' ? 'daughter' : 'son';
    case 'sibling':
      return gender === 'f' ? 'sister' : 'brother';
    default:
      return target;
  }
}

/** The word for the status line: "brother", or "brother or sister" when Man or Woman is not set. */
export function relationWord(target: FindTarget, gender: 'm' | 'f' | null | undefined): string {
  if (!gender && (target === 'sibling' || target === 'child')) return targetWords(target);
  return relationFor(target, gender) ?? targetWords(target);
}

const GENDER_OF: Partial<Record<FindTarget, 'm' | 'f'>> = { father: 'm', mother: 'f', husband: 'm', wife: 'f', son: 'm', daughter: 'f', brother: 'm', sister: 'f' };

/** Why someone cannot be linked: the row's second line and the sheet's sentence. */
export interface CantLink {
  /** 'spouse': already their husband or wife (or a brother's or sister's); 'sibling': already their brother or sister. */
  kind: 'loop' | 'already' | 'gender' | 'spouse' | 'sibling';
  /** The row's second line: "Joy's grandson · can't be linked". */
  line: string;
  /** The sheet's title: "Thomas can't be Joy's brother". */
  title: string;
  /** The sheet's sentence: "Thomas is Joy's grandson." */
  sentence: string;
}

/**
 * How far up and down from one person every ancestor and descendant is (extra fathers and mothers
 * too), worked out once for the find screen (code review M3), at most twelve generations.
 */
export interface Kinship {
  up: Map<Id, number>;
  down: Map<Id, number>;
}

export function kinshipOf(index: TreeIndex, anchor: Person): Kinship {
  const walk = (next: (p: Person) => Person[]) => {
    const out = new Map<Id, number>();
    let frontier = [anchor];
    for (let d = 1; d <= 12 && frontier.length; d++) {
      const nextFrontier: Person[] = [];
      for (const p of frontier) {
        for (const q of next(p)) {
          if (q.id === anchor.id || out.has(q.id)) continue;
          out.set(q.id, d);
          nextFrontier.push(q);
        }
      }
      frontier = nextFrontier;
    }
    return out;
  };
  return { up: walk((p) => index.parents(p)), down: walk((p) => index.children(p)) };
}

/** "grandson", "great-grandmother": how `target` is `anchor`'s ancestor or descendant, or null. */
export function lineageWord(index: TreeIndex, anchor: Person, target: Person, kin: Kinship = kinshipOf(index, anchor)): string | null {
  const word = (d: number, base: [string, string, string]) => {
    const w = target.gender === 'm' ? base[0] : target.gender === 'f' ? base[1] : base[2];
    if (d === 1) return w;
    return `${'great-'.repeat(d - 2)}grand${w}`;
  };
  const up = kin.up.get(target.id);
  if (up != null) return word(up, ['father', 'mother', 'parent']);
  const down = kin.down.get(target.id);
  if (down != null) return word(down, ['son', 'daughter', 'child']);
  return null;
}

/** True when `target` already is `anchor`'s relative in this way. */
function alreadyIs(index: TreeIndex, anchor: Person, target: Person, find: FindTarget): boolean {
  const has = (list: Person[]) => list.some((p) => p.id === target.id);
  switch (find) {
    case 'parent':
    case 'father':
    case 'mother':
      return has(index.parents(anchor));
    case 'husband':
    case 'wife':
      return has(index.spouses(anchor));
    case 'child':
    case 'son':
    case 'daughter':
      return has(index.children(anchor));
    default:
      return has(index.siblings(anchor));
  }
}

/** The word for what someone already is to the anchor: "brother", "wife". */
function alreadyWord(index: TreeIndex, anchor: Person, target: Person, find: FindTarget): string {
  const g = target.gender;
  switch (find) {
    case 'parent':
    case 'father':
    case 'mother':
      return index.isFatherOf(target, anchor) ? 'father' : 'mother';
    case 'husband':
    case 'wife':
      return g === 'm' ? 'husband' : g === 'f' ? 'wife' : 'husband or wife';
    case 'child':
    case 'son':
    case 'daughter':
      return g === 'm' ? 'son' : g === 'f' ? 'daughter' : 'child';
    default:
      return g === 'm' ? 'brother' : g === 'f' ? 'sister' : 'brother or sister';
  }
}

/**
 * Whether `target` can be linked as `anchor`'s relative, and if not, why. Runs the same checks as
 * the link itself (linkExisting), so a person who passes here links. Nothing is refused but a loop
 * (Tony, answer 8); also not "linked" are people who already are that relative, and a man for a
 * mother's place (or a woman for a father's) when the place was chosen in words.
 */
export function cantLink(_view: Pick<Snapshot, 'people' | 'families'>, index: TreeIndex, anchor: Person, target: Person, find: FindTarget, kin?: Kinship): CantLink | null {
  const a = anchor.calledName;
  const t = target.calledName;
  const words = targetWords(find);
  if (alreadyIs(index, anchor, target, find)) {
    const w = alreadyWord(index, anchor, target, find);
    return { kind: 'already', line: `Already ${a}'s ${w}`, title: `${t} is already ${a}'s ${w}`, sentence: 'Nothing needs to change.' };
  }
  const need = GENDER_OF[find];
  if (need && target.gender && target.gender !== need) {
    const as = target.gender === 'm' ? 'a man' : 'a woman';
    return { kind: 'gender', line: `Added as ${as} · can't be linked`, title: `${t} can't be ${a}'s ${words}`, sentence: `${t} is added as ${as}.` };
  }
  const rel = relationFor(find, target.gender) ?? (find === 'parent' ? 'father' : 'brother');
  const tryRel = (r: Relation) => linkRefusal(index, target.id, anchor.id, r);
  // A father or mother with neither Man nor Woman: linkable if either way works.
  const refused = find === 'parent' && !target.gender ? tryRel('father') && tryRel('mother') : tryRel(rel);
  if (!refused) return null;
  // The title names the place as this person would fill it: "Thomas can't be Joy's brother".
  const as = relationWord(find, target.gender);
  if (refused === 'spouse' || refused === 'sibling') {
    // Who they already are, in the same plain words (QA of a real tree, 28 Dec 2026): "Mary is Joseph's wife."
    const word = refused === 'spouse' ? spouseWord(target) : target.gender === 'm' ? 'brother' : target.gender === 'f' ? 'sister' : 'brother or sister';
    const direct = refused === 'sibling' || index.spouses(anchor).some((s) => s.id === target.id);
    if (direct) return { kind: refused, line: `${a}'s ${word} · can't be linked`, title: `${t} can't be ${a}'s ${as}`, sentence: `${t} is ${a}'s ${word}.` };
    // The husband or wife of a brother or sister who shares the place being filled.
    const other = index.spouses(target).find((s) => index.siblings(anchor).some((x) => x.id === s.id)) ?? index.spouses(target)[0];
    return {
      kind: refused,
      line: "Can't be linked",
      title: `${t} can't be ${a}'s ${as}`,
      sentence: other ? `${t} is ${other.calledName}'s ${word}.` : "It would make someone's husband or wife their parent.",
    };
  }
  const kinWord = lineageWord(index, anchor, target, kin);
  return kinWord
    ? { kind: 'loop', line: `${a}'s ${kinWord} · can't be linked`, title: `${t} can't be ${a}'s ${as}`, sentence: `${t} is ${a}'s ${kinWord}.` }
    : { kind: 'loop', line: "Can't be linked", title: `${t} can't be ${a}'s ${as}`, sentence: 'It would make someone their own ancestor.' };
}

/** cantLink for one find screen: the anchor's kin worked out once, each person's answer kept (code review M3). */
export type LinkCheck = ((p: Person) => CantLink | null) & { kin: Kinship };

export function linkChecker(view: Pick<Snapshot, 'people' | 'families'>, index: TreeIndex, anchor: Person, find: FindTarget): LinkCheck {
  const kin = kinshipOf(index, anchor);
  const cache = new Map<Id, CantLink | null>();
  const check = (p: Person) => {
    if (!cache.has(p.id)) cache.set(p.id, cantLink(view, index, anchor, p, find, kin));
    return cache.get(p.id)!;
  };
  return Object.assign(check, { kin });
}

/** A suggested person and the reason, at most two parts, strongest first. */
export interface Suggestion {
  person: Person;
  line: string;
  /** The line names a relation of the person ("Mariakutty's daughter"): their label adds no "man" or "woman". */
  relation: boolean;
}

const MAX_SUGGESTIONS = 3;

/**
 * Up to three people the anchor's new relative may be, each with a reason the user can read.
 * Tiers are tried in order (section 4 of the plan); within a tier: closest age first when both are
 * known, then eldest, then by name. A reason is either a link alone ("Mariakutty's daughter") or
 * the family, then "not linked yet" or the age ("Kokkad family · age 59"). Never suggested: the
 * person themself, "Name not added" places, anyone already that relative, anyone a link would
 * refuse, any ancestor or descendant (UX audit M1), the anchor's husband or wife (except for that
 * place). A not-linked person is a guess for a father or mother, or a son or daughter, only when
 * their age is known and fits (UX audit m3).
 */
export function suggestRelatives(view: Pick<Snapshot, 'people' | 'families'>, index: TreeIndex, anchorId: Id, find: FindTarget, today: Date, check?: LinkCheck): Suggestion[] {
  const anchor = index.get(anchorId);
  if (!anchor) return [];
  const canLink = check ?? linkChecker(view, index, anchor, find);
  const real = (p: Person | undefined): p is Person => !!p && !p.isPlaceholder;
  const year = (p: Person) => birthYearOf(p);
  const aYear = year(anchor);
  /** Years older than the anchor (negative: younger), or null when either age is unknown. */
  const older = (p: Person) => {
    const y = year(p);
    return y == null || aYear == null ? null : aYear - y;
  };
  const famId = birthFamilyId(index, anchor);
  const famName = (p: Person) => {
    const f = index.family(birthFamilyId(index, p));
    return f ? familyLabel(f.name) : null;
  };
  const ageWords = (p: Person) => ageText(p, today);
  const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).slice(0, 2).join(' · ');
  const notLinked = (p: Person) => !p.fatherId && !p.motherId && !(p.extraFatherIds ?? []).length && !(p.extraMotherIds ?? []).length && p.spouseIds.length === 0 && index.children(p).length === 0;
  const noRealParent = (p: Person) => !real(index.father(p)) && !real(index.mother(p)) && index.extraParents(p, 'fatherId').length + index.extraParents(p, 'motherId').length === 0;
  const spouseIds = new Set(index.spouses(anchor).map((s) => s.id));
  const isSpouseFind = find === 'husband' || find === 'wife';
  const need = GENDER_OF[find];
  const childWordOf = (p: Person) => (p.gender === 'm' ? 'son' : p.gender === 'f' ? 'daughter' : 'child');
  const names = (kids: Person[]) => {
    const n = kids.filter(real).map((k) => k.calledName);
    return n.length >= 2 ? `${n[0]} and ${n[1]}` : (n[0] ?? '');
  };

  const out: Suggestion[] = [];
  const seen = new Set<Id>([anchor.id]);
  const parentFind = find === 'parent' || find === 'father' || find === 'mother';
  const inLawsBelow = new Set<Id>();
  if (parentFind) for (const id of canLink.kin.down.keys()) for (const s of index.spouses(index.get(id)!)) inLawsBelow.add(s.id);
  // Nor, for a father's or mother's place, a brother's or sister's husband or wife: the same generation (QA, 28 Dec 2026).
  const inLawsBeside = new Set<Id>();
  if (parentFind) for (const sib of index.siblings(anchor)) for (const s of index.spouses(sib)) inLawsBeside.add(s.id);
  const eligible = (p: Person) => {
    if (p.isPlaceholder || seen.has(p.id)) return false;
    if (need && p.gender !== need) return false;
    if (!isSpouseFind && spouseIds.has(p.id)) return false;
    // Never an ancestor or descendant, for any place (UX audit M1: a grandmother offered as a mother).
    if (canLink.kin.up.has(p.id) || canLink.kin.down.has(p.id)) return false;
    // Nor, for a father's or mother's place, a husband or wife of a descendant (a daughter-in-law offered as a mother; Tony, 28 Dec 2026).
    if (parentFind && (inLawsBelow.has(p.id) || inLawsBeside.has(p.id))) return false;
    return !canLink(p);
  };
  /** Adds one tier, sorted: `rank` first when given (lower first), then closest age, eldest, name. */
  const tier = (list: { p: Person; line: string; relation?: boolean }[], rank?: (p: Person) => number) => {
    const fresh = list.filter((x) => eligible(x.p));
    const gap = (p: Person) => {
      const o = older(p);
      return o == null ? Infinity : Math.abs(o);
    };
    fresh.sort((x, y) => (rank ? rank(x.p) - rank(y.p) : 0) || gap(x.p) - gap(y.p) || compareElder(x.p, y.p) || x.p.calledName.localeCompare(y.p.calledName));
    for (const x of fresh) {
      if (out.length >= MAX_SUGGESTIONS || seen.has(x.p.id)) continue;
      seen.add(x.p.id);
      out.push({ person: x.p, line: x.line, relation: !!x.relation });
    }
  };
  const people = index.people.filter((p) => !p.isPlaceholder);
  const bornHere = (p: Person) => famId !== null && birthFamilyId(index, p) === famId;

  switch (find) {
    case 'sibling':
    case 'brother':
    case 'sister': {
      // 1: a child of the father's wife or the mother's husband, whose other place is open.
      const t1: { p: Person; line: string; relation?: boolean }[] = [];
      for (const [parent, slot] of [
        [index.father(anchor), 'fatherId'],
        [index.mother(anchor), 'motherId'],
      ] as const) {
        if (!real(parent)) continue;
        for (const s of index.spouses(parent)) {
          if (!real(s)) continue;
          for (const c of index.children(s)) if (!real(index.get(c[slot]))) t1.push({ p: c, line: `${s.calledName}'s ${childWordOf(c)}`, relation: true });
        }
      }
      tier(t1);
      const gapOk = (p: Person) => {
        const o = older(p);
        return o == null || Math.abs(o) <= 25;
      };
      tier(people.filter((p) => bornHere(p) && notLinked(p) && gapOk(p)).map((p) => ({ p, line: join(famName(p), 'not linked yet') })));
      tier(people.filter((p) => bornHere(p) && noRealParent(p) && older(p) != null && Math.abs(older(p)!) <= 20).map((p) => ({ p, line: join(famName(p), ageWords(p)) })));
      tier(people.filter((p) => bornHere(p) && noRealParent(p) && year(p) == null).map((p) => ({ p, line: join(famName(p)) })));
      break;
    }
    case 'parent':
    case 'father':
    case 'mother': {
      const wantM = find !== 'mother';
      const wantF = find !== 'father';
      // Rank, don't filter (Tony, 28 Dec 2026: "don't be too restrictive"). Only someone known to be
      // younger, or the same age, can't be a father or mother; an unknown age may well be.
      // Ages only order the list: 16 to 60 years older first, then unknown ages, then the rest.
      const tooYoung = (p: Person) => {
        const o = older(p);
        return o != null && o <= 0;
      };
      const ageRank = (p: Person) => {
        const o = older(p);
        return o == null ? 1 : o >= 16 && o <= 60 ? 0 : 2;
      };
      const sib = new Set(index.siblings(anchor).map((s) => s.id));
      const t1: { p: Person; line: string; relation?: boolean }[] = [];
      const t2: { p: Person; line: string; relation?: boolean }[] = [];
      const t3: { p: Person; line: string; relation?: boolean }[] = [];
      const t4: { p: Person; line: string; relation?: boolean }[] = [];
      const mother = index.mother(anchor);
      const father = index.father(anchor);
      // 1: the mother's husband (when the father's place is open), the father's wife (the mother's).
      if (wantM && real(mother) && !real(father)) for (const h of index.spouses(mother)) if (real(h)) t1.push({ p: h, line: `${firstName(index, mother)}'s husband`, relation: true });
      if (wantF && real(father) && !real(mother)) for (const w of index.spouses(father)) if (real(w)) t1.push({ p: w, line: `${firstName(index, father)}'s wife`, relation: true });
      // 2: the father of someone who shares the mother (the mother of someone who shares the father).
      const shareVia = (parent: Person | undefined, slot: 'fatherId' | 'motherId', word: string) => {
        if (!real(parent)) return;
        const byOther = new Map<Id, Person[]>();
        for (const c of index.children(parent)) {
          const other = index.get(c[slot]);
          if (c.id === anchor.id || !real(other)) continue;
          byOther.set(other.id, [...(byOther.get(other.id) ?? []), c]);
        }
        for (const [id, kids] of byOther) t2.push({ p: index.get(id)!, line: `${names(kids)}'s ${word}`, relation: true });
      };
      if (wantM && !real(father)) shareVia(mother, 'fatherId', 'father');
      if (wantF && !real(mother)) shareVia(father, 'motherId', 'mother');
      for (const p of people) {
        if (sib.has(p.id) || tooYoung(p)) continue;
        // 3 and 4 for a father: a man born in the family. For a mother: the wife of a man born there.
        if (wantM && p.gender === 'm' && bornHere(p)) {
          const kids = index.children(p).filter(real);
          if (kids.length) t3.push({ p, line: `${names(kids)}'s father`, relation: true });
          else t4.push({ p, line: join(famName(p), ageWords(p)) });
        }
        if (wantF && p.gender === 'f' && !bornHere(p)) {
          const husband = index.spouses(p).find((h) => real(h) && bornHere(h));
          if (husband) t3.push({ p, line: `${firstName(index, husband)}'s wife`, relation: true });
        }
      }
      tier(t1);
      tier(t2);
      tier(t3, ageRank);
      tier(t4, ageRank);
      break;
    }
    case 'husband':
    case 'wife': {
      const t1: { p: Person; line: string; relation?: boolean }[] = [];
      for (const c of index.children(anchor)) {
        for (const o of [index.father(c), index.mother(c)]) {
          if (real(o) && o.id !== anchor.id && !spouseIds.has(o.id)) t1.push({ p: o, line: `${c.calledName}'s ${o.gender === 'm' ? 'father' : o.gender === 'f' ? 'mother' : 'parent'}`, relation: true });
        }
      }
      tier(t1);
      const sib = new Set(index.siblings(anchor).map((s) => s.id));
      const adultOk = (p: Person) => {
        const y = year(p);
        return y == null || today.getFullYear() - y >= 18;
      };
      tier(
        people
          .filter((p) => famId !== null && p.joinedFamilyId === famId && !bornHere(p) && p.spouseIds.length === 0 && !sib.has(p.id) && adultOk(p))
          .map((p) => ({ p, line: join(famName(p), 'not linked yet') })),
      );
      break;
    }
    case 'child':
    case 'son':
    case 'daughter': {
      const slot = anchor.gender === 'f' ? 'motherId' : 'fatherId';
      const fitsAge = (p: Person) => {
        const o = older(p);
        return o == null || (o <= -16 && o >= -60);
      };
      const sib = new Set(index.siblings(anchor).map((s) => s.id));
      // 1: a child of the anchor's wife (husband) with the anchor's place open.
      const t1: { p: Person; line: string; relation?: boolean }[] = [];
      for (const s of index.spouses(anchor)) {
        if (!real(s)) continue;
        for (const c of index.children(s)) if (!real(index.get(c[slot]))) t1.push({ p: c, line: `${s.calledName}'s ${childWordOf(c)}`, relation: true });
      }
      tier(t1);
      // From a woman's page with no family of her own linked: her husband's family.
      const husband = index.spouses(anchor).find(real);
      const homeId = anchor.gender === 'f' && husband ? birthFamilyId(index, husband) : famId;
      const fromHome = (p: Person) => homeId !== null && birthFamilyId(index, p) === homeId;
      const open = (p: Person) => !real(index.get(p[slot])) && !sib.has(p.id);
      // Not linked yet: only with an age that fits (UX audit m3).
      tier(people.filter((p) => fromHome(p) && open(p) && notLinked(p) && older(p) != null && fitsAge(p)).map((p) => ({ p, line: join(famName(p), 'not linked yet') })));
      tier(people.filter((p) => fromHome(p) && open(p) && older(p) != null && fitsAge(p)).map((p) => ({ p, line: join(famName(p), ageWords(p)) })));
      break;
    }
  }
  return out;
}

/** A row of the find screen's list. */
export interface FindRow {
  person: Person;
  line: string;
  /** Null when a tap links; else why it can't (the row has no chevron, the tap explains). */
  cant: CantLink | null;
  suggested: boolean;
  /** The line names a relation of the person, or their gender: the label adds no "man" or "woman". */
  relation: boolean;
}

/**
 * Typing searches the whole tree (section 4, "Search while typing"): called names, full names and
 * family names, with close spellings (names.ts). People who can be linked come first; among them a
 * suggested person, then names that start with what was typed, then names that contain it, then
 * close spellings and family-name matches. Everyone listed has a second line, so two people with
 * one name are told apart.
 */
export function findRows(
  view: Pick<Snapshot, 'people' | 'families'>,
  index: TreeIndex,
  anchorId: Id,
  find: FindTarget,
  query: string,
  _today: Date,
  suggestions: Suggestion[],
  check?: LinkCheck,
): FindRow[] {
  const anchor = index.get(anchorId);
  const q = plainText(query).trim();
  if (!anchor || !q) return [];
  const canLink = check ?? linkChecker(view, index, anchor, find);
  const suggested = new Map(suggestions.map((s) => [s.person.id, s]));
  const rank: Record<NameMatch | 'family', number> = { start: 0, contains: 1, close: 2, family: 3 };
  const qWords = q.toLowerCase().split(/\s+/);
  const rows: { row: FindRow; score: number }[] = [];
  for (const p of index.people) {
    if (p.isPlaceholder || p.id === anchor.id) continue;
    const m = [matchName(q, p.calledName), matchName(q, p.legalName)].filter((x): x is NameMatch => !!x).sort((a, b) => rank[a] - rank[b])[0];
    let score: number | null = m ? rank[m] : null;
    if (score == null) {
      const other = otherFamilies(index, p);
      const fams = [birthFamilyId(index, p), ...other.linked, other.notLinked].map((id) => index.family(id)?.name.toLowerCase()).filter((n): n is string => !!n);
      const famWords = fams.length ? [...fams.flatMap((f) => f.split(/\s+/)), 'family'] : [];
      if (famWords.length && qWords.every((w) => famWords.some((f) => f.startsWith(w)) || p.calledName.toLowerCase().includes(w))) score = rank.family;
    }
    if (score == null) continue;
    const cant = canLink(p);
    const isSuggested = !cant && suggested.has(p.id);
    // An ancestor or descendant who can still be linked says the tie first: "Tony's grandmother" (UX audit M1).
    const kinWord = cant ? null : lineageWord(index, anchor, p, canLink.kin);
    const plain = suggested.get(p.id) ?? searchInfo(index, p);
    const line = cant ? cant.line : kinWord ? `${anchor.calledName}'s ${kinWord}` : 'line' in plain ? plain.line : plain.text;
    const relation = cant ? cant.line !== "Can't be linked" : kinWord ? true : plain.relation;
    rows.push({ row: { person: p, line, cant, suggested: isSuggested, relation }, score: (cant ? 100 : 0) + (isSuggested ? -10 : 0) + score });
  }
  return rows
    .sort((a, b) => a.score - b.score || a.row.person.calledName.localeCompare(b.row.person.calledName, undefined, { sensitivity: 'base' }))
    .map((r) => r.row);
}

/** True when nobody else is in the tree: the find screen is skipped and the form opens. */
export function nobodyToFind(index: TreeIndex, anchorId: Id): boolean {
  return !index.people.some((p) => !p.isPlaceholder && p.id !== anchorId);
}
