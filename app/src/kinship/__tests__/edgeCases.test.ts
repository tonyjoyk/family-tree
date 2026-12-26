import { describe, expect, it } from 'vitest';
import { FamilyGraph } from '../../model/graph';
import type { Person } from '../../model/types';
import { buildFamilyView } from '../familyView';
import { mlChristianPack } from '../packs';
import { buildRelations } from '../relations';
import type { TermOverrides } from '../terms';
import { callText, TODAY, tinyFamily } from './helpers';

const rel = (g: FamilyGraph, viewer = 'me', overrides?: TermOverrides) =>
  buildRelations(g, viewer, { today: TODAY, pack: mlChristianPack, overrides });

/** Dad with two brothers; `order` controls what is known about their ages. */
function dadAndBrother(brother: Partial<Person> = {}, dad: Partial<Person> = {}) {
  return tinyFamily((b) =>
    b
      .person('grandpa', 'male')
      .person('dad', 'male', dad)
      .person('uncle', 'male', brother)
      .person('me', 'male', { birth: { year: 1999 } })
      .kids('grandpa', null, ['dad', 'uncle'])
      .child('dad', 'me'),
  );
}

describe('D15: elder or younger unknown, never guess', () => {
  it('Dad\'s brother with no ages: "Achachan or Kochachan? Add birth order"', () => {
    const g = dadAndBrother({});
    const r = rel(g);
    expect(r.require('uncle').term).toEqual({ kind: 'unsure', candidates: ['Achachan', 'Kochachan'] });
    expect(callText(g, r, 'uncle')).toBe('Achachan or Kochachan? Add birth order');
    // The relationship line drops the rank word.
    expect(r.require('uncle').relationshipLine).toBe("Dad's brother");
    expect(r.require('uncle').kinCode).toBe('FB');
  });

  it('birth rank settles it when dates are missing', () => {
    const g = tinyFamily((b) =>
      b
        .person('grandpa', 'male')
        .person('dad', 'male')
        .person('uncle', 'male')
        .person('me', 'male')
        .child('grandpa', 'uncle', 10)
        .child('grandpa', 'dad', 20)
        .child('dad', 'me'),
    );
    const r = rel(g);
    expect(callText(g, r, 'uncle')).toBe('You call him Achachan');
    expect(r.require('uncle').relationshipLine).toBe("Dad's elder brother");
  });

  it('a recorded age that overlaps a birth year is not enough', () => {
    // Age 30 recorded on 1 Dec 2026 means born Dec 1995 to Dec 1996. Dad born 1996: overlap.
    const g = dadAndBrother({ birth: { ageRecorded: 30, ageRecordedOn: '2026-12-01' } }, { birth: { year: 1996 } });
    expect(rel(g).require('uncle').term.kind).toBe('unsure');
  });

  it('dates settle it', () => {
    const g = dadAndBrother({ birth: { date: '1960-02-01' } }, { birth: { date: '1960-01-01' } });
    expect(callText(g, rel(g), 'uncle')).toBe('You call him Kochachan');
  });

  it('Mom\'s brother is Ammachan either way, so no doubt is shown', () => {
    const g = tinyFamily((b) =>
      b.person('grandpa', 'male').person('mom', 'female').person('uncle', 'male').person('me', 'male')
        .kids('grandpa', null, ['mom', 'uncle']).child('mom', 'me'),
    );
    const r = rel(g);
    expect(callText(g, r, 'uncle')).toBe('You call him Ammachan');
    expect(r.require('uncle').relationshipLine).toBe("Mom's brother");
  });

  it('Dad\'s sister with no ages: Ammayi or her name (no word is known for an elder sister of Dad)', () => {
    const g = tinyFamily((b) =>
      b.person('grandpa', 'male').person('dad', 'male').person('aunt', 'female').person('me', 'male')
        .kids('grandpa', null, ['dad', 'aunt']).child('dad', 'me'),
    );
    expect(callText(g, rel(g), 'aunt')).toBe('Ammayi or Aunt? Add birth order');
  });

  it('a cousin of unknown age: "Riya Chechi or Riya?"', () => {
    const g = tinyFamily((b) =>
      b.person('grandpa', 'male').person('dad', 'male', { birth: { year: 1960 } }).person('uncle', 'male', { birth: { year: 1955 } })
        .person('me', 'male', { birth: { year: 1999 } }).person('riya', 'female')
        .kids('grandpa', null, ['dad', 'uncle']).child('dad', 'me').child('uncle', 'riya'),
    );
    const r = rel(g);
    expect(r.require('riya').term).toEqual({ kind: 'unsure', candidates: ['Riya Chechi', 'Riya'] });
    expect(r.require('riya').relationshipLine).toBe('Your cousin');
  });

  it('a family page shows the unsure line on the card', () => {
    const g = dadAndBrother({});
    const v = buildFamilyView(g, rel(g), 'grandpa');
    const uncle = v.sections.flatMap((s) => s.cards).find((c) => c.personId === 'uncle')!;
    expect(uncle.call).toMatchObject({ unsure: true, word: 'Achachan or Kochachan?', action: 'Add birth order' });
    // Titles never use an unsure word: they use the called name.
    expect(buildFamilyView(g, rel(g), 'uncle').title).toBe("Uncle's family");
  });
});

describe('Mother\'s sisters (terms from the build brief)', () => {
  const g = tinyFamily((b) =>
    b.person('grandpa', 'male')
      .person('big', 'female', { birth: { year: 1960 } })
      .person('mom', 'female', { birth: { year: 1965 } })
      .person('small', 'female', { birth: { year: 1970 } })
      .person('smallhusband', 'male')
      .person('bighusband', 'male')
      .person('me', 'male', { birth: { year: 1995 } })
      .kids('grandpa', null, ['big', 'mom', 'small']).child('mom', 'me')
      .marry('small', 'smallhusband').marry('big', 'bighusband'),
  );
  const r = rel(g);
  it('elder sister Valiyamma, younger sister Kunjamma, her husband Kunjappan', () => {
    expect(callText(g, r, 'big')).toBe('You call her Valiyamma');
    expect(callText(g, r, 'small')).toBe('You call her Kunjamma');
    expect(callText(g, r, 'smallhusband')).toBe('You call him Kunjappan');
    expect(r.require('big').relationshipLine).toBe("Mom's eldest sister");
    expect(r.require('small').relationshipLine).toBe("Mom's youngest sister");
    expect(r.require('smallhusband').relationshipLine).toBe("Kunjamma's husband");
  });
  it('no word is known for the elder sister\'s husband: called name', () => {
    expect(r.require('bighusband').term).toEqual({ kind: 'fallback', word: 'Bighusband' });
  });
});

describe('Siblings, their spouses and children', () => {
  const g = tinyFamily((b) =>
    b.person('dad', 'male').person('mom', 'female')
      .person('bro', 'male', { birth: { year: 1990 } })
      .person('me', 'female', { birth: { year: 1995 } })
      .person('sis', 'female', { birth: { year: 2000 } })
      .person('browife', 'female').person('sishusband', 'male').person('nephew', 'male')
      .kids('dad', 'mom', ['bro', 'me', 'sis'])
      .marry('bro', 'browife').marry('sis', 'sishusband').kids('sis', 'sishusband', ['nephew']),
  );
  const r = rel(g);
  it('elder brother: name plus Chettan; younger sister: by name (three siblings: eldest, youngest)', () => {
    expect(callText(g, r, 'bro')).toBe('You call him Bro Chettan');
    expect(callText(g, r, 'sis')).toBe('You call her Sis');
    expect(r.require('bro').relationshipLine).toBe('Your eldest brother');
    expect(r.require('sis').relationshipLine).toBe('Your youngest sister');
  });
  it('elder brother\'s wife: name plus Chechi; younger sister\'s husband: by name', () => {
    expect(callText(g, r, 'browife')).toBe('You call her Browife Chechi');
    expect(callText(g, r, 'sishusband')).toBe('You call him Sishusband');
    expect(r.require('browife').relationshipLine).toBe('Bro Chettan\'s wife');
  });
  it('a nephew: by name, anchored on his mother', () => {
    expect(callText(g, r, 'nephew')).toBe('You call him Nephew');
    expect(r.require('nephew').relationshipLine).toBe("Sis's son");
  });
  it('kin codes use e and y relative to the person before', () => {
    expect(r.require('bro').kinCode).toBe('eB');
    expect(r.require('nephew').kinCode).toBe('yZS');
  });
});

describe('Three brothers: eldest, second, youngest son', () => {
  const g = tinyFamily((b) =>
    b.person('me', 'male').person('a', 'male', { birth: { year: 2000 } }).person('b2', 'male', { birth: { year: 2002 } })
      .person('c', 'male', { birth: { year: 2004 } }).kids('me', null, ['a', 'b2', 'c']),
  );
  const r = rel(g);
  it('ranks among sons', () => {
    expect(r.require('a').relationshipLine).toBe('Your eldest son');
    expect(r.require('b2').relationshipLine).toBe('Your second son');
    expect(r.require('c').relationshipLine).toBe('Your youngest son');
  });
});

describe('Overrides (Winston: per person, then family-wide, then the table)', () => {
  const g = dadAndBrother({ birth: { year: 1950 } }, { birth: { year: 1955 } });
  it('family-wide: "in our family F is Achan"', () => {
    const r = rel(g, 'me', { byCode: { F: 'Achan' } });
    expect(callText(g, r, 'dad')).toBe('You call him Achan');
    expect(callText(g, r, 'uncle')).toBe('You call him Achachan');
  });
  it('per person wins', () => {
    const r = rel(g, 'me', { byPerson: { uncle: 'Valiyappachan' }, byCode: { FeB: 'Valiyachan' } });
    expect(callText(g, r, 'uncle')).toBe('You call him Valiyappachan');
  });
});

describe('Paths and categories', () => {
  it('half siblings are flagged on the step', () => {
    const g = tinyFamily((b) =>
      b.person('dad', 'male').person('mom', 'female').person('mom2', 'female')
        .person('me', 'male', { birth: { year: 2000 } }).person('half', 'male', { birth: { year: 2005 } })
        .kids('dad', 'mom', ['me']).kids('dad', 'mom2', ['half']),
    );
    const r = rel(g);
    expect(r.require('half').steps).toMatchObject([{ kind: 'sibling', half: true }]);
    expect(r.require('half').relationshipLine).toBe('Your younger brother');
  });

  it('a divorced spouse is "former"', () => {
    const g = tinyFamily((b) => b.person('me', 'female').person('ex', 'male').marry('me', 'ex', { end: 'divorce' }));
    expect(rel(g).require('ex').relationshipLine).toBe('Your former husband');
  });

  it('someone not linked at all is unrelated, with no guessed word', () => {
    const g = tinyFamily((b) => b.person('me', 'male').person('stranger', 'female'));
    const r = rel(g).require('stranger');
    expect(r.category).toBe('unrelated');
    expect(r.term).toEqual({ kind: 'fallback', word: 'Stranger' });
  });

  it('three links beyond the nearest word become "From X\'s family (House)"', () => {
    const g = tinyFamily((b) =>
      b.person('dad', 'male').person('me', 'male').person('aunt', 'female', { birth: { year: 1950 } })
        .person('grandpa', 'male').person('auntsHusband', 'male').person('hisSister', 'female')
        .person('herHusband', 'male').person('theirSon', 'male', { houseId: 'other' })
        .kids('grandpa', null, ['dad', 'aunt']).child('dad', 'me')
        .marry('aunt', 'auntsHusband').person('hp', 'male').kids('hp', null, ['auntsHusband', 'hisSister'])
        .marry('hisSister', 'herHusband').kids('hisSister', 'herHusband', ['theirSon']),
    );
    // Dad and aunt have no birth info, so aunt is "Ammayi or Aunt?" (unsure): she anchors by her called name.
    const r = rel(g);
    expect(r.require('hisSister').relationshipLine).toBe("Aunt's husband's sister");
    expect(r.require('theirSon').relationshipLine).toBe("From Aunt's family (Other)");
  });
});

describe('Performance: a 3,000-person family', () => {
  it('builds the relations table quickly', () => {
    const g = tinyFamily((b) => {
      // A wide tree: 3 children per couple, spouses married in.
      let gen = ['root'];
      b.person('root', 'male', { birth: { year: 1900 } });
      let n = 0;
      while (b.people.length < 3000) {
        const next: string[] = [];
        for (const parent of gen) {
          const spouse = `s${n++}`;
          b.person(spouse, 'female').marry(parent, spouse);
          for (let i = 0; i < 3 && b.people.length < 3000; i++) {
            const kid = `k${n++}`;
            b.person(kid, i % 2 ? 'female' : 'male', { birth: { year: 1900 + next.length } }).kids(parent, spouse, [kid]);
            next.push(kid);
          }
        }
        gen = next.filter((_, i) => i % 2 === 0); // only sons carry on, as a rough shape
      }
    });
    const start = Date.now();
    const r = buildRelations(g, 'root', { today: TODAY, pack: mlChristianPack });
    const ms = Date.now() - start;
    expect(r.all().length).toBeGreaterThanOrEqual(3000);
    expect(ms).toBeLessThan(5000);
  });
});
