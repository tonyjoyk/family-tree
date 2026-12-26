import type { TermPack } from './types';

/**
 * Malayalam kinship words as used by Kerala Christian families, written in
 * English letters.
 *
 * Every word is shown on a Round 2 wireframe, except MeZ, MyZ and MyZH
 * (Mom's sisters and her younger sister's husband), which came from the build
 * brief. All of it needs a family elder's sign-off (kickoff Q5). Relations
 * with no word here (Dad's elder sister, Dad's younger brother's wife, ...)
 * show the called name until the elders confirm a word.
 */
export const mlChristianPack: TermPack = {
  id: 'ml-christian',
  name: 'Malayalam (Kerala Christian)',
  description: 'Appa, Amma, Achachan, Chechi and so on. From the sample family; not yet checked by elders.',
  label: 'Malayalam, Kerala Christian',
  wordsLine: 'Malayalam words, Kerala Christian',
  languages: ['ml'],
  preview: { father: 'Appa', mother: 'Amma', more: ['Appachan', 'Ammachi', 'Chettan', 'Chechi'] },
  remembranceDay: 'Ormma',
  table: {
    F: 'Appa',
    M: 'Amma',
    FF: 'Appachan',
    FM: 'Ammachi',
    MF: 'Valiyappachan',
    MM: 'Valiyammachi',
    FeB: 'Achachan',
    FyB: 'Kochachan',
    FeBW: 'Valiyamma',
    FyZ: 'Ammayi',
    MB: 'Ammachan',
    MeZ: 'Valiyamma',
    MyZ: 'Kunjamma',
    MyZH: 'Kunjappan',
  },
  elderSuffix: { male: 'Chettan', female: 'Chechi' },
  qualifySide: false,
};
