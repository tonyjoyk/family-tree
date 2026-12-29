import { ageText } from './dates';
import { familyCards, isMember, threadView } from './familyPage';
import type { TreeIndex } from './graph';
import { birthFamilyId, cap, familyLabel, familyNameOf, join, NO_FAMILY_YET, otherFamilies, parentLine, parentWord, spouseLine } from './labels';
import { choosable, homeFamily, marriedFamilyId } from './me';
import { matchName, type NameMatch } from './names';
import type { Family, Id, Person } from './types';

/**
 * The words of "Who you are" (your-families-step1.md, sections 5.1 and 5.2): the welcome page's
 * line for a link for one person, and the list of "Which one is you?".
 */

/**
 * The welcome page's line for a named link (5.1): who she is, in at most two phrases, so she can
 * check the link is hers. Husband or wife first, then one child ("Annie's mother"), else a parent
 * ("Paul Parambil's daughter"). Null when nothing links her to anyone.
 */
export function namedLine(index: TreeIndex, p: Person): string | null {
  const phrases: string[] = [];
  const spouse = spouseLine(index, p);
  if (spouse) phrases.push(spouse);
  const child = index.children(p).find((c) => !c.isPlaceholder);
  if (child) phrases.push(`${child.calledName}'s ${parentWord(p)}`);
  else {
    const parent = parentLine(index, p);
    if (parent) phrases.push(parent);
  }
  return phrases.length ? phrases.slice(0, 2).join(' · ') : null;
}

export interface WhoRow {
  person: Person;
  /** The second line, naming the parent or partner in full, as on Search: "Joseph's wife · age 58". */
  line: string;
  /** Built from a relation (screen readers then hear no "man" or "woman"). */
  relation: boolean;
}

export interface WhoGroup {
  family: Family | null;
  /** The group header: "Parambil family" (shown in capitals), "No family yet". */
  title: string;
  rows: WhoRow[];
}

/**
 * The group a person is listed under on "Which one is you?": the family she married into, else her
 * own; with neither (a man who married in, his family not set), where a family page shows him.
 */
export function whoGroupOf(index: TreeIndex, p: Person): Id | null {
  const placed = () => {
    const o = otherFamilies(index, p);
    return o.linked[0] ?? o.notLinked;
  };
  return marriedFamilyId(index, p) ?? birthFamilyId(index, p) ?? placed();
}

/**
 * "Which one is you?" before typing (5.2): every living person once, one group per family, the
 * tree's home family first; inside a family, as on its family page. People with no family come
 * last, under "No family yet".
 */
export function whoList(index: TreeIndex, treeName: string, today: Date): WhoGroup[] {
  const home = homeFamily(index, treeName);
  const order: (Family | null)[] = familyCards(index).map((c) => c.family);
  const fams: (Family | null)[] = home ? [home, ...order.filter((f) => f?.id !== home.id)] : order;
  if (!fams.includes(null)) fams.push(null);
  const listed = new Set<Id>();
  const groups: WhoGroup[] = [];
  for (const fam of fams) {
    const fid = fam?.id ?? null;
    const belongs = (p: Person) => !listed.has(p.id) && !!choosable(index, p.id) && whoGroupOf(index, p) === fid;
    const rows: WhoRow[] = [];
    for (const sec of threadView(index, fid)) {
      for (const tr of sec.rows) {
        if (!isMember(tr.row) || !belongs(tr.row.person)) continue;
        listed.add(tr.row.person.id);
        rows.push(whoRow(index, tr.row.person, fid, today));
      }
    }
    // Anyone of this group the page does not show as a row of their own (a name in a "Children" row).
    for (const p of index.sortElder(index.people.filter(belongs))) {
      listed.add(p.id);
      rows.push(whoRow(index, p, fid, today));
    }
    if (rows.length) groups.push({ family: fam, title: fam ? familyLabel(fam.name) : 'No family yet', rows });
  }
  return groups;
}

/**
 * A row's second line (5.2): the parent or the partner in full, as on Search, then the age:
 * "Paul Parambil's son · age 61", "Joseph's wife · age 58". Listed under the family she married
 * into, the partner comes first. Nobody to name: the age ("Age 92"), else her family.
 */
export function whoRow(index: TreeIndex, p: Person, groupId: Id | null, today: Date): WhoRow {
  const own = birthFamilyId(index, p);
  const partner = spouseLine(index, p);
  const parent = parentLine(index, p);
  const relation = groupId !== own ? (partner ?? parent) : (parent ?? partner);
  const age = ageText(p, today);
  if (relation) return { person: p, line: join(relation, age), relation: true };
  const fam = familyNameOf(index, p);
  return { person: p, line: age ? cap(age) : (fam ?? NO_FAMILY_YET), relation: false };
}

/**
 * Typing on "Which one is you?": the live Search matching of names (names.ts: the start of a
 * name or a word, inside a name, and close spellings), best first, in the list's order otherwise.
 */
export function whoSearch(groups: WhoGroup[], typed: string): WhoRow[] {
  const q = typed.trim();
  if (!q) return [];
  const rank: Record<NameMatch, number> = { start: 0, contains: 1, close: 2 };
  const hits: { row: WhoRow; r: number; i: number }[] = [];
  groups
    .flatMap((g) => g.rows)
    .forEach((row, i) => {
      const m = [matchName(q, row.person.calledName), matchName(q, row.person.legalName)].filter((x): x is NameMatch => !!x).sort((a, b) => rank[a] - rank[b])[0];
      if (m) hits.push({ row, r: rank[m], i });
    });
  return hits.sort((a, b) => a.r - b.r || a.i - b.i).map((h) => h.row);
}
