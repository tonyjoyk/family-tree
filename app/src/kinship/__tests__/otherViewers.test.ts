import { describe, expect, it } from 'vitest';
import { callText, relationsFor, seedGraph } from './helpers';

const graph = seedGraph();

describe('Bibin, a married-in viewer (A10, A11, N1 rule)', () => {
  const rel = relationsFor('bibin', graph);
  const row = (id: string) => rel.require(id);
  const call = (id: string) => callText(graph, rel, id);

  it.each([
    // A10 My household: spouse and children keep "You call"
    ['annu', 'You call her Annu', 'Your wife'],
    ['kunjoottan', 'You call him Kunjoottan', 'Your elder son'],
    ['chikku', 'You call him Chikku', 'Your younger son'],
    // A10 Annu's family, A11 Josekutty's family: "Annu calls him X"
    ['josekutty', 'Annu calls him Appa', "Annu's father"],
    ['lissy', 'Annu calls her Amma', "Annu's mother"],
    ['appu', 'Annu calls him Appu', "Annu's brother"],
    ['ittoop', 'Annu calls him Appachan', "Annu's father's father"],
    ['ammachi', 'Annu calls her Ammachi', "Annu's father's mother"],
    ['joymon', 'Annu calls him Kochachan', "Annu's father's younger brother"],
    ['kunjumol', 'Annu calls her Ammayi', "Annu's father's younger sister"],
    ['kunjumon', 'Annu calls him Kochachan', "Annu's father's youngest brother"],
  ])('%s', (id, expectedCall, expectedLine) => {
    expect(call(id)).toBe(expectedCall);
    expect(row(id).relationshipLine).toBe(expectedLine);
  });

  it('a cousin of the spouse reads as "Annu\'s cousin"', () => {
    expect(row('tony').relationshipLine).toBe("Annu's cousin");
    expect(call('tony')).toBe('Annu calls him Tony');
  });

  it('the spouse\'s family is on the spouse side and is not "married in"', () => {
    expect(row('josekutty').side).toBe('spouse');
    expect(row('josekutty').category).toBe('spouseFamily');
    expect(row('josekutty').marriedIn).toBe(false);
    expect(row('annu').category).toBe('spouse');
    expect(row('kunjoottan').category).toBe('blood');
  });

  it('someone who married into the spouse\'s family is married in for Bibin too', () => {
    expect(row('thomachan').marriedIn).toBe(true);
  });

  it('the N1 lead names the spouse and the term comes from the spouse\'s own table', () => {
    expect(row('joymon').term).toEqual({ kind: 'spouseCalls', spouseId: 'annu', spouseName: 'Annu', word: 'Kochachan' });
  });

  it('a spouse relative with no word for the spouse falls back to the called name', () => {
    // Annu has no word for her father's younger brother's wife either.
    expect(row('sheeba').term).toEqual({ kind: 'fallback', word: 'Sheeba' });
  });
});

describe('Mariakutty, an elder (A9)', () => {
  const rel = relationsFor('mariakutty', graph);
  const row = (id: string) => rel.require(id);
  it.each([
    ['varkeychan', 'You call him Varkeychan', 'Your husband'],
    ['mini', 'You call her Mini', 'Your daughter'],
    ['joymon', 'You call him Joymon', 'Your son-in-law'],
    ['sunny', 'You call him Sunny', 'Your son'],
    ['tony', 'You call him Tony', 'Your grandson'],
    ['tinu', 'You call her Tinu', 'Your granddaughter'],
  ])('%s', (id, expectedCall, expectedLine) => {
    expect(callText(graph, rel, id)).toBe(expectedCall);
    expect(row(id).relationshipLine).toBe(expectedLine);
  });
  it('her son-in-law married in; her grandchildren are blood', () => {
    expect(row('joymon').marriedIn).toBe(true);
    expect(row('tony').category).toBe('blood');
  });
});

describe('Lissy: Winston\'s D10 clause', () => {
  const rel = relationsFor('lissy', graph);
  const row = (id: string) => rel.require(id);
  it('her own husband is never "married in, from the Kokkad family"', () => {
    expect(row('josekutty').category).toBe('spouse');
    expect(row('josekutty').marriedIn).toBe(false);
  });
  it('her husband\'s family is her spouse\'s family, with the N1 line', () => {
    expect(row('ittoop').category).toBe('spouseFamily');
    expect(callText(graph, rel, 'ittoop')).toBe('Josekutty calls him Appa');
  });
  it('her own father and brother are blood', () => {
    expect(row('ouseph').category).toBe('blood');
    expect(callText(graph, rel, 'ouseph')).toBe('You call him Appa');
    expect(row('shaju').relationshipLine).toBe('Your younger brother');
    expect(callText(graph, rel, 'shaju')).toBe('You call him Shaju');
  });
  it('her daughter\'s husband married in', () => {
    expect(row('bibin').marriedIn).toBe(true);
    expect(row('bibin').relationshipLine).toBe('Your son-in-law');
  });
});

describe('Annu as viewer', () => {
  const rel = relationsFor('annu', graph);
  const row = (id: string) => rel.require(id);
  it.each([
    ['josekutty', 'You call him Appa', 'Your father'],
    ['joymon', 'You call him Kochachan', "Dad's younger brother"],
    ['kunjumon', 'You call him Kochachan', "Dad's youngest brother"],
    ['kunjumol', 'You call her Ammayi', "Dad's younger sister"],
    ['ouseph', 'You call him Valiyappachan', "Mom's father"],
    ['shaju', 'You call him Ammachan', "Mom's brother"],
    ['tony', 'You call him Tony', 'Your cousin'],
    ['appu', 'You call him Appu', 'Your younger brother'],
    ['bibin', 'You call him Bibin', 'Your husband'],
  ])('%s', (id, expectedCall, expectedLine) => {
    expect(callText(graph, rel, id)).toBe(expectedCall);
    expect(row(id).relationshipLine).toBe(expectedLine);
  });
  it('her mother is "From the Chiramel family", never married in', () => {
    expect(row('lissy').marriedIn).toBe(false);
    expect(row('lissy').houseTag).toEqual({ kind: 'from', houseName: 'Chiramel' });
  });
});

describe('Tinu as viewer', () => {
  const rel = relationsFor('tinu', graph);
  it('her elder brother is Tony Chettan', () => {
    expect(callText(graph, rel, 'tony')).toBe('You call him Tony Chettan');
    expect(rel.require('tony').relationshipLine).toBe('Your elder brother');
  });
});
