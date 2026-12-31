/* The embed builder's observer (CHANGES-FROM-LEGACY.md, L102): a place found by name, or a latitude and longitude typed in.
 *
 * The search is lib/places.ts's `search` and `toSite`, copied: lib/places is the entry's (the observer's chip in the header uses it), and
 * a lazy chunk imports nothing from the entry, or the bundler cuts the entry's shared modules into chunks of their own. The tests hold
 * the two equal, the address asked for and every field the builder keeps. The builder keeps no height: the console's link carries
 * none (state/url.ts), and the embed reads the observer from it. */

export const GEOCODE = 'https://geocoding-api.open-meteo.com/v1/search';

/** One place, as much of it as the embed's address carries: its name (24 characters, the console's limit), a region and country to
 *  tell two of one name apart, the position and an IANA zone. */
export interface EmbedPlace { name: string; where: string; lat: number; lon: number; zone: string | null }

interface GeocodeResult {
  name?: string; admin1?: string; country?: string; latitude: number | string; longitude: number | string; timezone?: string;
}

function toPlace(r: GeocodeResult): EmbedPlace {
  /* the region only when it is not the place itself (Tokyo is in Tokyo), as lib/places.ts names it */
  const region = (r.admin1 && r.admin1 !== r.name) ? r.admin1 : null;
  return {
    name: String(r.name || '').slice(0, 24),
    where: [region, r.country].filter(Boolean).join(', '),
    lat: +r.latitude,
    lon: +r.longitude,
    zone: r.timezone || null
  };
}

/** Whether text has a Maidenhead locator's shape, read or not (OK03gs, and OK03g or OK03gs01ab): lib/gridshape.ts's two patterns, copied
 *  for the same reason and held equal by the tests. It says where a station stands, so it is never sent to the place search (L119). */
const LOCATOR = /^[A-R]{2}\d{2}(?:[A-X]{2}(?:\d{2})?)?$/i;
const PART = /^[A-R]{2}\d{2}(?:[A-X]|[A-X]{2}\d|[A-X]{2}\d{2}[A-X]{1,2})$/i;
export function gridShaped(text: string): boolean {
  const t = text.trim();
  return LOCATOR.test(t) || PART.test(t);
}

/** Rejects on a dead network, so the builder can say so rather than show an empty list, which reads as "no such place". */
export function placeSearch(q: string, count = 6, signal?: AbortSignal, fetchFn: typeof fetch = (...a) => fetch(...a)): Promise<EmbedPlace[]> {
  q = String(q || '').trim();
  if (q.length < 2 || gridShaped(q)) return Promise.resolve([]);
  const url = GEOCODE + '?name=' + encodeURIComponent(q) + '&count=' + (count || 6) + '&language=en&format=json';
  return fetchFn(url, { signal }).then(r => {
    if (!r.ok) throw new Error('search unavailable (' + r.status + ')');
    return r.json();
  }).then((j: { results?: GeocodeResult[] }) => (j.results || []).map(toPlace));
}

/** A latitude and a longitude typed in, in degrees, north and east positive, apart by a comma or spaces: "13.7563, 100.5018". The
 *  console's link reads no other form (state/url.ts), so the builder asks for none. Anything else, or a position off the Earth, is null,
 *  and the text goes to the place search instead. */
export function readCoords(text: string): { lat: number; lon: number } | null {
  const m = /^\s*([+-]?\d+(?:\.\d+)?)\s*(?:,\s*|\s+)([+-]?\d+(?:\.\d+)?)\s*$/.exec(text);
  if (!m) return null;
  const lat = Number(m[1]), lon = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}
