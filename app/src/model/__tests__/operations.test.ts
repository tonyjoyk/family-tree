import { describe, expect, it } from 'vitest';
import { buildFamilyView } from '../../kinship/familyView';
import { mlChristianPack } from '../../kinship/packs';
import { buildRelations } from '../../kinship/relations';
import { callLine } from '../../kinship/labels';
import { TODAY } from '../../kinship/__tests__/helpers';
import { ageOn, formatDaysAway, formatLongDate, nextOccurrence } from '../dates';
import { FamilyGraph } from '../graph';
import { addRelative, allowedSlots, findPossibleDuplicates, removePerson, updatePerson, validateNewPerson } from '../operations';
import { createSeedData } from '../seed';

const seed = () => createSeedData();

describe('seed data', () => {
  it('has 35 people across 4 generations, with the wireframe states', () => {
    const g = new FamilyGraph(seed());
    expect(g.allPeople().length).toBe(35);
    expect(g.get('ammachi')).toMatchObject({ calledName: null, isPlaceholder: true, lifeStatus: 'inMemory' });
    expect(g.get('joymon')).toMatchObject({ lifeStatus: 'inMemory', death: { date: '2019-01-12' } });
    // Generations: Ittoop > Josekutty > Annu > Kunjoottan
    expect(g.ancestorsOf('kunjoottan').has('ittoop')).toBe(true);
  });
  it('ages match the wireframes on 6 Dec 2026', () => {
    const g = new FamilyGraph(seed());
    expect(ageOn(g.require('kunjoottan'), TODAY)).toBe(8);
    expect(ageOn(g.require('chikku'), TODAY)).toBe(5);
    expect(ageOn(g.require('mariakutty'), TODAY)).toBe(82);
  });
});

describe('dates', () => {
  it('formats and counts down (E3: "12 January, in 5 weeks")', () => {
    expect(formatLongDate('2021-08-14')).toBe('14 August 2021');
    const next = nextOccurrence('2019-01-12', TODAY)!;
    expect(next.date).toEqual({ year: 2027, month: 1, day: 12 });
    expect(formatDaysAway(next.daysAway)).toBe('in 5 weeks');
  });
});

describe('allowedSlots (D1 sheet)', () => {
  it('Annu already has a husband, father and mother', () => {
    expect(allowedSlots(new FamilyGraph(seed()), 'annu')).toEqual(['son', 'daughter', 'brother', 'sister']);
  });
  it('Tony can add a wife but not a husband; his parents are recorded', () => {
    expect(allowedSlots(new FamilyGraph(seed()), 'tony')).toEqual(['son', 'daughter', 'wife', 'brother', 'sister']);
  });
  it('Bibin\'s parents are not recorded', () => {
    expect(allowedSlots(new FamilyGraph(seed()), 'bibin')).toEqual(['son', 'daughter', 'father', 'mother', 'brother', 'sister']);
  });
});

describe('addRelative (D12)', () => {
  it('adds a son to Annu Chechi: both parents linked, father\'s house, correct labels (D5)', () => {
    const { data, personId } = addRelative(seed(), 'annu', 'son', { calledName: 'Baby', birth: { ageRecorded: 0, ageRecordedOn: '2026-12-06' } }, { id: 'baby' });
    const g = new FamilyGraph(data);
    expect(personId).toBe('baby');
    expect(g.parentsOf('baby').map((p) => p.id)).toEqual(['bibin', 'annu']);
    expect(g.require('baby')).toMatchObject({ gender: 'male', houseId: 'puthenpurakkal' });
    const r = buildRelations(g, 'tony', { today: TODAY, pack: mlChristianPack });
    expect(r.require('baby').relationshipLine).toBe("Annu Chechi's youngest son");
    expect(callLine(g.require('baby'), r.require('baby').term)?.text).toBe('You call him Baby');
    expect(buildFamilyView(g, r, 'annu').sections.find((s) => s.key === 'children')!.cards.map((c) => c.personId)).toEqual([
      'kunjoottan',
      'chikku',
      'baby',
    ]);
  });

  it('a brother for someone with no recorded parents gets a placeholder parent', () => {
    const { data } = addRelative(seed(), 'bibin', 'brother', { calledName: 'Biju', birth: { year: 1984 } }, { id: 'biju' });
    const g = new FamilyGraph(data);
    const parents = g.parentsOf('bibin');
    expect(parents).toHaveLength(1);
    expect(parents[0]).toMatchObject({ isPlaceholder: true, calledName: null });
    expect(g.siblingsOf('bibin').map((p) => p.id)).toEqual(['biju']);
    const r = buildRelations(g, 'bibin', { today: TODAY, pack: mlChristianPack });
    expect(r.require('biju').relationshipLine).toBe('Your elder brother');
    expect(callLine(g.require('biju'), r.require('biju').term)?.text).toBe('You call him Biju Chettan');
  });

  it('adding a mother to someone with a father joins them in a marriage', () => {
    const one = addRelative(seed(), 'bibin', 'father', { calledName: 'George' }, { id: 'george' });
    const two = addRelative(one.data, 'bibin', 'mother', { calledName: 'Mary' }, { id: 'mary' });
    const g = new FamilyGraph(two.data);
    expect(g.spousesOf('george').map((p) => p.id)).toEqual(['mary']);
    expect(g.require('george').houseId).toBe('puthenpurakkal');
  });

  it('refuses a slot that is not offered, and a missing name', () => {
    expect(() => addRelative(seed(), 'annu', 'husband', { calledName: 'X' })).toThrow();
    expect(() => addRelative(seed(), 'annu', 'son', { calledName: '  ' })).toThrow('Please enter the name the family uses.');
    expect(validateNewPerson({ calledName: '' })).toBe('Please enter the name the family uses.');
  });

  it('does not change the input data', () => {
    const data = seed();
    const before = JSON.stringify(data);
    addRelative(data, 'annu', 'daughter', { calledName: 'Mol' });
    expect(JSON.stringify(data)).toBe(before);
  });
});

describe('updatePerson and removePerson (D13)', () => {
  it('"Add her name" turns the placeholder into Rosamma (E4); the term stays Ammachi', () => {
    const data = updatePerson(seed(), 'ammachi', { calledName: 'Rosamma' });
    const g = new FamilyGraph(data);
    expect(g.require('ammachi')).toMatchObject({ calledName: 'Rosamma', isPlaceholder: false });
    const r = buildRelations(g, 'tony', { today: TODAY, pack: mlChristianPack });
    expect(callLine(g.require('ammachi'), r.require('ammachi').term)?.text).toBe('You call her Ammachi');
  });

  it('remove is a soft delete and the person disappears from views (D9)', () => {
    const data = removePerson(seed(), 'chikku');
    expect(data.people.find((p) => p.id === 'chikku')?.deletedAt).toBeTruthy();
    const g = new FamilyGraph(data);
    expect(g.get('chikku')).toBeUndefined();
    expect(g.childrenOf('annu').map((p) => p.id)).toEqual(['kunjoottan']);
    const r = buildRelations(g, 'tony', { today: TODAY, pack: mlChristianPack });
    // With one son left, no rank word.
    expect(r.require('kunjoottan').relationshipLine).toBe("Annu Chechi's son");
  });
});

describe('findPossibleDuplicates (D3)', () => {
  it('finds both Chikkus', () => {
    const found = findPossibleDuplicates(new FamilyGraph(seed()), ' chikku ').map((p) => p.id);
    expect(found.sort()).toEqual(['chikku', 'chikku-k']);
  });
});
