import { describe, expect, it } from 'vitest';
import { ALSO_COLOURS, ALSO_MAX, alsoColour, readAlso, withAlso } from '../../src/lib/catalogue/also';
import { ALSO_HUES, ALSO_MOST, alsoNums, embedQuery, consoleUrl, EMBED_OPEN, readEmbed, type EmbedChoice } from '../../src/lib/embed/link';
import { readUrl, readView } from '../../src/state/url';

/* The spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104): the address's `also=`, one word a number, read and written
   by lib/catalogue/also.ts for the console's store, and by lib/embed/link.ts's copy for the embed's builder, which may not import the
   console's (its chunk would be split, and the entry would name it). These hold the two equal and the word to what the readers make of it. */

describe('also=', () => {
  it('reads one number a word, in order, as the catalogue writes it, each once, up to the limit', () => {
    expect(readAlso('')).toEqual([]);
    expect(readAlso('?sat=25544&also=48274&also=20580')).toEqual(['48274', '20580']);
    expect(readAlso('?also=7530&also=07530&also=25544')).toEqual(['07530', '25544']);
    const many = Array.from({ length: 12 }, (_, i) => 'also=' + (40000 + i)).join('&');
    expect(readAlso('?' + many)).toHaveLength(ALSO_MAX);
    expect(readAlso('?' + many)[ALSO_MAX - 1]).toBe(String(40000 + ALSO_MAX - 1));
  });

  it('reads a list written with commas too, escaped or not', () => {
    expect(readAlso('?also=25544,48274')).toEqual(['25544', '48274']);
    expect(readAlso('?also=25544%2C48274&also=20580')).toEqual(['25544', '48274', '20580']);
  });

  it('passes over what is not a NORAD number', () => {
    expect(readAlso('?also=0&also=-5&also=123456&also=ISS&also=2.5&also=&also=%20&also=25544')).toEqual(['25544']);
  });

  it('writes each as a word of its own after every other word, which it keeps, and none for an empty list', () => {
    const s = '?sat=67683&site=13.7563,100.5018&layers=earth,catalogue&also=1';
    const q = withAlso(s, ['48274', '25544']);
    expect(q).toBe('sat=67683&site=13.7563%2C100.5018&layers=earth,catalogue&also=48274&also=25544');
    expect(readAlso('?' + q)).toEqual(['48274', '25544']);
    expect(readUrl('?' + q)).toEqual({ sat: '67683', site: { lat: 13.7563, lon: 100.5018 } });
    expect(readView('?' + q).layers).toEqual(['earth', 'catalogue']);
    expect(withAlso('?sat=25544&also=48274', [])).toBe('sat=25544');
    expect(withAlso('', ['7530', 'x', '07530'])).toBe('also=07530');
  });

  it('gives each a colour by its place, and every place one', () => {
    expect(new Set(ALSO_COLOURS).size).toBe(ALSO_COLOURS.length);
    expect(ALSO_COLOURS.length).toBeGreaterThanOrEqual(ALSO_MAX);
    for (const c of ALSO_COLOURS) expect(c).toMatch(/^#[0-9A-F]{6}$/);
    expect(alsoColour(0)).toBe(ALSO_COLOURS[0]);
    expect(alsoColour(ALSO_COLOURS.length + 2)).toBe(ALSO_COLOURS[2]);
  });
});

describe('the embed\'s copy of it', () => {
  it('has the console\'s limit and colours', () => {
    expect(ALSO_MOST).toBe(ALSO_MAX);
    expect([...ALSO_HUES]).toEqual([...ALSO_COLOURS]);
  });

  it('reads as the console reads', () => {
    for (const s of ['', '?also=25544', '?also=25544,48274&also=20580', '?also=7530&also=07530', '?also=0&also=ISS&also=123456&also=1',
      '?' + Array.from({ length: 12 }, (_, i) => 'also=' + (100 + i)).join('&')]) {
      expect(alsoNums(new URLSearchParams(s).getAll('also')), s).toEqual(readAlso(s));
    }
  });

  const base: EmbedChoice = { sat: '67683', site: null, ...EMBED_OPEN, layers: [...EMBED_OPEN.layers], ui: [...EMBED_OPEN.ui] };

  it('writes them right after the spacecraft, never the spacecraft itself, and the console reads them back', () => {
    const q = embedQuery({ ...base, tab: 'map', also: ['25544', '67683', '48274', '25544'] });
    expect(q).toBe('sat=67683&also=25544&also=48274&tab=map');
    expect(readAlso('?' + q)).toEqual(['25544', '48274']);
    expect(readUrl('?' + q)).toEqual({ sat: '67683', tab: 'map' });
    expect(readEmbed('?' + q)).toEqual(readEmbed('?sat=67683&tab=map'));
    expect(embedQuery({ ...base, also: [] })).toBe('sat=67683');
  });

  it('keeps them in the link to the whole console', () => {
    expect(consoleUrl('https://example.org', '?sat=67683&also=25544&also=48274&ui=name&theme=dark'))
      .toBe('https://example.org/?sat=67683&also=25544&also=48274');
  });
});
