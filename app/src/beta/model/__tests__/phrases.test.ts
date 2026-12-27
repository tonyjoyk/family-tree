import { describe, expect, it } from 'vitest';

import { keepPhrases, phraseRuns, plainText } from '../labels';

/** Batch 1 audit, B1: a row's second line wraps only between phrases. */
describe('keepPhrases', () => {
  const NB = '\u00A0';
  it('joins the words inside a phrase with a no-break space and keeps a plain space after the dot', () => {
    expect(keepPhrases("Jojy's son · age 34")).toBe(`Jojy's${NB}son${NB}· age${NB}34`);
  });
  it('UX audit M1 / code review M1: a phrase of four words or more flows with the line, its first two and last two words kept together', () => {
    expect(keepPhrases("Tony's mother · from the Chempakamattom family")).toBe(`Tony's${NB}mother${NB}· from${NB}the Chempakamattom${NB}family`);
    expect(keepPhrases('Wife · from the Chempakamattom family')).toBe(`Wife${NB}· from${NB}the Chempakamattom${NB}family`);
    expect(keepPhrases('from the Chempakamattom family')).toBe(`from${NB}the Chempakamattom${NB}family`);
    // Five words: one plain space between the pairs and the middle word.
    expect(keepPhrases('one of the Kokkad family')).toBe(`one${NB}of the Kokkad${NB}family`);
    // Three words or fewer stay whole.
    expect(keepPhrases("Mini's son · Puthenpurakkal family")).toBe(`Mini's${NB}son${NB}· Puthenpurakkal${NB}family`);
  });
  it('the only breakable spaces in short phrases are the ones after a dot', () => {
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

/** What the web Phrases renders (kit.tsx): short phrases as inline blocks, long ones flowing inline. */
describe('phraseRuns (the web Phrases output)', () => {
  const NB = '\u00A0';
  it('a short phrase is one inline block ending with its dot (plain spaces inside, so a block wider than the line still wraps at them); the last has no dot', () => {
    expect(phraseRuns("Jojy's son · age 34")).toEqual([
      { text: `Jojy's son${NB}·`, keep: true, blocks: [`Jojy's son${NB}·`] },
      { text: 'age 34', keep: true, blocks: ['age 34'] },
    ]);
  });
  it('M1: "Wife · from the Chempakamattom family" puts "from the" on the first line, not "Wife ·" alone', () => {
    expect(phraseRuns('Wife · from the Chempakamattom family')).toEqual([
      { text: `Wife${NB}·`, keep: true, blocks: [`Wife${NB}·`] },
      { text: `from${NB}the Chempakamattom${NB}family`, keep: false, blocks: ['from the', 'Chempakamattom family'] },
    ]);
    expect(phraseRuns("Tony's mother · from the Chempakamattom family")).toEqual([
      { text: `Tony's mother${NB}·`, keep: true, blocks: [`Tony's mother${NB}·`] },
      { text: `from${NB}the Chempakamattom${NB}family`, keep: false, blocks: ['from the', 'Chempakamattom family'] },
    ]);
    // A long phrase that is not last: the dot ends its last block; middle words are blocks of their own.
    expect(phraseRuns('one of the Kokkad family · age 40')[0].blocks).toEqual(['one of', 'the', `Kokkad family${NB}·`]);
  });
  it('web and native follow one rule: a kept block on the web is a no-break run on native; long phrases are the same text', () => {
    for (const line of ["Jojy's son · age 34", 'Wife · from the Chempakamattom family', "Ouseph's son · age 59 · Kokkad family", 'from the Chempakamattom family · about 84', '']) {
      expect(phraseRuns(line).map((r) => (r.keep ? r.text.replace(/ /g, NB) : r.text)).join(' ')).toBe(keepPhrases(line));
      // The web blocks hold the same words in the same order, and break only where native may.
      const runs = phraseRuns(line);
      expect(runs.map((r) => r.blocks.map((b) => b.replace(/ /g, NB)).join(' ')).join(' ')).toBe(keepPhrases(line));
      expect(runs.flatMap((r) => r.blocks).join(' ').replace(/\u00A0/g, ' ')).toBe(line.replace(/ · /g, ' · '));
    }
    expect(phraseRuns('')).toEqual([]);
  });
});
