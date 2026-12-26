import { describe, expect, it } from 'vitest';
import type { PersonCardModel } from '../cards';
import { householdCount } from '../cards';
import { buildFamilyView, type FamilyView } from '../familyView';
import { buildHome, type HomeSection } from '../home';
import { relationsFor, seedGraph } from './helpers';

const graph = seedGraph();
const tony = relationsFor('tony', graph);
const view = (centre: string, rel = tony) => buildFamilyView(graph, rel, centre);

const ids = (cards: PersonCardModel[]) => cards.map((c) => c.personId);
const section = (v: FamilyView, key: string) => v.sections.find((s) => s.key === key);
const hint = (v: FamilyView, id: string) =>
  v.sections.flatMap((s) => s.cards).find((c) => c.personId === id)?.hint ?? null;

describe('A3 Appachan\'s family', () => {
  const v = view('ittoop');
  it('title, trail word and centre block', () => {
    expect(v.title).toBe("Appachan's family");
    expect(v.crumb).toBe('Appachan');
    expect(v.focus).toMatchObject({
      name: 'Ittoop',
      relationshipLine: "Dad's father",
      inMemory: true,
      fullNameLine: 'Full name: Antony Ittoop',
      showAddPhoto: true,
      houseTag: null,
    });
    expect(v.focus.call?.text).toBe('You call him Appachan');
  });
  it('sections in order: His wife, His children', () => {
    expect(v.sections.map((s) => s.title)).toEqual(['His wife', 'His children']);
    expect(ids(section(v, 'spouses')!.cards)).toEqual(['ammachi']);
    expect(ids(section(v, 'children')!.cards)).toEqual(['josekutty', 'joymon', 'kunjumol', 'kunjumon']);
  });
  it('the placeholder wife reads "Name not added" with a real "You call her" line', () => {
    const card = section(v, 'spouses')!.cards[0];
    expect(card).toMatchObject({ name: 'Name not added', isPlaceholder: true, inMemory: true });
    expect(card.call?.text).toBe('You call her Ammachi');
  });
  it('hint lines on the children', () => {
    expect(hint(v, 'josekutty')).toBe('His family: wife, 2 children');
    expect(hint(v, 'joymon')).toBe('His family: wife, 2 children');
    expect(hint(v, 'kunjumol')).toBe('Her family: husband, 2 children');
    expect(hint(v, 'kunjumon')).toBe('His family: wife, 1 daughter');
    expect(hint(v, 'ammachi')).toBeNull();
  });
  it('Add button', () => {
    expect(v.addLabel).toBe("Add to Appachan's family");
  });
});

describe('A4 Achachan\'s family', () => {
  const v = view('josekutty');
  it('sections and order', () => {
    expect(v.title).toBe("Achachan's family");
    expect(v.focus.fullNameLine).toBe('Full name: Jose Antony Kokkad');
    expect(v.sections.map((s) => s.title)).toEqual(['His wife', 'His children', 'His parents', 'His brothers and sisters']);
    expect(ids(section(v, 'children')!.cards)).toEqual(['annu', 'appu']);
    expect(ids(section(v, 'parents')!.cards)).toEqual(['ittoop', 'ammachi']);
    expect(ids(section(v, 'siblings')!.cards)).toEqual(['joymon', 'kunjumol', 'kunjumon']);
  });
  it('Annu Chechi\'s card says "Her family: husband, 2 sons"; Appu has no hint (T1)', () => {
    expect(hint(v, 'annu')).toBe('Her family: husband, 2 sons');
    expect(hint(v, 'appu')).toBeNull();
    expect(hint(v, 'joymon')).toBe('His family: wife, 2 children');
  });
});

describe('A5 Annu Chechi\'s family: the answer', () => {
  const v = view('annu');
  it('both sons as full cards, eldest first', () => {
    expect(v.title).toBe("Annu Chechi's family");
    const kids = section(v, 'children')!.cards;
    expect(kids.map((k) => [k.name, k.call?.text, k.relationshipLine])).toEqual([
      ['Kunjoottan', 'You call him Kunjoottan', "Annu Chechi's elder son, age 8"],
      ['Chikku', 'You call him Chikku', "Annu Chechi's younger son, age 5"],
    ]);
  });
  it('sections: husband, children, parents, siblings, then grandparents collapsed', () => {
    expect(v.sections.map((s) => [s.title, s.collapsed])).toEqual([
      ['Her husband', false],
      ['Her children', false],
      ['Her parents', false],
      ['Her brothers and sisters', false],
      ['Her grandparents', true],
    ]);
    expect(ids(section(v, 'spouses')!.cards)).toEqual(['bibin']);
    expect(ids(section(v, 'parents')!.cards)).toEqual(['josekutty', 'lissy']);
  });
  it('no hint where the family is already on the view', () => {
    expect(hint(v, 'josekutty')).toBeNull();
    expect(hint(v, 'lissy')).toBeNull();
    expect(hint(v, 'bibin')).toBeNull();
  });
  it('Add button', () => {
    expect(v.addLabel).toBe("Add to Annu Chechi's family");
  });
});

describe('A6 Kunjoottan\'s family: a leaf still re-centres', () => {
  const v = view('kunjoottan');
  it('parents, siblings, grandparents (2 people, collapsed)', () => {
    expect(v.sections.map((s) => s.key)).toEqual(['parents', 'siblings', 'grandparents']);
    expect(ids(section(v, 'parents')!.cards)).toEqual(['bibin', 'annu']);
    expect(ids(section(v, 'siblings')!.cards)).toEqual(['chikku']);
    expect(section(v, 'grandparents')).toMatchObject({ collapsed: true, countLabel: '2 people', title: 'His grandparents' });
    expect(v.focus.fullNameLine).toBe('Full name: Aaron Bibin');
    expect(v.edgeNote).toBeNull();
  });
});

describe('C1, C2 Valiyamma\'s family: married in, birth family collapsed last', () => {
  const v = view('lissy');
  it('tag, sections and the collapsed birth family', () => {
    expect(v.title).toBe("Valiyamma's family");
    expect(v.focus.houseTag).toBe('Married in, from the Chiramel family');
    expect(v.focus.fullNameLine).toBe('Full name: Lissy Jose');
    expect(v.sections.map((s) => s.title)).toEqual(['Her husband', 'Her children', 'Her birth family (Chiramel)']);
    const birth = section(v, 'birthFamily')!;
    expect(birth).toMatchObject({ collapsed: true, countLabel: '2 people', empty: null });
    expect(birth.cards.map((c) => [c.name, c.call?.text, c.relationshipLine, c.inMemory])).toEqual([
      ['Ouseph', 'You call him Ouseph', "Valiyamma's father", true],
      ['Shaju', 'You call him Shaju', "Valiyamma's brother", false],
    ]);
    expect(hint(v, 'annu')).toBe('Her family: husband, 2 sons');
  });
});

describe('C3 Shaju\'s family: the edge', () => {
  const v = view('shaju');
  it('"From the Chiramel family", parents, sister with hint, edge note', () => {
    expect(v.title).toBe("Shaju's family");
    expect(v.focus.houseTag).toBe('From the Chiramel family');
    expect(ids(section(v, 'parents')!.cards)).toEqual(['ouseph']);
    expect(ids(section(v, 'siblings')!.cards)).toEqual(['lissy']);
    expect(hint(v, 'lissy')).toBe('Her family: husband, 2 children');
    expect(v.edgeNote).toBe('No more family has been added here.');
    expect(v.addLabel).toBe("Add to Shaju's family");
  });
});

describe('C4 Amma\'s family', () => {
  const v = view('mini');
  it('no married-in tag for Tony\'s mother', () => {
    expect(v.title).toBe("Amma's family");
    expect(v.focus.houseTag).toBe('From the Chempakamattom family');
    expect(v.focus.fullNameLine).toBe('Full name: Minimol Antony');
    expect(v.sections.map((s) => s.title)).toEqual(['Her husband', 'Her children', 'Her parents', 'Her brothers and sisters']);
  });
  it('Tony\'s own card is "This is you"', () => {
    const me = section(v, 'children')!.cards[0];
    expect(me).toMatchObject({ personId: 'tony', isViewer: true, relationshipLine: 'This is you', call: null });
  });
  it('Sunny shows "His family: 1 son"', () => {
    expect(hint(v, 'sunny')).toBe('His family: 1 son');
    expect(ids(section(v, 'parents')!.cards)).toEqual(['varkeychan', 'mariakutty']);
  });
});

describe('C5 Bibin Chettan\'s family: empty birth family', () => {
  const v = view('bibin');
  it('open, with the dashed-box text and button', () => {
    expect(v.title).toBe("Bibin Chettan's family");
    expect(v.focus.houseTag).toBe('Married in, from the Puthenpurakkal family');
    const birth = section(v, 'birthFamily')!;
    expect(birth).toMatchObject({
      title: 'His birth family (Puthenpurakkal)',
      collapsed: false,
      cards: [],
      empty: { text: 'No one from his birth family has been added.', action: 'Add his birth family' },
    });
  });
});

describe('E1 Ammachi: placeholder view', () => {
  const v = view('ammachi');
  it('"Name not added", "Add her name", no "Add photo"', () => {
    expect(v.title).toBe("Ammachi's family");
    expect(v.focus).toMatchObject({ name: 'Name not added', isPlaceholder: true, addNameLabel: 'Add her name', showAddPhoto: false });
    expect(v.focus.call?.text).toBe('You call her Ammachi');
    expect(ids(section(v, 'spouses')!.cards)).toEqual(['ittoop']);
    expect(hint(v, 'kunjumon')).toBe('His family: wife, 1 daughter');
  });
});

describe('D11 Appa\'s family', () => {
  const v = view('joymon');
  it('title and sections', () => {
    expect(v.title).toBe("Appa's family");
    expect(v.sections.map((s) => s.title)).toEqual(['His wife', 'His children', 'His parents', 'His brothers and sisters']);
    expect(hint(v, 'josekutty')).toBe('His family: wife, 2 children');
  });
});

describe('A11 Josekutty\'s family, as Bibin sees it', () => {
  const bibin = relationsFor('bibin', graph);
  const v = view('josekutty', bibin);
  it('uses the called name for the title, and Annu\'s words on the cards', () => {
    expect(v.title).toBe("Josekutty's family");
    expect(v.focus.call?.text).toBe('Annu calls him Appa');
    const sib = section(v, 'siblings')!.cards;
    expect(sib.map((c) => [c.name, c.call?.text, c.relationshipLine, c.hint])).toEqual([
      ['Joymon', 'Annu calls him Kochachan', "Annu's father's younger brother", 'His family: wife, 2 children'],
      ['Kunjumol', 'Annu calls her Ammayi', "Annu's father's younger sister", 'Her family: husband, 2 children'],
      ['Kunjumon', 'Annu calls him Kochachan', "Annu's father's youngest brother", 'His family: wife, 1 daughter'],
    ]);
    const kids = section(v, 'children')!.cards;
    expect(kids.map((c) => c.call?.text)).toEqual(['You call her Annu', 'Annu calls him Appu']);
  });
});

describe('Thomachan\'s family: a populated birth family (seed addition)', () => {
  const v = view('thomachan');
  it('birth family lists parents and brother', () => {
    const birth = section(v, 'birthFamily')!;
    expect(birth.title).toBe('His birth family (Kalarickal)');
    expect(ids(birth.cards)).toEqual(['mathai', 'annamma', 'jomon']);
    expect(birth.countLabel).toBe('3 people');
  });
});

// ---------- Home ----------

const peopleIds = (s: HomeSection | undefined) => (s?.kind === 'people' ? ids(s.cards) : []);

describe('A1, A2 Home for Tony', () => {
  const home = buildHome(graph, tony);
  const byKey = (k: string) => home.sections.find((s) => s.key === k);
  it('section order', () => {
    expect(home.sections.map((s) => s.title)).toEqual(['My household', 'Grandparents', "Dad's side · Kokkad family", "Mom's side · Chempakamattom family"]);
    expect(home.marriedInViewer).toBe(false);
  });
  it('My household: parents then sister (Tony has no spouse or children)', () => {
    expect(peopleIds(byKey('household'))).toEqual(['joymon', 'mini', 'tinu']);
  });
  it('Grandparents: Dad\'s side then Mom\'s side', () => {
    expect(peopleIds(byKey('grandparents'))).toEqual(['ittoop', 'ammachi', 'varkeychan', 'mariakutty']);
  });
  it('Dad\'s side household cards with counts', () => {
    const s = byKey('dadsSide');
    if (s?.kind !== 'households') throw new Error('expected households');
    expect(s.households.map((h) => [ids(h.rows), h.seeLabel])).toEqual([
      [['josekutty', 'lissy'], "See Achachan's family, 7 people"],
      [['kunjumol', 'thomachan'], "See Ammayi's family, 6 people"],
      [['kunjumon', 'sheeba'], "See Kochachan's family, 3 people"],
    ]);
    expect(s.households[0].rows.map((r) => r.relationshipLine)).toEqual(["Dad's eldest brother", "Achachan's wife"]);
  });
  it('Mom\'s side: Ammachan, 2 people', () => {
    const s = byKey('momsSide');
    if (s?.kind !== 'households') throw new Error('expected households');
    expect(s.households.map((h) => [ids(h.rows), h.seeLabel])).toEqual([[['sunny'], "See Ammachan's family, 2 people"]]);
  });
  it('no hint lines on Home', () => {
    for (const s of home.sections) {
      if (s.kind === 'people') expect(s.cards.every((c) => c.hint === null)).toBe(true);
    }
  });
  it('count rule matches the spec sample (Achachan 7, Ammayi 6, Kochachan 3, Ammachan 2)', () => {
    expect([householdCount(graph, 'josekutty'), householdCount(graph, 'kunjumol'), householdCount(graph, 'kunjumon'), householdCount(graph, 'sunny')]).toEqual([7, 6, 3, 2]);
  });
});

describe('A9 Home for Mariakutty', () => {
  const home = buildHome(graph, relationsFor('mariakutty', graph));
  it('My household, then My children\'s families', () => {
    expect(home.sections.map((s) => s.title)).toEqual(['My household', "My children's families"]);
    expect(peopleIds(home.sections[0])).toEqual(['varkeychan']);
    const s = home.sections[1];
    if (s.kind !== 'households') throw new Error('expected households');
    expect(s.households.map((h) => [ids(h.rows), h.seeLabel])).toEqual([
      [['mini', 'joymon'], "See Mini's family, 4 people"],
      [['sunny'], "See Sunny's family, 2 people"],
    ]);
  });
});

describe('A10 Home for Bibin, a married-in viewer', () => {
  const home = buildHome(graph, relationsFor('bibin', graph));
  it('household, Annu\'s family second, own family last with the dashed box', () => {
    expect(home.marriedInViewer).toBe(true);
    expect(home.sections.map((s) => s.title)).toEqual(['My household', "Annu's family", 'My own family (Puthenpurakkal)']);
    expect(peopleIds(home.sections[0])).toEqual(['annu', 'kunjoottan', 'chikku']);
    const fam = home.sections[1];
    if (fam.kind !== 'households') throw new Error('expected households');
    expect(fam.households[0].seeLabel).toBe("See Josekutty's family, 7 people");
    expect(fam.households[0].rows.map((r) => [r.call?.text, r.relationshipLine])).toEqual([
      ['Annu calls him Appa', "Annu's father"],
      ['Annu calls her Amma', "Annu's mother"],
    ]);
    const own = home.sections[2];
    expect(own).toMatchObject({
      kind: 'group',
      sections: [],
      empty: { text: 'No one from your own family has been added.', action: 'Add my family' },
    });
  });
});

describe('Home for Mini, a married-in viewer with her own family recorded', () => {
  const home = buildHome(graph, relationsFor('mini', graph));
  it('Joymon\'s family second, then her siblings\' families, then My own family (Chempakamattom)', () => {
    expect(home.sections.map((s) => s.title)).toEqual([
      'My household',
      "Joymon's family",
      "My brothers' and sisters' families",
      'My own family (Chempakamattom)',
    ]);
    const own = home.sections[3];
    if (own.kind !== 'group') throw new Error('expected group');
    expect(own.sections.map((s) => s.title)).toEqual(['My parents']);
  });
});
