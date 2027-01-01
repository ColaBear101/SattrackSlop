import { describe, expect, it } from 'vitest';
import { GEOCODE as E_GEOCODE, gridShaped as eGridShaped, placeSearch, readCoords } from '../../src/lib/embed/place';
import { gridShaped } from '../../src/lib/gridshape';
import { GEOCODE, search } from '../../src/lib/places';
import { embedQuery, EMBED_OPEN, PLACE_MAX, type EmbedChoice } from '../../src/lib/embed/link';
import { embedCoords, embedPlaceAt, embedPlaceGrid } from '../../src/lib/text/embed';
import { readUrl } from '../../src/state/url';

/* The embed builder's observer (CHANGES-FROM-LEGACY.md, L102). Its place search is lib/places.ts's, copied, since lib/places is the
   entry's and the builder's chunk may import nothing from the entry: these tests hold the copy to the console's, the address it asks
   for and every field the builder keeps, and hold a place picked to what the console's link reads. */

/* Open-Meteo's answers, in the shapes it gives: a region that is the place itself, one that is not, numbers as strings, fields missing,
   a name past 24 characters */
const ANSWERS = [
  { id: 1850147, name: 'Tokyo', latitude: 35.6895, longitude: 139.69171, elevation: 40, country: 'Japan', admin1: 'Tokyo', timezone: 'Asia/Tokyo', population: 8336599 },
  { id: 4250542, name: 'Springfield', latitude: '39.80172', longitude: '-89.64371', country: 'United States', admin1: 'Illinois', timezone: 'America/Chicago' },
  { id: 2, name: 'Nowhere', latitude: -12.5, longitude: 0 },
  { id: 3, name: 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch', latitude: 53.2229, longitude: -4.2063, country: 'United Kingdom', admin1: 'Wales', timezone: 'Europe/London' }
];

function answering(body: unknown, status = 200) {
  const asked: string[] = [];
  const fetchFn = ((url: string) => {
    asked.push(url);
    return Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
  }) as unknown as typeof fetch;
  return { asked, fetchFn };
}

describe('the builder\'s place search is the console\'s', () => {
  it('asks the same service the same question', async () => {
    expect(E_GEOCODE).toBe(GEOCODE);
    const a = answering({ results: ANSWERS }), b = answering({ results: ANSWERS });
    await search('São Paulo & co', 6, undefined, a.fetchFn);
    await placeSearch('São Paulo & co', 6, undefined, b.fetchFn);
    expect(b.asked).toEqual(a.asked);
    expect(b.asked[0]).toBe(GEOCODE + '?name=S%C3%A3o%20Paulo%20%26%20co&count=6&language=en&format=json');
  });

  it('reads every answer as the console does, for each field the builder keeps', async () => {
    const theirs = await search('x y', 6, undefined, answering({ results: ANSWERS }).fetchFn);
    const ours = await placeSearch('x y', 6, undefined, answering({ results: ANSWERS }).fetchFn);
    expect(ours).toEqual(theirs.map(p => ({ name: p.name, where: p.where, lat: p.lat, lon: p.lon, zone: p.zone })));
    expect(ours[0]).toEqual({ name: 'Tokyo', where: 'Japan', lat: 35.6895, lon: 139.69171, zone: 'Asia/Tokyo' });
    expect(ours[2]!.zone).toBeNull();
    expect(ours[3]!.name).toHaveLength(PLACE_MAX);
  });

  it('asks nothing for under two characters, and says so when there is no answer or no service', async () => {
    const quiet = answering({ results: ANSWERS });
    expect(await placeSearch(' a ', 6, undefined, quiet.fetchFn)).toEqual([]);
    expect(quiet.asked).toEqual([]);
    expect(await placeSearch('zzzz', 6, undefined, answering({}).fetchFn)).toEqual([]);
    await expect(placeSearch('zzzz', 6, undefined, answering({}, 503).fetchFn)).rejects.toThrow('503');
    await expect(search('zzzz', 6, undefined, answering({}, 503).fetchFn)).rejects.toThrow('503');
  });
});

/* L119: README, Data and privacy: text with a grid square's shape is never sent to the place search unasked */
describe('a grid square typed into the builder\'s search', () => {
  const SQUARES = ['OK03', 'OK03gs', 'ok03GS01', 'OK03g', 'OK03gs0', 'OK03gs01a', 'OK03gs01ab', ' JO22 ', 'BN11'];
  const PLACES = ['OK', 'OK0', 'Oslo', 'SZ03', 'Bangkok', 'OK03gz', 'OK03gs01abc', '10115', 'BN11 1AA', 'São Paulo'];

  it('is sent to nobody, read or not', async () => {
    for (const t of SQUARES) {
      const a = answering({ results: ANSWERS });
      expect(await placeSearch(t, 6, undefined, a.fetchFn), t).toEqual([]);
      expect(a.asked, t).toEqual([]);
    }
  });

  it('while a place\'s name still is', async () => {
    for (const t of PLACES) {
      const a = answering({ results: ANSWERS });
      await placeSearch(t, 6, undefined, a.fetchFn);
      expect(a.asked.length, t).toBe(1);
    }
  });

  it('has the shape the observer form holds back', () => {
    for (const t of [...SQUARES, ...PLACES]) expect(eGridShaped(t), t).toBe(gridShaped(t));
    expect(SQUARES.every(t => eGridShaped(t))).toBe(true);
    expect(PLACES.some(t => eGridShaped(t))).toBe(false);
  });

  it('and the builder says so, and what to type in its place', () => {
    expect(embedPlaceGrid('OK03gs')).toBe('OK03gs has the shape of a Maidenhead grid square, so it is not sent to the place search. Type a town\'s'
      + ' name, or a latitude and a longitude.');
  });
});

describe('a latitude and a longitude typed in', () => {
  it('reads the forms the hint names, north and east positive', () => {
    expect(readCoords('13.7563, 100.5018')).toEqual({ lat: 13.7563, lon: 100.5018 });
    expect(readCoords('13.7563,100.5018')).toEqual({ lat: 13.7563, lon: 100.5018 });
    expect(readCoords('  -33.8688   151.2093 ')).toEqual({ lat: -33.8688, lon: 151.2093 });
    expect(readCoords('+64.1466, -21.9426')).toEqual({ lat: 64.1466, lon: -21.9426 });
    expect(readCoords('90, -180')).toEqual({ lat: 90, lon: -180 });
  });

  it('sends anything else to the place search, and a position off the Earth nowhere', () => {
    for (const t of ['Bangkok', '10115', '10 Downing Street', '13.7°N 100.5°E', '1,2,3', '91, 0', '0, 180.5', '', '.5, 1'])
      expect(readCoords(t), t).toBeNull();
  });

  it('names a place to the four places the address keeps', () => {
    expect(embedCoords(13.75633, 100.50177)).toBe('13.7563° N, 100.5018° E');
    expect(embedCoords(-33.8688, -70.6693)).toBe('33.8688° S, 70.6693° W');
    expect(embedPlaceAt(35.6895, 139.69171, 'Asia/Tokyo')).toBe('35.6895° N, 139.6917° E · Asia/Tokyo');
    expect(embedPlaceAt(1, 2, null)).toContain('nearest hour');
  });
});

describe('a place picked is the embed\'s observer', () => {
  const base: EmbedChoice = { sat: '67683', site: null, ...EMBED_OPEN, layers: [...EMBED_OPEN.layers], ui: [...EMBED_OPEN.ui] };

  it('writes what the console\'s link reads, with its name and zone', async () => {
    const [tokyo] = await placeSearch('Tokyo', 6, undefined, answering({ results: ANSWERS }).fetchFn);
    const q = embedQuery({ ...base, site: { lat: tokyo!.lat, lon: tokyo!.lon, name: tokyo!.name, zone: tokyo!.zone } });
    expect(q).toBe('sat=67683&site=35.6895,139.6917&place=Tokyo&zone=Asia%2FTokyo');
    expect(readUrl('?' + q).site).toEqual({ lat: 35.6895, lon: 139.6917 });
  });

  it('writes coordinates typed in with no name and no zone, and a name the author gives them', () => {
    const c = readCoords('-33.8688, 151.2093')!;
    expect(embedQuery({ ...base, site: { ...c, name: '', zone: null } })).toBe('sat=67683&site=-33.8688,151.2093');
    expect(embedQuery({ ...base, site: { ...c, name: '  Sydney  Observatory ', zone: null } }))
      .toBe('sat=67683&site=-33.8688,151.2093&place=Sydney%20Observatory');
  });
});
