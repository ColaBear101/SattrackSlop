import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SiteInput } from '../../src/state/app.svelte';

/* A position this device gave is never written into the address (CHANGES-FROM-LEGACY.md, L31), whatever the reader calls it since (L118).
   The console's own store is run here, over a window of its own: its storage, its address and a page element to put the theme on. */

const KEY = 'obs-site', RECENT = 'obs-recent';
/* what "Use my location" hands the store (lib/places.ts, here) */
const fix = () => ({ latitude: 48.85837, longitude: 2.294481, altitude: null, accuracy: 25 });

function world(search = '?sat=67683', init: Record<string, string> = {}) {
  const kept = new Map(Object.entries(init));
  const loc = { pathname: '/', search, hash: '', href: 'https://example.org/' + search };
  vi.stubGlobal('location', loc);
  vi.stubGlobal('history', { state: null, replaceState: (_s: unknown, _t: string, url: string) => { loc.search = url.includes('?') ? url.slice(url.indexOf('?')) : ''; } });
  const localStorage = {
    getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); }
  };
  vi.stubGlobal('window', { localStorage, addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal('document', { documentElement: { setAttribute() {}, removeAttribute() {}, style: {} }, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} });
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: fix() }) } });
  return { loc };
}
/** the page, loaded afresh over that window */
async function page() {
  vi.resetModules();
  const { app } = await import('../../src/state/app.svelte');
  const { here } = await import('../../src/lib/places');
  const apply = (s: SiteInput) => { expect(app.applySite(s, { persist: true, remember: true, reanalyze: false })).toBe(true); app.syncUrl(); };
  return { app, apply, useHere: async () => apply(await here()) };
}
/** the form's Apply with the name changed and the position left as it stands */
const renamed = (s: SiteInput, name: string): SiteInput => ({ name, lat: s.lat, lon: s.lon, altKm: s.altKm, tz: s.tz, zone: s.zone });

afterEach(() => { vi.unstubAllGlobals(); });

describe('a position this device gave', () => {
  it('stays out of the address once it is renamed', async () => {
    const { loc } = world();
    const p = await page();
    await p.useHere();
    expect(new URLSearchParams(loc.search).get('site')).toBeNull();
    p.apply(renamed(p.app.site, 'Balcony'));
    expect(p.app.site.name).toBe('Balcony');
    expect(new URLSearchParams(loc.search).get('site')).toBeNull();
  });

  it('stays out of it after a reload, and when it is picked from the recent places', async () => {
    const { loc } = world();
    let p = await page();
    await p.useHere();
    p.apply(renamed(p.app.site, 'Balcony'));
    p = await page();
    p.app.syncUrl();
    expect(p.app.site.name).toBe('Balcony');
    expect(new URLSearchParams(loc.search).get('site')).toBeNull();
    p.apply({ name: 'Tokyo', lat: 35.6895, lon: 139.69171, zone: 'Asia/Tokyo' });
    expect(new URLSearchParams(loc.search).get('site')).toBe('35.6895,139.6917');
    p.apply(p.app.recents.find(r => r.name === 'Balcony')!);
    expect(new URLSearchParams(loc.search).get('site')).toBeNull();
  });

  it('stays out of it when only its last decimals are trimmed', async () => {
    const { loc } = world();
    const p = await page();
    await p.useHere();
    for (const [lat, lon] of [[48.8584, 2.2945], [48.858, 2.294]] as const) {
      p.apply({ name: 'Balcony', lat, lon });
      expect(new URLSearchParams(loc.search).get('site')).toBeNull();
    }
  });

  it('is still known for one when it was saved before the mark was kept', async () => {
    const old = { lat: 48.85837, lon: 2.294481, altKm: 0, name: 'My location', tz: 1, zone: 'Europe/Paris', where: '±25 m' };
    const { loc } = world('?sat=67683', { [KEY]: JSON.stringify(old), [RECENT]: JSON.stringify([old]) });
    const p = await page();
    p.apply(renamed(p.app.site, 'Balcony'));
    expect(new URLSearchParams(loc.search).get('site')).toBeNull();
  });
});

describe('a place the reader chose', () => {
  it('is in the address, whether it was picked, typed in after this device\'s position, or renamed', async () => {
    const { loc } = world();
    const p = await page();
    await p.useHere();
    p.apply({ name: 'Lyon', lat: 45.75, lon: 4.85 });
    expect(new URLSearchParams(loc.search).get('site')).toBe('45.7500,4.8500');
    p.apply(renamed(p.app.site, 'Work'));
    expect(new URLSearchParams(loc.search).get('site')).toBe('45.7500,4.8500');
  });
});
