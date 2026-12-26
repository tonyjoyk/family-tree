import type { FamilyGraph } from '../model/graph';
import type { Person, PersonId } from '../model/types';
import { familyHint, peopleCount, personCard, type CardContext, type PersonCardModel } from './cards';
import { callLine, displayName, familyTitle, familyWord, houseTagText, initialOf, lineWithAge, Possessive, possessive, type CallLine } from './labels';
import type { RelationsTable } from './relations';

/**
 * A person's family page (the A5 pattern): centre block, then grouped cards.
 * Pure: `buildFamilyView(graph, relations, centreId)` returns everything the
 * screen draws. Section headers speak about the centre ("Her children");
 * card lines speak about the viewer ("Annu Chechi's elder son").
 *
 * Order (spec 2.4): spouse, children (eldest first), parents, brothers and
 * sisters, grandparents (collapsed), birth family (married-in only, collapsed,
 * last), then the Add button.
 */

export type FamilySectionKey = 'spouses' | 'children' | 'parents' | 'siblings' | 'grandparents' | 'birthFamily';

export interface FamilySection {
  key: FamilySectionKey;
  /** "Her husband", "His children", "His grandparents", "Her birth family (Chiramel)". */
  title: string;
  cards: PersonCardModel[];
  /** Starts collapsed: a bordered row with a count and the word "Show". */
  collapsed: boolean;
  /** "2 people", shown with a collapsed section. */
  countLabel: string;
  /** For an empty birth family: the dashed box. */
  empty: { text: string; action: string } | null;
}

export interface FocusModel {
  personId: PersonId;
  name: string;
  initial: string;
  photoUri?: string;
  isPlaceholder: boolean;
  isViewer: boolean;
  inMemory: boolean;
  call: CallLine | null;
  relationshipLine: string;
  /** "Full name: Ann Mary Jose", or null. */
  fullNameLine: string | null;
  /** "Married in, from the Chiramel family" / "From the Chempakamattom family", or null. */
  houseTag: string | null;
  /** "Add photo" under an empty avatar (P7). Not for placeholders, which get "Add her name". */
  showAddPhoto: boolean;
  /** "Add her name" for a placeholder (P11), else null. */
  addNameLabel: string | null;
}

export interface FamilyView {
  centreId: PersonId;
  /** "Annu Chechi's family". */
  title: string;
  /** The crumb word: "Annu Chechi". */
  crumb: string;
  focus: FocusModel;
  sections: FamilySection[];
  /** "No more family has been added here." at the edge of the known family (C3). */
  edgeNote: string | null;
  /** "Add to Annu Chechi's family". */
  addLabel: string;
}

const FLAT_THRESHOLD = 6;

export function buildFamilyView(graph: FamilyGraph, relations: RelationsTable, centreId: PersonId): FamilyView {
  const ctx: CardContext = { graph, relations };
  const centre = graph.require(centreId);
  const rel = relations.get(centreId);
  const His = Possessive(centre.gender);
  const his = possessive(centre.gender);

  const spouses = graph.spousesOf(centreId, { includeDivorced: true });
  const children = graph.childrenOf(centreId);
  const parents = graph.parentsOf(centreId);
  const siblings = graph.siblingsOf(centreId);
  const grandparents = uniq(parents.flatMap((p) => graph.parentsOf(p.id)));
  const marriedIn = rel?.marriedIn ?? false;

  // Who is on this view, for hint lines.
  const onView = new Set<PersonId>([centreId, ...spouses.map((p) => p.id), ...children.map((p) => p.id)]);
  if (marriedIn) {
    for (const p of [...parents, ...siblings]) onView.add(p.id);
  } else {
    for (const p of [...parents, ...siblings, ...grandparents]) onView.add(p.id);
  }

  const cards = (people: Person[]) =>
    people.map((p) => personCard(ctx, p.id, { hint: familyHint(graph, p.id, onView) }));

  const sections: FamilySection[] = [];
  const add = (key: FamilySectionKey, title: string, people: Person[], collapsed = false) => {
    if (!people.length) return;
    sections.push({ key, title, cards: cards(people), collapsed, countLabel: peopleCount(people.length), empty: null });
  };

  add('spouses', spouseTitle(centre, spouses, graph), spouses);
  add('children', `${His} children`, children);

  if (marriedIn) {
    // Parents and siblings of a married-in person are their birth family: one collapsed section, last.
    const birth = [...parents, ...siblings];
    const houseName = graph.house(centre.houseId)?.name;
    const title = houseName ? `${His} birth family (${houseName})` : `${His} birth family`;
    sections.push({
      key: 'birthFamily',
      title,
      cards: cards(birth),
      collapsed: birth.length > 0,
      countLabel: peopleCount(birth.length),
      empty: birth.length
        ? null
        : { text: `No one from ${his} birth family has been added.`, action: `Add ${his} birth family` },
    });
  } else {
    add('parents', `${His} parents`, parents, parents.length > FLAT_THRESHOLD);
    add('siblings', `${His} brothers and sisters`, siblings, siblings.length > FLAT_THRESHOLD);
    add('grandparents', `${His} grandparents`, grandparents, true);
  }

  const word = familyWord(centre, rel?.term);
  const atEdge = rel?.category === 'inLawFamily' && spouses.length === 0 && children.length === 0;

  return {
    centreId,
    title: familyTitle(centre, rel?.term),
    crumb: word,
    focus: focusModel(graph, relations, centreId),
    sections,
    edgeNote: atEdge ? 'No more family has been added here.' : null,
    addLabel: `Add to ${word}'s family`,
  };
}

export function focusModel(graph: FamilyGraph, relations: RelationsTable, id: PersonId): FocusModel {
  const person = graph.require(id);
  const rel = relations.get(id);
  const isViewer = id === relations.viewerId;
  return {
    personId: id,
    name: displayName(person),
    initial: initialOf(person),
    photoUri: person.photoUri,
    isPlaceholder: !!person.isPlaceholder,
    isViewer,
    inMemory: person.lifeStatus === 'inMemory',
    call: rel ? callLine(person, rel.term) : null,
    relationshipLine: isViewer ? 'This is you' : rel ? lineWithAge(rel) : '',
    fullNameLine: person.legalName ? `Full name: ${person.legalName}` : null,
    houseTag: rel ? houseTagText(rel.houseTag) : null,
    showAddPhoto: !person.photoUri && !person.isPlaceholder,
    addNameLabel: person.isPlaceholder ? `Add ${possessive(person.gender)} name` : null,
  };
}

function spouseTitle(centre: Person, spouses: Person[], graph: FamilyGraph): string {
  const His = Possessive(centre.gender);
  if (spouses.length !== 1) return spouses.every((s) => s.gender === 'female') ? `${His} wives` : `${His} husbands or wives`;
  const s = spouses[0];
  const union = graph.unionsOf(centre.id).find((u) => u.partnerA === s.id || u.partnerB === s.id);
  const former = union?.end === 'divorce' ? 'former ' : '';
  const word = s.gender === 'male' ? 'husband' : s.gender === 'female' ? 'wife' : 'husband or wife';
  return `${His} ${former}${word}`;
}

function uniq(people: Person[]): Person[] {
  const seen = new Set<PersonId>();
  return people.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
}
