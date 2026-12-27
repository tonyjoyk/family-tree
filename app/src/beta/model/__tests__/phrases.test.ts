import { describe, expect, it } from 'vitest';

import { keepPhrases, plainText } from '../labels';

/** Batch 1 audit, B1: a row's second line wraps only between phrases. */
describe('keepPhrases', () => {
  const NB = '\u00A0';
  it('joins the words inside a phrase with a no-break space and keeps a plain space after the dot', () => {
    expect(keepPhrases("Jojy's son · age 34")).toBe(`Jojy's${NB}son${NB}· age${NB}34`);
    expect(keepPhrases("Tony's mother · from the Chempakamattom family")).toBe(`Tony's${NB}mother${NB}· from${NB}the${NB}Chempakamattom${NB}family`);
  });
  it('the only breakable spaces are the ones after a dot', () => {
    const shown = keepPhrases("Ouseph's son · age 59 · Kokkad family");
    expect(shown.match(/ /g)).toHaveLength(2);
    expect(shown.split(' ').map((x) => x.endsWith('·'))).toEqual([true, true, false]);
  });
  it('one phrase, an age that already has a no-break space, and an empty line', () => {
    expect(keepPhrases("Thomas's wife")).toBe(`Thomas's${NB}wife`);
    expect(keepPhrases(`Kokkad family · age${NB}90`)).toBe(`Kokkad${NB}family${NB}· age${NB}90`);
    expect(keepPhrases('')).toBe('');
  });
  it('reads back as the plain line (labels and copy keep plain spaces)', () => {
    const line = "Mathew's daughter · age 55";
    expect(keepPhrases(line).replace(/\u00A0/g, ' ')).toBe(line);
    expect(plainText(keepPhrases(line))).not.toContain('\u00AD');
  });
});
