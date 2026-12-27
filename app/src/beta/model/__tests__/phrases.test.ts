import { describe, expect, it } from 'vitest';

import { keepPhrases, lineBreaks, lineWords, phraseRuns, plainText, softHyphens } from '../labels';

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

/**
 * QA of batch 1: where the web breaks a row's second line (lineBreaks). Widths here are 8 a
 * character and 4 a space, so "Thomas's daughter ·" is 148 wide.
 */
describe('lineBreaks (the web Phrases layout)', () => {
  const NB = '\u00A0';
  const lay = (line: string, room: number) => {
    const words = lineWords(line);
    const starts = lineBreaks(words, words.map((w) => w.text.length * 8), 4, room);
    const lines: string[][] = [[]];
    words.forEach((w, i) => {
      if (starts.includes(i)) lines.push([]);
      lines[lines.length - 1].push(w.text);
    });
    return lines.map((l) => l.join(' ').replace(/\u00A0/g, ' '));
  };

  it('lineWords: the dot ends its phrase; a break after it is free, inside a short phrase dear, inside a long one cheap', () => {
    expect(lineWords("Thomas's daughter · age 31")).toEqual([
      { text: "Thomas's", before: null },
      { text: `daughter${NB}·`, before: 'keep' },
      { text: 'age', before: 'dot' },
      { text: '31', before: 'keep' },
    ]);
    expect(lineWords('Father of Appu and Ammu').map((w) => w.before)).toEqual([null, 'keep', 'flow', 'join', 'keep']);
    expect(lineWords('Wife · from the Chempakamattom family').map((w) => w.before)).toEqual([null, 'dot', 'keep', 'flow', 'keep']);
    expect(lineWords('')).toEqual([]);
  });

  it('"Thomas\'s daughter · age 31": one line if it fits, else after the dot; only when the phrase is wider than the line does it break inside it, and then the next phrase joins its last line', () => {
    expect(lay("Thomas's daughter · age 31", 200)).toEqual(["Thomas's daughter · age 31"]);
    expect(lay("Thomas's daughter · age 31", 160)).toEqual(["Thomas's daughter ·", 'age 31']);
    // Was "Thomas's / daughter · / age 31" (QA, 320 wide, two steps in).
    expect(lay("Thomas's daughter · age 31", 140)).toEqual(["Thomas's", 'daughter · age 31']);
    expect(lay("Thomas's daughter · age 31", 100)).toEqual(["Thomas's", 'daughter ·', 'age 31']);
  });

  it('no lone word when a better break exists: "Ouseph\'s / son · age 61", not "Ouseph\'s / son · / age 61"', () => {
    expect(lay("Ouseph's son · age 61", 100)).toEqual(["Ouseph's", 'son · age 61']);
    // An age is one word to the layout ("age 61" alone is a phrase, not a stranded word).
    expect(lay(`Kokkad family · age${NB}88`, 125)).toEqual(['Kokkad family ·', 'age 88']);
  });

  it('a long phrase: "Father of / Appu and Ammu", never "Appu" alone when the names fit together', () => {
    expect(lay('Father of Appu and Ammu', 200)).toEqual(['Father of Appu and Ammu']);
    expect(lay('Father of Appu and Ammu', 110)).toEqual(['Father of', 'Appu and Ammu']);
    // Narrower than "Appu and Ammu": three lines are the fewest.
    expect(lay('Father of Appu and Ammu', 90)).toEqual(['Father of', 'Appu', 'and Ammu']);
  });

  it('M1 still holds: "Wife · from the" / "Chempakamattom family", not "Wife ·" alone', () => {
    expect(lay('Wife · from the Chempakamattom family', 230)).toEqual(['Wife · from the', 'Chempakamattom family']);
  });

  it('a line is not saved by breaking inside a short phrase: "Birthday ·" / "2 March ·" / "turns 89"', () => {
    expect(lay('Birthday · 2 March · turns 89', 125)).toEqual(['Birthday ·', '2 March ·', 'turns 89']);
    expect(lay('Birthday · 2 March · turns 89', 200)).toEqual(['Birthday · 2 March ·', 'turns 89']);
  });

  it('ties go to a full first line, as the browser would', () => {
    expect(lay("Ouseph's son · age 59 · Kokkad family", 175)).toEqual(["Ouseph's son · age 59 ·", 'Kokkad family']);
  });

  it('a word wider than the line takes a line of its own', () => {
    expect(lay('Chempakamattom family', 80)).toEqual(['Chempakamattom', 'family']);
    expect(lay('Kokkad', 10)).toEqual(['Kokkad']);
    expect(lineBreaks([], [], 4, 100)).toEqual([]);
  });
});

describe('softHyphens for names of 8 letters and more (QA of batch 1: "Pappacha / n")', () => {
  const show = (x: string) => softHyphens(x).replace(/\u00AD/g, '-');
  it('breaks between syllables, never inside "ch", "th" and the like', () => {
    expect(show('Pappachan')).toBe('Pap-pa-chan');
    expect(show('Chackochan')).toBe('Chac-ko-chan');
    expect(show('Sebastian')).toBe('Sebas-tian');
    expect(show('Puthenpurackal')).toBe('Puthen-pu-rackal');
    expect(show('Chempakamattom')).toBe('Chem-pa-ka-mattom');
  });
  it('leaves short words and the words of a row\'s line alone', () => {
    for (const w of ['Sosamma', 'daughter', 'December', 'Birthday', 'husband', 'Kokkad']) expect(show(w)).toBe(w);
  });
});
