import { describe, expect, it } from 'vitest';

import { buildHome } from '../../kinship/home';
import { buildHomePrompts } from '../../kinship/prompts';
import { callLine } from '../../kinship/labels';
import { personCard } from '../../kinship/cards';
import { viewerFamilies } from '../../kinship/families';
import { getTermPack, mlChristianPack, enPack, packsForDevice, packChoiceTitle, packChoiceSubline } from '../../kinship/packs';
import { buildRelations } from '../../kinship/relations';
import { FamilyGraph } from '../../model/graph';
import { addRelativeWithFamily, defaultHouseFor, emptyFamilyData, findHouseByName } from '../../model/operations';
import type { FamilyData } from '../../model/types';
import { FAMILY_STORAGE_KEY, MemoryFamilyRepository } from '../../store/memoryRepository';
import { MemoryKeyValueStore, type KeyValueStore } from '../../store/repository';
import {
  dismissedFor,
  PhoneSettingsStore,
  SETTINGS_STORAGE_KEY,
  termPackIdFor,
  withDismissedPrompt,
  withTermPack,
  type PhoneSettings,
} from '../../store/settings';
import { OnboardingController } from '../controller';
import {
  currentStep,
  deathFromParts,
  finish,
  reconcile,
  routeForStep,
  saveMe,
  saveParent,
  saveWords,
  skipParent,
  skipWords,
  stepLabel,
  type FlowState,
  type ParentInput,
  type StepResult,
} from '../flow';
import { buildReveal } from '../reveal';

const TODAY = new Date(2026, 11, 6);

const fresh = (): FlowState => ({ data: emptyFamilyData(), settings: { viewerId: '', recentViewerIds: [], onboarding: { step: 'me' } } });

function saved(r: StepResult): FlowState {
  if (r.kind !== 'saved') throw new Error(`Expected a save, got ${JSON.stringify(r)}`);
  return r.state;
}

const joy: ParentInput = { calledName: 'Joy', familyName: 'Kokkad', inMemory: false };
const mini: ParentInput = { calledName: 'Mini', familyName: 'Chempakamattom', inMemory: false };

/** Tony's whole first run: Joy of Kokkad, Mini of Chempakamattom, "Appa and Amma". */
function tonyRun(words: Parameters<typeof saveWords>[1] = { kind: 'pack', packId: 'ml-christian' }): FlowState {
  let s = saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' }));
  s = saved(saveParent(s, 'father', joy));
  s = saved(saveParent(s, 'mother', mini));
  s = saved(saveWords(s, words));
  return saved(finish(s));
}

function view(s: FlowState) {
  const graph = new FamilyGraph(s.data);
  const viewerId = s.settings.viewerId;
  const pack = getTermPack(termPackIdFor(s.settings, viewerId, s.data.meta.defaultTermPackId));
  const own = s.settings.ownWordsByViewer?.[viewerId];
  const relations = buildRelations(graph, viewerId, { today: TODAY, pack, overrides: own ? { byPerson: own } : undefined });
  const call = (id: string) => callLine(graph.require(id), relations.require(id).term)?.text;
  return { graph, relations, call, me: graph.require(viewerId) };
}

const byName = (data: FamilyData, name: string) => {
  const p = data.people.find((x) => x.calledName === name);
  if (!p) throw new Error(`No ${name}`);
  return p;
};

/** A KeyValueStore that records every write, in order. */
class RecordingStore implements KeyValueStore {
  inner = new MemoryKeyValueStore();
  writes: string[] = [];
  getItem(k: string) {
    return this.inner.getItem(k);
  }
  async setItem(k: string, v: string) {
    this.writes.push(k);
    await this.inner.setItem(k, v);
  }
  removeItem(k: string) {
    return this.inner.removeItem(k);
  }
}

async function controllerOn(store: KeyValueStore) {
  const repo = new MemoryFamilyRepository(store);
  const settings = new PhoneSettingsStore(store);
  await repo.load();
  await settings.load();
  const c = new OnboardingController(repo, settings);
  await c.reconcile();
  return { repo, settings, c };
}

// ---------- T1: a fresh install ----------

describe('T1 a phone with no family data', () => {
  it('opens on O1: step "me", the welcome route, no people, no sample family', async () => {
    const { repo, settings } = await controllerOn(new MemoryKeyValueStore());
    const state = { data: repo.getData(), settings: settings.get() };
    expect(state.data.people).toEqual([]);
    expect(currentStep(state)).toBe('me');
    expect(routeForStep(currentStep(state))).toBe('/onboarding');
  });
  it('a phone with a family from before the first run existed opens Home', () => {
    const data = { ...emptyFamilyData(), people: [{ id: 'a', calledName: 'A', gender: 'male' as const, lifeStatus: 'living' as const }] };
    expect(currentStep({ data, settings: { viewerId: 'a', recentViewerIds: ['a'] } })).toBe('done');
  });
});

// ---------- O2 ----------

describe('O2 you', () => {
  it('T2: an empty name shows the error and saves no one', () => {
    const r = saveMe(fresh(), { calledName: '   ', gender: 'male' });
    expect(r).toEqual({ kind: 'invalid', error: 'Type your name.' });
  });
  it('T3: "Tony" and Son makes one male person, the viewer, and moves to Step 2 of 4', () => {
    const s = saved(saveMe(fresh(), { calledName: ' Tony ', gender: 'male' }));
    expect(s.data.people).toHaveLength(1);
    expect(s.data.people[0]).toMatchObject({ calledName: 'Tony', gender: 'male', lifeStatus: 'living' });
    expect(s.settings.viewerId).toBe(s.data.people[0].id);
    expect(s.settings.recentViewerIds).toEqual([s.data.people[0].id]);
    expect(currentStep(s)).toBe('father');
    expect(stepLabel(currentStep(s))).toBe('Step 2 of 4');
  });
  it('neither son nor daughter is allowed: gender unknown', () => {
    const s = saved(saveMe(fresh(), { calledName: 'Tony', gender: null }));
    expect(s.data.people[0].gender).toBe('unknown');
  });
  it('Back then Next updates "me"; it never makes a second person', () => {
    let s = saved(saveMe(fresh(), { calledName: 'Tony', gender: null }));
    s = saved(saveMe(s, { calledName: 'Tonymon', gender: 'male' }));
    expect(s.data.people).toHaveLength(1);
    expect(s.data.people[0]).toMatchObject({ calledName: 'Tonymon', gender: 'male' });
  });
});

// ---------- O3, O4 ----------

describe('O3 father', () => {
  const afterMe = () => saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' }));

  it('T4: Joy, Kokkad: Joy is Tony\'s father, a house named Kokkad exists, Joy belongs to it, Tony takes it', () => {
    const s = saved(saveParent(afterMe(), 'father', joy));
    const g = new FamilyGraph(s.data);
    const tony = byName(s.data, 'Tony');
    const dad = g.fatherOf(tony.id)!;
    expect(dad.calledName).toBe('Joy');
    expect(s.data.houses).toHaveLength(1);
    expect(g.house(dad.houseId)?.name).toBe('Kokkad');
    expect(g.require(tony.id).houseId).toBe(dad.houseId);
    expect(currentStep(s)).toBe('mother');
  });

  it('T5: skip writes nothing: no person, no house; only the step moves to O4', () => {
    const before = afterMe();
    const s = saved(skipParent(before, 'father'));
    expect(s.data).toBe(before.data);
    expect(s.data.people).toHaveLength(1);
    expect(s.data.houses).toHaveLength(0);
    expect(currentStep(s)).toBe('mother');
  });

  it('an empty name asks for it, or Skip', () => {
    expect(saveParent(afterMe(), 'father', { ...joy, calledName: '' })).toEqual({ kind: 'invalid', error: 'Type his name, or tap Skip.' });
  });

  it('no family name: no house is made and the side has no name', () => {
    const s = saved(saveParent(afterMe(), 'father', { ...joy, familyName: '' }));
    expect(s.data.houses).toEqual([]);
    const { graph } = view(s);
    expect(graph.fatherOf(s.settings.viewerId)?.houseId).toBeUndefined();
  });

  it('T6: in memory with a date: In memory on his card, and the day is stored for Dates', () => {
    const death = deathFromParts({ day: '12', month: '1', year: '2019' }, TODAY).death;
    expect(death).toEqual({ date: '2019-01-12' });
    let s = saved(saveParent(afterMe(), 'father', { ...joy, inMemory: true, death }));
    s = saved(skipParent(s, 'mother'));
    s = saved(finish(saved(skipWords(s))));
    const { graph, relations } = view(s);
    const dad = graph.fatherOf(s.settings.viewerId)!;
    expect(dad).toMatchObject({ lifeStatus: 'inMemory', death: { date: '2019-01-12' } });
    expect(personCard({ graph, relations }, dad.id).inMemory).toBe(true);
    // The remembrance day word comes from the pack.
    expect(mlChristianPack.remembranceDay).toBe('Ormma');
    expect(enPack.remembranceDay).toBe('Remembrance day');
  });

  it('the date boxes: a year alone is kept, a wrong date asks to check it', () => {
    expect(deathFromParts({ day: '', month: '', year: '2019' }, TODAY)).toEqual({ death: { year: 2019 } });
    expect(deathFromParts({ day: '31', month: '2', year: '2019' }, TODAY).error).toBe('Check the date, or leave it empty.');
    expect(deathFromParts({ day: '', month: '', year: '' }, TODAY)).toEqual({});
  });

  it('T16: Back from O4, "Joy" to "Joymon", Next: still one father, now Joymon', () => {
    let s = saved(saveParent(afterMe(), 'father', joy));
    s = saved(saveParent(s, 'father', { ...joy, calledName: 'Joymon' }));
    const g = new FamilyGraph(s.data);
    const tony = byName(s.data, 'Tony');
    expect(g.parentsOf(tony.id).map((p) => p.calledName)).toEqual(['Joymon']);
    expect(s.data.people).toHaveLength(2);
    expect(s.data.parentOf).toHaveLength(1);
    expect(s.data.houses).toHaveLength(1);
    // The step does not go backwards.
    expect(currentStep(s)).toBe('mother');
  });

  it('Back then Next with a changed family name renames the house only he and his child use', () => {
    let s = saved(saveParent(afterMe(), 'father', joy));
    const id = s.data.houses[0].id;
    s = saved(saveParent(s, 'father', { ...joy, familyName: 'Kokkattu' }));
    expect(s.data.houses).toEqual([{ id, name: 'Kokkattu' }]);
  });

  it('Back then Next with the family name cleared drops the house', () => {
    let s = saved(saveParent(afterMe(), 'father', joy));
    s = saved(saveParent(s, 'father', { ...joy, familyName: '' }));
    expect(s.data.houses).toEqual([]);
    expect(byName(s.data, 'Tony').houseId).toBeUndefined();
  });
});

describe('O4 mother and O4b same family name', () => {
  const afterDad = () => saved(saveParent(saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' })), 'father', joy));

  it('Mini, Chempakamattom: a second house, Mini is the mother, married to Joy', () => {
    const s = saved(saveParent(afterDad(), 'mother', mini));
    const g = new FamilyGraph(s.data);
    const tony = byName(s.data, 'Tony');
    const mom = g.motherOf(tony.id)!;
    expect(mom.calledName).toBe('Mini');
    expect(g.house(mom.houseId)?.name).toBe('Chempakamattom');
    expect(g.spousesOf(mom.id).map((p) => p.calledName)).toEqual(['Joy']);
    // Tony stays born into his father's family.
    expect(g.require(tony.id).houseId).toBe(g.fatherOf(tony.id)?.houseId);
    expect(currentStep(s)).toBe('words');
  });

  it('T7: "kokkad " asks rather than merging silently; nothing is saved until answered', () => {
    const before = afterDad();
    const r = saveParent(before, 'mother', { ...mini, familyName: 'kokkad ' });
    expect(r.kind).toBe('ask');
    if (r.kind !== 'ask') return;
    expect(r.question.houseName).toBe('Kokkad');
    expect(r.question.helper).toBe("Your father's family is also called Kokkad.");
    expect(findHouseByName(before.data, '  KOK kad')).toHaveLength(1);
  });

  it('T7: "Yes, the same family" leaves one house', () => {
    const s = saved(saveParent(afterDad(), 'mother', { ...mini, familyName: 'kokkad ' }, 'same'));
    expect(s.data.houses.map((h) => h.name)).toEqual(['Kokkad']);
    const { graph } = view(s);
    const me = s.settings.viewerId;
    expect(graph.motherOf(me)?.houseId).toBe(graph.fatherOf(me)?.houseId);
    const reveal = buildReveal(graph, view(s).relations);
    expect(reveal.groups.map((g) => g.title)).toEqual(["Dad's side · Kokkad family", "Mom's side · Kokkad family"]);
    expect(reveal.helper).toBe('Both sides are the Kokkad family.');
  });

  it('T7: "No, two families with the same name" leaves two houses with the same name', () => {
    const s = saved(saveParent(afterDad(), 'mother', { ...mini, familyName: 'kokkad ' }, 'different'));
    expect(s.data.houses.map((h) => h.name)).toEqual(['Kokkad', 'kokkad']);
    expect(new Set(s.data.houses.map((h) => h.id)).size).toBe(2);
  });

  it('Back then Next keeps the earlier answer without asking again', () => {
    let s = saved(saveParent(afterDad(), 'mother', { ...mini, familyName: 'Kokkad' }, 'different'));
    const r = saveParent(s, 'mother', { ...mini, calledName: 'Minimol', familyName: 'Kokkad' });
    expect(r.kind).toBe('saved');
    s = saved(r);
    expect(s.data.houses).toHaveLength(2);
    expect(byName(s.data, 'Minimol')).toBeTruthy();
  });

  it('skip writes nothing', () => {
    const before = afterDad();
    const s = saved(skipParent(before, 'mother'));
    expect(s.data).toBe(before.data);
    expect(currentStep(s)).toBe('words');
  });

  it('mother first, father later (Back after skipping him): the two are married', () => {
    let s = saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' }));
    s = saved(skipParent(s, 'father'));
    s = saved(saveParent(s, 'mother', mini));
    s = saved(saveParent(s, 'father', joy));
    const g = new FamilyGraph(s.data);
    expect(g.spousesOf(g.fatherOf(s.settings.viewerId)!.id).map((p) => p.calledName)).toEqual(['Mini']);
    expect(currentStep(s)).toBe('words');
  });
});

// ---------- O5 ----------

describe('O5 family words', () => {
  it('rows are built from each pack; packs in the phone\'s language come first; nothing preselected', () => {
    expect(packsForDevice('ml-IN').map((p) => p.id)).toEqual(['ml-christian', 'en']);
    expect(packsForDevice('en-IN').map((p) => p.id)).toEqual(['en', 'ml-christian']);
    expect(packChoiceTitle(mlChristianPack)).toBe('Appa and Amma');
    expect(packChoiceSubline(mlChristianPack)).toBe('Malayalam words, Kerala Christian. Also Appachan, Ammachi, Chettan, Chechi.');
    expect(packChoiceTitle(enPack)).toBe('Dad and Mom');
    expect(packChoiceSubline(enPack)).toBe('English words. Also Grandpa, Grandma, Uncle, Aunt.');
  });

  it('the pack choice is stored per viewer, and the first choice becomes the phone default', () => {
    const s = tonyRun();
    const tony = s.settings.viewerId;
    expect(s.settings.termPackByViewer).toEqual({ [tony]: 'ml-christian' });
    expect(s.settings.defaultTermPack).toBe('ml-christian');
    // Another person on the same phone can choose English without changing Tony's words.
    const other = withTermPack(s.settings, 'someone-else', 'en');
    expect(termPackIdFor(other, tony)).toBe('ml-christian');
    expect(termPackIdFor(other, 'someone-else')).toBe('en');
    expect(other.defaultTermPack).toBe('ml-christian');
  });

  it('T8: "Appa and Amma": Home says "You call him Appa" and "You call her Amma"', () => {
    const s = tonyRun();
    const { call, graph } = view(s);
    const me = s.settings.viewerId;
    expect(call(graph.fatherOf(me)!.id)).toBe('You call him Appa');
    expect(call(graph.motherOf(me)!.id)).toBe('You call her Amma');
  });

  it('T9: Skip uses English: "You call him Dad", and no Malayalam word anywhere', () => {
    let s = saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' }));
    s = saved(saveParent(s, 'father', joy));
    s = saved(saveParent(s, 'mother', mini));
    s = saved(finish(saved(skipWords(s))));
    expect(s.settings.termPackByViewer?.[s.settings.viewerId]).toBe('en');
    const { call, graph, relations } = view(s);
    const me = s.settings.viewerId;
    expect(call(graph.fatherOf(me)!.id)).toBe('You call him Dad');
    const malayalam = new Set(Object.values(mlChristianPack.table));
    for (const r of relations.all()) {
      if (r.term.kind === 'word') expect(malayalam.has(r.term.word)).toBe(false);
    }
  });

  it('"Something else": English, plus the two words as the viewer\'s own words', () => {
    let s = saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' }));
    s = saved(saveParent(s, 'father', joy));
    s = saved(saveParent(s, 'mother', mini));
    const dad = byName(s.data, 'Joy').id;
    const mom = byName(s.data, 'Mini').id;
    s = saved(finish(saved(saveWords(s, { kind: 'own', words: { [dad]: 'Achan', [mom]: ' Ammachi ' } }))));
    expect(s.settings.termPackByViewer?.[s.settings.viewerId]).toBe('en');
    expect(s.settings.ownWordsByViewer?.[s.settings.viewerId]).toEqual({ [dad]: 'Achan', [mom]: 'Ammachi' });
    const { call } = view(s);
    expect(call(dad)).toBe('You call him Achan');
    expect(call(mom)).toBe('You call her Ammachi');
  });

  it('T19: changing the words later updates every line and keeps words typed by hand', () => {
    let s = saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' }));
    s = saved(saveParent(s, 'father', joy));
    s = saved(saveParent(s, 'mother', mini));
    const dad = byName(s.data, 'Joy').id;
    const mom = byName(s.data, 'Mini').id;
    s = saved(finish(saved(saveWords(s, { kind: 'own', words: { [dad]: 'Achan' } }))));
    // O9: pick "Appa and Amma" from Home.
    s = saved(saveWords(s, { kind: 'pack', packId: 'ml-christian' }));
    expect(currentStep(s)).toBe('done');
    const { call } = view(s);
    expect(call(dad)).toBe('You call him Achan');
    expect(call(mom)).toBe('You call her Amma');
  });

  it('T10: a relative the pack has no word for shows the English line and the name, never a guess', () => {
    const s = tonyRun();
    const miniId = byName(s.data, 'Mini').id;
    // Mom's brother's wife: the Malayalam pack has no agreed word for MBW.
    const b = addRelativeWithFamily(s.data, miniId, 'brother', { calledName: 'Sunny' }, { keepDefault: true });
    if (b.kind !== 'saved') throw new Error('expected save');
    const w = addRelativeWithFamily(b.data, b.personId, 'wife', { calledName: 'Rosa' }, { name: '' });
    if (w.kind !== 'saved') throw new Error('expected save');
    const { call, relations } = view({ ...s, data: w.data });
    expect(call(b.personId)).toBe('You call him Ammachan');
    expect(call(w.personId)).toBe('You call her Rosa');
    expect(relations.require(w.personId).term.kind).toBe('fallback');
    expect(relations.require(w.personId).relationshipLine).toMatch(/wife/);
  });
});

// ---------- O6 and Home ----------

describe('O6 reveal and Home on day one', () => {
  it('families appear as "Dad\'s side · Kokkad family" and "Mom\'s side · Chempakamattom family"', () => {
    const s = tonyRun();
    const { graph, relations } = view(s);
    const reveal = buildReveal(graph, relations);
    expect(reveal.title).toBe('Your family has started');
    expect(reveal.me).toMatchObject({ name: 'Tony', relationshipLine: 'This is you' });
    expect(reveal.groups.map((g) => [g.title, g.card?.name, g.card?.call?.text, g.card?.relationshipLine])).toEqual([
      ["Dad's side · Kokkad family", 'Joy', 'You call him Appa', 'Your father'],
      ["Mom's side · Chempakamattom family", 'Mini', 'You call her Amma', 'Your mother'],
    ]);
    expect(reveal.helper).toBe('Two sides, two families. Everyone you add next goes to the right side.');
    expect(viewerFamilies(graph, s.settings.viewerId).map((f) => f.label)).toEqual([
      "Dad's side · Kokkad family",
      "Mom's side · Chempakamattom family",
    ]);
  });

  it('reveal variants: one parent skipped, no family name, both skipped', () => {
    let s = saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' }));
    s = saved(saveParent(s, 'father', { ...joy, familyName: '' }));
    s = saved(skipParent(s, 'mother'));
    let v = view(s);
    let r = buildReveal(v.graph, v.relations);
    expect(r.groups.map((g) => [g.title, g.card?.name ?? null])).toEqual([["Dad's side", 'Joy'], ["Mom's side", null]]);
    expect(r.helper).toBe('Everyone you add next goes to the right side.');

    s = saved(skipParent(saved(skipParent(saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' })), 'father')), 'mother'));
    v = view(s);
    r = buildReveal(v.graph, v.relations);
    expect(r.title).toBe('You are in. Now add your family');
    expect(r.button).toBe('See my family');
  });

  it('T11: Home lists Joy then Mini; the grandparents prompts name both families; at most three prompts', () => {
    const s = tonyRun();
    const { graph, relations } = view(s);
    const home = buildHome(graph, relations, { prompts: { dismissed: new Set() } });
    const household = home.sections.find((x) => x.key === 'household');
    expect(household?.kind === 'people' && household.cards.map((c) => c.name)).toEqual(['Joy', 'Mini']);
    expect(home.prompts.length).toBeLessThanOrEqual(3);
    expect(home.prompts.map((p) => [p.place, p.text, p.action])).toEqual([
      ['household', 'Do you have brothers or sisters?', 'Add a brother or sister'],
      ['grandparents', "Joy's parents, the Kokkad family, are not added yet.", "Add Joy's parents"],
      ['grandparents', "Mini's parents, the Chempakamattom family, are not added yet.", "Add Mini's parents"],
    ]);
    // Grandparents shows with prompts only; the side sections stay hidden until a parent has a parent or sibling.
    expect(home.sections.map((x) => x.title)).toEqual(['My household', 'Grandparents']);
    expect(s.settings.onboarding).toEqual({ step: 'done', startedNote: true });
  });

  it('T12: "Add Joy\'s parents" offers Father and Mother; Father shows "Family: Kokkad"; then the prompt moves to his siblings', () => {
    const s = tonyRun();
    const { graph } = view(s);
    const prompt = buildHomePrompts(graph, s.settings.viewerId).find((p) => p.key === 'dad.parents')!;
    expect(prompt.target).toEqual({ kind: 'add', centreId: byName(s.data, 'Joy').id, slots: ['father', 'mother'] });
    const joyId = byName(s.data, 'Joy').id;
    expect(graph.house(defaultHouseFor(graph, joyId, 'father'))?.name).toBe('Kokkad');
    expect(defaultHouseFor(graph, joyId, 'mother')).toBeUndefined();

    const r = addRelativeWithFamily(s.data, joyId, 'father', { calledName: 'Ittoop' }, { keepDefault: true });
    if (r.kind !== 'saved') throw new Error('expected save');
    expect(r.houseName).toBe('Kokkad');
    const after = view({ ...s, data: r.data });
    const home = buildHome(after.graph, after.relations, { prompts: { dismissed: new Set() } });
    const gp = home.sections.find((x) => x.key === 'grandparents');
    expect(gp?.kind === 'people' && gp.cards.map((c) => c.name)).toEqual(['Ittoop']);
    expect(after.call(r.personId)).toBe('You call him Appachan');
    const dadSide = home.sections.find((x) => x.key === 'dadsSide');
    expect(dadSide?.title).toBe("Dad's side · Kokkad family");
    expect(dadSide?.kind !== 'group' && dadSide?.prompts?.map((p) => p.text)).toEqual(['Does Joy have brothers or sisters?']);
  });

  it('the add form never merges a typed family name silently', () => {
    const s = tonyRun();
    const joyId = byName(s.data, 'Joy').id;
    const ask = addRelativeWithFamily(s.data, joyId, 'mother', { calledName: 'Mary' }, { name: 'chempakamattom' });
    expect(ask).toEqual({ kind: 'ask', houseId: expect.any(String), houseName: 'Chempakamattom' });
    const two = addRelativeWithFamily(s.data, joyId, 'mother', { calledName: 'Mary' }, { name: 'chempakamattom', answer: 'different' });
    expect(two.kind === 'saved' && two.data.houses.length).toBe(3);
    const fresh3 = addRelativeWithFamily(s.data, joyId, 'mother', { calledName: 'Mary' }, { name: 'Puthussery' });
    expect(fresh3.kind === 'saved' && fresh3.houseName).toBe('Puthussery');
  });

  it('T13: "Not for me" removes a prompt for good, keyed by viewer', async () => {
    const s = tonyRun();
    const me = s.settings.viewerId;
    const settings = withDismissedPrompt(s.settings, me, 'household.siblings');
    expect(settings.dismissedPrompts).toEqual([`${me}:household.siblings`]);
    const { graph } = view(s);
    const next = buildHomePrompts(graph, me, dismissedFor(settings, me));
    expect(next.find((p) => p.place === 'household')?.text).toBe('Are you married?');
    // After a restart.
    const store = new MemoryKeyValueStore();
    const a = new PhoneSettingsStore(store);
    await a.update(() => settings);
    const b = new PhoneSettingsStore(store);
    await b.load();
    expect(dismissedFor(b.get(), me).has('household.siblings')).toBe(true);
    expect(dismissedFor(b.get(), 'someone-else').size).toBe(0);
  });

  it('T18: both parents skipped: Home is not blank; it shows "Add your father"', () => {
    let s = saved(saveMe(fresh(), { calledName: 'Tony', gender: 'male' }));
    s = saved(finish(saved(skipWords(saved(skipParent(saved(skipParent(s, 'father')), 'mother'))))));
    const { graph, relations } = view(s);
    const home = buildHome(graph, relations, { prompts: { dismissed: new Set() } });
    expect(home.sections.map((x) => x.title)).toEqual(['My household']);
    expect(home.prompts.map((p) => p.action)).toEqual(['Add your father']);
  });
});

// ---------- The store: writes in order, closing mid-way, never again ----------

describe('saving through the stores', () => {
  it('writes in order: each Next saves the family once, then the settings once; Skip saves only the settings', async () => {
    const store = new RecordingStore();
    const { c, repo } = await controllerOn(store);
    store.writes = [];
    await c.saveMe({ calledName: 'Tony', gender: 'male' });
    expect(store.writes).toEqual([FAMILY_STORAGE_KEY, SETTINGS_STORAGE_KEY]);
    store.writes = [];
    await c.saveParent('father', joy);
    expect(store.writes).toEqual([FAMILY_STORAGE_KEY, SETTINGS_STORAGE_KEY]);
    store.writes = [];
    const dataBefore = repo.getData();
    await c.skipParent('mother');
    expect(store.writes).toEqual([SETTINGS_STORAGE_KEY]);
    expect(repo.getData()).toBe(dataBefore);
    store.writes = [];
    await c.saveWords({ kind: 'pack', packId: 'ml-christian' });
    expect(store.writes).toEqual([SETTINGS_STORAGE_KEY]);
    store.writes = [];
    await c.finish();
    expect(store.writes).toEqual([SETTINGS_STORAGE_KEY]);
  });

  it('an invalid step or an unanswered question writes nothing', async () => {
    const store = new RecordingStore();
    const { c } = await controllerOn(store);
    await c.saveMe({ calledName: 'Tony', gender: 'male' });
    await c.saveParent('father', joy);
    store.writes = [];
    expect((await c.saveMe({ calledName: '', gender: null })).kind).toBe('invalid');
    expect((await c.saveParent('mother', { ...mini, familyName: 'KOKKAD' })).kind).toBe('ask');
    expect(store.writes).toEqual([]);
  });

  it('T14: closed on O4, opened again: O4, with Tony and Joy still saved', async () => {
    const store = new MemoryKeyValueStore();
    const first = await controllerOn(store);
    await first.c.saveMe({ calledName: 'Tony', gender: 'male' });
    await first.c.saveParent('father', joy);
    const again = await controllerOn(store);
    const state = again.c.state();
    expect(currentStep(state)).toBe('mother');
    expect(routeForStep(currentStep(state))).toBe('/onboarding/mother');
    expect(state.data.people.map((p) => p.calledName)).toEqual(['Tony', 'Joy']);
  });

  it('closed between the family save and the settings save: the step is repaired, no second person', () => {
    // Tony and Joy are saved, but the settings still say Step 1 with no viewer.
    const s = tonyRun();
    const data = { ...s.data, people: s.data.people.filter((p) => p.calledName !== 'Mini') };
    const broken: PhoneSettings = { viewerId: '', recentViewerIds: [], onboarding: { step: 'me' } };
    const fixed = reconcile({ data: { ...data, parentOf: data.parentOf.filter((e) => data.people.some((p) => p.id === e.parentId)) }, settings: broken });
    expect(fixed.settings.viewerId).toBe(byName(s.data, 'Tony').id);
    expect(currentStep(fixed)).toBe('mother');
  });

  it('T15: once done, the app opens Home and the first run never shows again', async () => {
    const store = new MemoryKeyValueStore();
    const first = await controllerOn(store);
    await first.c.saveMe({ calledName: 'Tony', gender: 'male' });
    await first.c.skipParent('father');
    await first.c.skipParent('mother');
    await first.c.skipWords();
    await first.c.finish();
    const again = await controllerOn(store);
    expect(currentStep(again.c.state())).toBe('done');
    expect(routeForStep('done')).toBe('/');
  });
});
