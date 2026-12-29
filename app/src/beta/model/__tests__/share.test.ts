import { describe, expect, it } from 'vitest';

import { shareMessage, shareTitle, siteOf } from '../share';

const LINK = 'https://veeduapp.vercel.app/t/k7Qm2abcdefghijklmnopq';

describe('shareMessage (sharing v3 spec 3.1)', () => {
  it('with a code: three lines, the link, then the site, the name and the code', () => {
    expect(shareMessage('Parambil', LINK, '48213')).toBe(
      [
        `This is our Parambil family tree on Veedu. Open it and add the people you know: ${LINK}`,
        "If the link doesn't open: go to veeduapp.vercel.app, find Parambil and type the code 48213.",
        'Please share it only with family.',
      ].join('\n'),
    );
  });

  it('with no code: no second line', () => {
    expect(shareMessage('Parambil', LINK)).toBe(`This is our Parambil family tree on Veedu. Open it and add the people you know: ${LINK}\nPlease share it only with family.`);
    expect(shareMessage('Parambil', LINK, '')).not.toContain("If the link doesn't open");
  });

  it('reads the site from the link, never a written-in address', () => {
    const text = shareMessage('Gomez', 'https://getveedu.com/t/abc', '51234');
    expect(text).toContain('go to getveedu.com, find Gomez and type the code 51234.');
    expect(text).not.toContain('vercel');
    expect(shareMessage('Gomez', 'http://127.0.0.1:8787/t/abc', '51234')).toContain('go to 127.0.0.1:8787, find Gomez');
  });

  it('a tree named "Parambil family" says "family" once', () => {
    const text = shareMessage('Parambil family', LINK, '48213');
    expect(text).toContain('our Parambil family tree');
    expect(text).toContain('find Parambil and');
  });
});

describe('siteOf and shareTitle', () => {
  it('drop https:// and the tree path', () => {
    expect(siteOf(LINK)).toBe('veeduapp.vercel.app');
    expect(siteOf('https://getveedu.com/t/x')).toBe('getveedu.com');
  });
  it('names the tree without "family"', () => {
    expect(shareTitle('Parambil')).toBe('Share the Parambil tree');
    expect(shareTitle('Parambil family')).toBe('Share the Parambil tree');
  });
});
