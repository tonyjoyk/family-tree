import type { TermPack } from './types';

/**
 * English, as a family would say it at home: Dad, Grandma, Uncle Josekutty.
 * Brothers, sisters, cousins, nephews and grandchildren are called by name.
 * Grandparents get "(Dad's side)" or "(Mom's side)", since the word is the
 * same on both sides.
 */
function buildTable(): Record<string, string> {
  const t: Record<string, string> = { F: 'Dad', M: 'Mom' };
  for (const p of ['F', 'M']) {
    t[`${p}F`] = 'Grandpa';
    t[`${p}M`] = 'Grandma';
    t[`${p}B`] = 'Uncle {name}';
    t[`${p}Z`] = 'Aunt {name}';
    t[`${p}BW`] = 'Aunt {name}';
    t[`${p}ZH`] = 'Uncle {name}';
    for (const q of ['F', 'M']) {
      t[`${p}${q}F`] = 'Great-grandpa';
      t[`${p}${q}M`] = 'Great-grandma';
      t[`${p}${q}B`] = 'Great-uncle {name}';
      t[`${p}${q}Z`] = 'Great-aunt {name}';
    }
  }
  return t;
}

export const enPack: TermPack = {
  id: 'en',
  name: 'English',
  description: 'Dad, Mom, Grandpa, Aunt and Uncle. Everyone of your generation and younger by name.',
  label: 'English',
  wordsLine: 'English words',
  languages: ['en'],
  preview: { father: 'Dad', mother: 'Mom', more: ['Grandpa', 'Grandma', 'Uncle', 'Aunt'] },
  remembranceDay: 'Remembrance day',
  table: buildTable(),
  elderSuffix: null,
  qualifySide: true,
};
