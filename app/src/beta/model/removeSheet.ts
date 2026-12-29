import { applyEdits, removalImpact, removePersonEdits, strandedByRemoval } from './edits';
import { isMember, threadView } from './familyPage';
import { TreeIndex } from './graph';
import { birthFamilyId, cap, familyLabel, nameInLabel, otherFamilies, parentWord, spouseWord } from './labels';
import type { Id, Person, Snapshot } from './types';

/**
 * The body of the Remove sheet, "Remove Joy from the tree?" (backlog batch 1, spec section 3).
 * - Each person is named once. Who stays is said; "no longer linked to Joy" goes without saying.
 * - Names when three or fewer stay; otherwise the roles ("Joy's wife and 4 children").
 * - Someone with no family of their own who drops off the family page they were on
 *   (strandedByRemoval) gets the sentence that says where ("Mini stays in the Kokkad family, not
 *   linked yet.": that page is then the only family they are in) and is left out of the "stay in
 *   the tree" sentence, which comes first. With no name, their role: "Joy's wife stays in the
 *   Kokkad family, not linked yet." (code review m3). Someone born in another family is only off
 *   their husband's or wife's family page; their own family is unchanged, so the sentence would read
 *   as if they moved or were cut off (QA of batch 1: removing Mini, "Joy stays in the Chiramel
 *   family" for Joy, a Kokkad): a husband or wife is one of those who "stay in the tree", and a
 *   father or mother is not mentioned.
 * - When the people who stay leave the main lines of a family page (they end up under "Not linked
 *   yet" while others stay on top), the "stay in the tree" sentence says so: ", not linked to the
 *   rest of the family". Not when they keep the top and the others leave it (code review m4).
 * - A father or mother (audit L1, 28 Dec 2026: removing a copy cut children off from their mother):
 *   when children would then have no father (or no mother) at all, that is the one thing said, in
 *   place of who stays: "Annie and 9 others will have no mother." Count past two (UX-COPY 8).
 *   A child who keeps another father or mother (a second one) is not counted.
 * - It ends by naming the act: "Removing Joy can't be undone." Nobody stays: one sentence. No name:
 *   "This removes them for everyone and can't be undone." (the title has just said "this person").
 */
export function removeSheetText(snapshot: Pick<Snapshot, 'people' | 'families'>, id: Id): string {
  const index = new TreeIndex(snapshot);
  const p = index.get(id);
  if (!p) return '';
  if (!p.calledName.trim() || p.isPlaceholder) {
    // No name, but children who would have no father or mother: say what they lose (UX audit B1).
    const lost = orphaned(index, p);
    return lost ? `${lost} This can't be undone.` : 'This removes them for everyone and can\'t be undone.';
  }
  const name = nameInLabel(p);
  const lost = orphaned(index, p);
  if (lost) return `${lost} Removing ${name} can't be undone.`;
  const impact = removalImpact(snapshot, id);
  // Only someone with no family of their own is told where they stay (see above).
  // strandedByRemoval keeps only them, so the sheet and the edits agree (joined-family bug).
  const stranded = strandedByRemoval(snapshot, id);
  const strandedIds = new Set(stranded.map((x) => x.person.id));
  const stays = [...impact.spouses, ...impact.children].filter((x, i, all) => !strandedIds.has(x.id) && all.findIndex((y) => y.id === x.id) === i);

  const sentences: string[] = [];
  if (stays.length) {
    const named = stays.length <= 3 && stays.every((x) => x.calledName.trim());
    const who = named ? listNames(stays.map((x) => x.calledName.trim())) : `${name}'s ${roles(stays.filter((x) => impact.spouses.some((s) => s.id === x.id)), stays.filter((x) => !impact.spouses.some((s) => s.id === x.id)))}`;
    const verb = stays.length === 1 ? 'stays' : 'stay';
    const split = pageSplits(index, snapshot, p, stays.map((x) => x.id));
    sentences.push(`${cap(who)} ${verb} in the tree${split ? ', not linked to the rest of the family' : ''}.`);
  }
  for (const x of stranded) {
    const own = x.person.calledName.trim();
    const who = own || `${name}'s ${index.spouses(p).some((s) => s.id === x.person.id) ? spouseWord(x.person) : parentWord(x.person)}`;
    sentences.push(`${who} stays in the ${familyLabel(index.family(x.familyId)?.name ?? '')}, not linked yet.`);
  }
  if (!sentences.length) return `This removes ${name} for everyone and can't be undone.`;
  sentences.push(`Removing ${name} can't be undone.`);
  return sentences.join(' ');
}

/**
 * "Annie and 9 others will have no mother.": the children who would have nobody in the place `p`
 * holds once `p` goes, or null when there are none (audit L1).
 */
export function orphaned(index: TreeIndex, p: Person): string | null {
  const SLOTS = ['fatherId', 'motherId'] as const;
  const extra = (c: Person, slot: (typeof SLOTS)[number]) => (slot === 'fatherId' ? c.extraFatherIds : c.extraMotherIds) ?? [];
  const lostSlot = (c: Person) =>
    SLOTS.filter((slot) => (c[slot] === p.id || extra(c, slot).includes(p.id)) && ![c[slot], ...extra(c, slot)].some((x) => x && x !== p.id && index.get(x)));
  const kids = index.children(p).filter((c) => !c.isPlaceholder && lostSlot(c).length > 0);
  if (!kids.length) return null;
  const all = kids.flatMap(lostSlot);
  const word = all.every((x) => x === 'fatherId') ? 'father' : all.every((x) => x === 'motherId') ? 'mother' : parentWord(p);
  const names = kids.map((c) => c.calledName.trim());
  const who = names.some((n) => !n)
    ? `${nameInLabel(p)}'s ${kids.length === 1 ? 'child' : `${kids.length} children`}`
    : names.length <= 2
      ? names.join(' and ')
      : `${names[0]} and ${names.length - 1} others`;
  return `${cap(who)} will have no ${word}.`;
}

/** "Mini", "Mini and Tony", "Mini, Tony and Tina". */
function listNames(names: string[]): string {
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? '');
}

/** "wife and 4 children", "2 wives", "husband and 1 child". */
function roles(spouses: Person[], children: Person[]): string {
  const parts: string[] = [];
  if (spouses.length === 1) parts.push(spouses[0].gender === 'm' ? 'husband' : spouses[0].gender === 'f' ? 'wife' : 'husband or wife');
  else if (spouses.length > 1) {
    const all = (g: 'm' | 'f') => spouses.every((s) => s.gender === g);
    parts.push(`${spouses.length} ${all('f') ? 'wives' : all('m') ? 'husbands' : 'husbands and wives'}`);
  }
  if (children.length) parts.push(`${children.length} ${children.length === 1 ? 'child' : 'children'}`);
  return parts.join(' and ');
}

/** Which group of a family page each person is in: the main lines, or one household under "Not linked yet". */
function groupsOn(index: TreeIndex, familyId: Id | null): Map<Id, string> {
  const out = new Map<Id, string>();
  for (const sec of threadView(index, familyId)) {
    let household = -1;
    for (const r of sec.rows) {
      if (r.start) household++;
      if (isMember(r.row)) out.set(r.row.person.id, sec.key === 'main' ? 'main' : `loose-${household}`);
    }
  }
  return out;
}

/**
 * True when removing `p` takes someone who stays off the main lines of a family page they were on,
 * while someone else stays on them (spec section 3, rule 5; code review m4). Uses the same top-group
 * rule as the page (generations.ts), so the sentence matches the page after.
 */
function pageSplits(index: TreeIndex, snapshot: Pick<Snapshot, 'people' | 'families'>, p: Person, stayIds: Id[]): boolean {
  const after = new TreeIndex(applyEdits({ ...snapshot, tree: { key: '', name: '', createdAt: '' }, version: 0 }, removePersonEdits(snapshot, p.id)));
  const pages = [birthFamilyId(index, p), ...otherFamilies(index, p).linked].filter((f, i, all) => f !== null && all.indexOf(f) === i);
  for (const f of pages) {
    const before = groupsOn(index, f);
    const now = groupsOn(after, f);
    // Only on their own family's page (or with no family of their own): leaving a husband's or
    // wife's family page is not being cut off from the rest of the family (QA of batch 1).
    const ownPage = (s: Id) => {
      const q = after.get(s);
      const own = q ? birthFamilyId(after, q) : null;
      return own === f || own === null;
    };
    const leave = stayIds.some((s) => before.get(s) === 'main' && now.has(s) && now.get(s) !== 'main' && ownPage(s));
    if (leave && [...now.values()].includes('main')) return true;
  }
  return false;
}
