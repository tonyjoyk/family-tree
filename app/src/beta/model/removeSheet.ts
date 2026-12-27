import { applyEdits, removalImpact, removePersonEdits, strandedByRemoval } from './edits';
import { isMember, threadView } from './familyPage';
import { TreeIndex } from './graph';
import { birthFamilyId, cap, familyLabel, nameInLabel, otherFamilies } from './labels';
import type { Id, Person, Snapshot } from './types';

/**
 * The body of the Remove sheet, "Remove Joy from the tree?" (backlog batch 1, spec section 3).
 * - Each person is named once. Who stays is said; "no longer linked to Joy" goes without saying.
 * - Names when three or fewer stay; otherwise the roles ("Joy's wife and 4 children").
 * - Someone who drops off a family page they have no other tie to (strandedByRemoval) gets the
 *   sentence that says where ("Mini stays in the Kokkad family, not linked yet.") and is left out
 *   of the "stay in the tree" sentence, which comes first.
 * - When the family page splits (someone who stays ends up in a different group from the rest of
 *   the page), the "stay in the tree" sentence says so: ", not linked to the rest of the family".
 * - It ends by naming the act: "Removing Joy can't be undone." Nobody stays: one sentence. No name:
 *   "This removes them for everyone and can't be undone." (the title has just said "this person").
 */
export function removeSheetText(snapshot: Pick<Snapshot, 'people' | 'families'>, id: Id): string {
  const index = new TreeIndex(snapshot);
  const p = index.get(id);
  if (!p) return '';
  if (!p.calledName.trim() || p.isPlaceholder) return 'This removes them for everyone and can\'t be undone.';
  const name = nameInLabel(p);
  const impact = removalImpact(snapshot, id);
  const stranded = strandedByRemoval(snapshot, id);
  const strandedIds = new Set(stranded.map((x) => x.person.id));
  const stays = [...impact.spouses, ...impact.children].filter((x, i, all) => !strandedIds.has(x.id) && all.findIndex((y) => y.id === x.id) === i);

  const sentences: string[] = [];
  if (stays.length) {
    const named = stays.length <= 3 && stays.every((x) => x.calledName.trim());
    const who = named ? listNames(stays.map((x) => x.calledName.trim())) : `${name}'s ${roles(stays.filter((x) => impact.spouses.some((s) => s.id === x.id)), stays.filter((x) => !impact.spouses.some((s) => s.id === x.id)))}`;
    const verb = stays.length === 1 ? 'stays' : 'stay';
    const split = pageSplits(index, snapshot, p, stays.map((x) => x.id), strandedIds);
    sentences.push(`${cap(who)} ${verb} in the tree${split ? ', not linked to the rest of the family' : ''}.`);
  }
  for (const x of stranded) sentences.push(`${x.person.calledName} stays in the ${familyLabel(index.family(x.familyId)?.name ?? '')}, not linked yet.`);
  if (!sentences.length) return `This removes ${name} for everyone and can't be undone.`;
  sentences.push(`Removing ${name} can't be undone.`);
  return sentences.join(' ');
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
 * True when removing `p` leaves someone who stays in a different group of a family page from the
 * rest of the people who were on its main lines with them (spec section 3, rule 5).
 */
function pageSplits(index: TreeIndex, snapshot: Pick<Snapshot, 'people' | 'families'>, p: Person, stayIds: Id[], strandedIds: Set<Id>): boolean {
  const after = new TreeIndex(applyEdits({ ...snapshot, tree: { key: '', name: '', createdAt: '' }, version: 0 }, removePersonEdits(snapshot, p.id)));
  const pages = [birthFamilyId(index, p), ...otherFamilies(index, p).linked].filter((f, i, all) => f !== null && all.indexOf(f) === i);
  for (const f of pages) {
    const before = groupsOn(index, f);
    const now = groupsOn(after, f);
    const others = [...before].filter(([id, g]) => g === 'main' && id !== p.id && !strandedIds.has(id) && !stayIds.includes(id)).map(([id]) => id);
    for (const s of stayIds) {
      if (before.get(s) !== 'main' || !now.has(s)) continue;
      if (others.some((o) => now.has(o) && now.get(o) !== now.get(s))) return true;
    }
  }
  return false;
}
