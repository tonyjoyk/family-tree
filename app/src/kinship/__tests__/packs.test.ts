/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildFamilyView } from '../familyView';
import { isMarriedInViewer, sideTitle, viewerFamilies } from '../families';
import { buildHome } from '../home';
import { familyTitle } from '../labels';
import { enPack, getTermPack, lookupCode, mlChristianPack, TERM_PACKS, fillName } from '../packs';
import { buildRelations } from '../relations';
import { rankChangesTerm } from '../terms';
import { callText, relationsFor, seedGraph, TODAY, tinyFamily } from './helpers';

const graph = seedGraph();

describe('term pack registry', () => {
  it('offers English and Malayalam, with unique ids', () => {
    expect(TERM_PACKS.map((p) => p.id)).toEqual(['en', 'ml-christian']);
  });
  it('falls back to English for an unknown or missing id', () => {
    expect(getTermPack('ta').id).toBe('en');
    expect(getTermPack(undefined).id).toBe('en');
    expect(getTermPack('ml-christian')).toBe(mlChristianPack);
  });
  it('every table key is a valid kin code', () => {
    for (const pack of TERM_PACKS) {
      for (const code of Object.keys(pack.table)) expect(code, `${pack.id} ${code}`).toMatch(/^(?:[FMPSDCHWE]|[ey]?[BZG])+$/);
    }
  });
  it('a code without elder/younger covers both', () => {
    expect(lookupCode(mlChristianPack.table, 'MeB')).toBe('Ammachan');
    expect(lookupCode(mlChristianPack.table, 'MyB')).toBe('Ammachan');
    expect(lookupCode(mlChristianPack.table, 'FeB')).toBe('Achachan');
    expect(lookupCode(mlChristianPack.table, 'FB')).toBeUndefined();
  });
  it('fills or drops the name', () => {
    expect(fillName('Uncle {name}', 'Sunny')).toBe('Uncle Sunny');
    expect(fillName('Uncle {name}', null)).toBe('Uncle');
    expect(fillName('Appa', 'Joymon')).toBe('Appa');
  });
  it('elder/younger matters for Dad\'s brothers in Malayalam, not in English', () => {
    expect(rankChangesTerm('FB', mlChristianPack.table)).toBe(true);
    expect(rankChangesTerm('MB', mlChristianPack.table)).toBe(false);
    expect(rankChangesTerm('FB', enPack.table)).toBe(false);
  });
  it('the engine uses English when no pack is given', () => {
    const r = buildRelations(graph, 'tony', { today: TODAY });
    expect(callText(graph, r, 'joymon')).toBe('You call him Dad');
  });
});

describe('Malayalam pack, Tony (the seed default)', () => {
  const r = relationsFor('tony', graph, { pack: mlChristianPack });
  it.each([
    ['joymon', 'You call him Appa'],
    ['ittoop', 'You call him Appachan'],
    ['varkeychan', 'You call him Valiyappachan'],
    ['josekutty', 'You call him Achachan'],
    ['kunjumon', 'You call him Kochachan'],
    ['lissy', 'You call her Valiyamma'],
    ['sunny', 'You call him Ammachan'],
    ['annu', 'You call her Annu Chechi'],
    ['tinu', 'You call her Tinu'],
  ])('%s: %s', (id, text) => {
    expect(callText(graph, r, id)).toBe(text);
  });
});

describe('English pack, Tony', () => {
  const r = relationsFor('tony', graph, { pack: enPack });
  it.each([
    ['joymon', 'You call him Dad'],
    ['mini', 'You call her Mom'],
    ['ittoop', "You call him Grandpa (Dad's side)"],
    ['ammachi', "You call her Grandma (Dad's side)"],
    ['varkeychan', "You call him Grandpa (Mom's side)"],
    ['mariakutty', "You call her Grandma (Mom's side)"],
    ['josekutty', 'You call him Uncle Josekutty'],
    ['kunjumon', 'You call him Uncle Kunjumon'],
    ['kunjumol', 'You call her Aunt Kunjumol'],
    ['lissy', 'You call her Aunt Lissy'],
    ['sheeba', 'You call her Aunt Sheeba'],
    ['thomachan', 'You call him Uncle Thomachan'],
    ['sunny', 'You call him Uncle Sunny'],
    ['annu', 'You call her Annu'],
    ['appu', 'You call him Appu'],
    ['tinu', 'You call her Tinu'],
    ['kunjoottan', 'You call him Kunjoottan'],
    ['bibin', 'You call him Bibin'],
    ['shaju', 'You call him Shaju'],
  ])('%s: %s', (id, text) => {
    expect(callText(graph, r, id)).toBe(text);
  });
  it('titles use the word without the side', () => {
    expect(familyTitle(graph.require('ittoop'), r.require('ittoop').term)).toBe("Grandpa's family");
    expect(familyTitle(graph.require('josekutty'), r.require('josekutty').term)).toBe("Uncle Josekutty's family");
  });
  it('English lines hang off English words', () => {
    expect(r.require('josekutty').relationshipLine).toBe("Dad's eldest brother");
    expect(r.require('lissy').relationshipLine).toBe("Uncle Josekutty's wife");
    expect(r.require('kunjoottan').relationshipLine).toBe("Annu's elder son");
    expect(r.require('annu').anchorLine).toBe("Uncle Josekutty's daughter");
  });
  it('the deep path page works the same way', () => {
    const v = buildFamilyView(graph, r, 'annu');
    expect(v.title).toBe("Annu's family");
  });
  it('the N1 rule works in any pack: Bibin sees "Annu calls him Dad"', () => {
    const b = relationsFor('bibin', graph, { pack: enPack });
    expect(callText(graph, b, 'josekutty')).toBe('Annu calls him Dad');
    expect(callText(graph, b, 'lissy')).toBe('Annu calls her Mom');
    expect(callText(graph, b, 'ittoop')).toBe("Annu calls him Grandpa (Dad's side)");
  });
  it('unknown birth order never makes English unsure: uncles and cousins do not depend on it', () => {
    const g = tinyFamily((b) =>
      b.person('dad', 'male').person('uncle', 'male').person('gp', 'male').person('me', 'male').person('sis', 'female')
        .kids('gp', null, ['dad', 'uncle']).kids('dad', null, ['me', 'sis']),
    );
    const e = buildRelations(g, 'me', { today: TODAY, pack: enPack });
    expect(callText(g, e, 'uncle')).toBe('You call him Uncle Uncle');
    expect(callText(g, e, 'sis')).toBe('You call her Sis');
    const m = buildRelations(g, 'me', { today: TODAY, pack: mlChristianPack });
    expect(callText(g, m, 'uncle')).toBe('Achachan or Kochachan? Add birth order');
    expect(callText(g, m, 'sis')).toBe('Sis Chechi or Sis? Add birth order');
  });
  it('no word in the pack: the called name, never a guess', () => {
    // Dad's father's brother's son: no English word
    const g = tinyFamily((b) =>
      b.person('ggp', 'male').person('gp', 'male').person('gu', 'male').person('dad', 'male').person('me', 'male').person('kin', 'male')
        .kids('ggp', null, ['gp', 'gu']).kids('gp', null, ['dad']).kids('dad', null, ['me']).kids('gu', null, ['kin']),
    );
    const e = buildRelations(g, 'me', { today: TODAY, pack: enPack });
    expect(e.require('kin').term).toEqual({ kind: 'fallback', word: 'Kin' });
  });
});

describe('a viewer with two family houses', () => {
  it('Tony: Kokkad on Dad\'s side, Chempakamattom on Mom\'s side', () => {
    expect(viewerFamilies(graph, 'tony').map((f) => f.label)).toEqual(["Dad's side · Kokkad family", "Mom's side · Chempakamattom family"]);
    const home = buildHome(graph, relationsFor('tony', graph));
    expect(home.families.map((f) => [f.houseId, f.via])).toEqual([['kokkad', 'dad'], ['chempakamattom', 'mom']]);
  });
  it('Tinu, his sister, sees the same two families', () => {
    expect(viewerFamilies(graph, 'tinu').map((f) => f.name)).toEqual(['Kokkad', 'Chempakamattom']);
  });
  it('Mini: born a Chempakamattom, joined the Kokkad family by marriage', () => {
    expect(viewerFamilies(graph, 'mini').map((f) => f.label)).toEqual(["Dad's side · Chempakamattom family", 'By marriage · Kokkad family']);
    expect(isMarriedInViewer(graph, 'mini')).toBe(true);
  });
  it('Bibin: his own house, then the family he married into', () => {
    expect(viewerFamilies(graph, 'bibin').map((f) => f.label)).toEqual(['Puthenpurakkal family', 'By marriage · Kokkad family']);
  });
  it('Annu Chechi is not married in: more of her own family is recorded than Bibin\'s', () => {
    expect(isMarriedInViewer(graph, 'annu')).toBe(false);
    expect(isMarriedInViewer(graph, 'josekutty')).toBe(false);
    expect(isMarriedInViewer(graph, 'mariakutty')).toBe(false); // a tie: neither birth family recorded
  });
  it('renaming a house changes every label; nothing is hard-coded', () => {
    const g = seedGraph();
    const h = g.house('chempakamattom');
    if (!h) throw new Error('missing house');
    h.name = 'Thottathil';
    expect(viewerFamilies(g, 'tony')[1].label).toBe("Mom's side · Thottathil family");
    const home = buildHome(g, relationsFor('tony', g));
    expect(home.sections.find((s) => s.key === 'momsSide')?.title).toBe("Mom's side · Thottathil family");
  });
  it('no house recorded: plain "Dad\'s side"', () => {
    const g = tinyFamily((b) => b.person('dad', 'male').person('me', 'male').kids('dad', null, ['me']));
    expect(sideTitle(g, g.require('dad'), "Dad's side")).toBe("Dad's side");
    expect(viewerFamilies(g, 'me')).toEqual([]);
  });
});

describe('no family name in the app shell', () => {
  const root = path.join(__dirname, '..', '..', '..');
  it('app.json and package.json do not name a family', () => {
    for (const f of ['app.json', 'package.json']) {
      const text = fs.readFileSync(path.join(root, f), 'utf8');
      expect(text, f).not.toMatch(/kokkad|chempakamattom/i);
    }
  });
  it('screens and components do not name a family', () => {
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((d: fs.Dirent) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
    for (const dir of ['src/app', 'src/components', 'src/theme']) {
      for (const f of walk(path.join(root, dir))) {
        expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/kokkad|chempakamattom/i);
      }
    }
  });
});
