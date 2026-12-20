import { describe, expect, it } from 'vitest';
import {
  DEVICE_NAME, HOME_NAME, EMBED_CAMS, EMBED_COLOURS, EMBED_LAYERS, EMBED_OPEN, EMBED_SPANS, EMBED_TRAILS, EMBED_UI, EMBED_UI_OPEN, EMBED_UI_READER, EMBED_UI_SHOWN, EMBED_UI_START, PLACE_MAX,
  AXES as E_AXES, EMBED_MODELS, LOGOS_SAT, FLY_OWN, KEPT_FLIGHT_KEY, MAX_SPIN as E_MAX_SPIN, POINTINGS as E_POINTINGS,
  cleanPlace, consoleUrl, embedModel, embedQuery, embedUrl, flightAttitude, iframeCode, keptAttitude, readEmbed, readFlight,
  type EmbedChoice, type EmbedFlight
} from '../../src/lib/embed/link';
import { AXES, MAX_SPIN, POINTINGS, ownAttitude, spinFrom, spinRate } from '../../src/lib/models/attitude';
import { ATTITUDE_KEY, readAttitudes, writeAttitudes } from '../../src/lib/models/attitude-record';
import { BUILT_IN, builtInFor } from '../../src/lib/models/registry';
import { CREDITS } from '../../src/lib/text/closeup-card';
import { EMBED_CREDITS } from '../../src/lib/text/embed';
import { readFileSync } from 'node:fs';
import { LINK_CAMS, LINK_COLOURS, LINK_LAYERS, LINK_TRAILS, SPANS, readUrl, readView } from '../../src/state/url';
import { DEVICE_SITE } from '../../src/lib/places';
import * as satellite from 'satellite.js';
import { Earth } from '../../src/lib/core/body';
import { normalizeSite } from '../../src/lib/observer';

/* The embed's address (CHANGES-FROM-LEGACY.md, L102) is the console's own link plus four words of its own. The builder's chunk may not import
   the console's link module (it is in the entry), so it carries the same lists: these tests hold them equal, and hold every address it
   writes to what the console's own readers make of it, since the embed page reads it with them. */
const base: EmbedChoice = { sat: '67683', site: null, ...EMBED_OPEN, layers: [...EMBED_OPEN.layers], ui: [...EMBED_OPEN.ui] };

describe('the embed\'s words are the console\'s', () => {
  it('has the link\'s lists, in the link\'s order', () => {
    expect([...EMBED_LAYERS]).toEqual([...LINK_LAYERS]);
    expect([...EMBED_TRAILS]).toEqual([...LINK_TRAILS]);
    expect([...EMBED_CAMS]).toEqual([...LINK_CAMS]);
    expect([...EMBED_COLOURS]).toEqual([...LINK_COLOURS]);
    expect([...EMBED_SPANS]).toEqual([...SPANS]);
  });

  it('names this device\'s position and the page\'s own observer as the console does', () => {
    expect(DEVICE_NAME).toBe(DEVICE_SITE);
    expect(HOME_NAME).toBe(Earth(satellite as never).defaultSite.name);
  });

  it('keeps a place\'s name to what the console keeps', () => {
    const long = 'A'.repeat(60);
    expect(cleanPlace(long)!.length).toBe(PLACE_MAX);
    expect(normalizeSite({ lat: 1, lon: 2, name: long })!.name.length).toBe(PLACE_MAX);
  });
});

describe('embedQuery', () => {
  it('writes only the spacecraft for what the embed opens with', () => {
    expect(embedQuery(base)).toBe('sat=67683');
    expect(embedUrl('https://example.org/', base)).toBe('https://example.org/embed.html?sat=67683');
  });

  it('writes every choice, in a fixed order, as the console reads it', () => {
    const c: EmbedChoice = {
      ...base, tab: 'map', span: 72, site: { lat: 18.7883, lon: 98.9853, name: 'Chiang Mai', zone: 'Asia/Bangkok' },
      layers: ['catalogue', 'earth', 'pin'], trail: '6h', cam: 'pov', surface: 'night', colour: 'type',
      ui: ['readouts', 'name'], theme: 'dark', speed: 60
    };
    const q = embedQuery(c);
    expect(q).toBe('sat=67683&span=72&site=18.7883,98.9853&place=Chiang%20Mai&zone=Asia%2FBangkok&tab=map&layers=earth,catalogue,pin'
      + '&trail=6h&cam=pov&surface=night&colour=type&ui=name,readouts&theme=dark&speed=60');
    const s = '?' + q;
    expect(readUrl(s)).toEqual({ sat: '67683', span: 72, site: { lat: 18.7883, lon: 98.9853 }, tab: 'map' });
    expect(readView(s)).toEqual({ layers: ['earth', 'catalogue', 'pin'], trail: '6h', cam: 'pov', surface: 'night', colour: 'type' });
    expect(readEmbed(s)).toEqual({ ui: ['name', 'readouts'], theme: 'dark', speed: 60, place: 'Chiang Mai', zone: 'Asia/Bangkok', flight: null });
  });

  it('writes no layer at all as an empty list, which the console reads as every switch off', () => {
    const q = embedQuery({ ...base, layers: [], ui: [] });
    expect(q).toBe('sat=67683&layers=&ui=');
    expect(readView('?' + q).layers).toEqual([]);
    expect(readEmbed('?' + q).ui).toEqual([]);
  });

  it('holds the speed to the clock\'s range and leaves a window the console does not offer out', () => {
    expect(embedQuery({ ...base, speed: 99999 })).toBe('sat=67683&speed=3600');
    expect(embedQuery({ ...base, speed: 0.2 })).toBe('sat=67683');
    expect(embedQuery({ ...base, span: 30 })).toBe('sat=67683');
  });

  it('carries a name that cannot break out of the address or the page', () => {
    const q = embedQuery({ ...base, site: { lat: 1, lon: 2, name: '<b>"x"&y=z</b>' } });
    expect(readEmbed('?' + q).place).toBe('b"x"&y=z/b');
    expect(new URLSearchParams(q).get('y')).toBeNull();
  });
});

describe('readEmbed', () => {
  it('opens with the name, the clock and the key, in the reader\'s theme, at real time', () => {
    expect(readEmbed('')).toEqual({ ui: [...EMBED_UI_OPEN], theme: 'auto', speed: 1, place: null, zone: null, flight: null });
  });

  it('passes over what is not one of its words', () => {
    const r = readEmbed('?ui=name,bogus,key&theme=purple&speed=-4&place=X&zone=../../etc');
    expect(r.ui).toEqual(['name', 'key']);
    expect(r.theme).toBe('auto');
    expect(r.speed).toBe(1);
    expect(r.place).toBeNull();                        // a name only names a site the address gives
    expect(readEmbed('?site=1,2&zone=../../etc').zone).toBeNull();
    expect(readEmbed('?site=1,2&zone=America/Argentina/Buenos_Aires').zone).toBe('America/Argentina/Buenos_Aires');
  });

  it('keeps its list in its own order whatever order the address gives', () => {
    expect(readEmbed('?ui=zoom,full,readouts,tabs,layers,card,key,logos,views,clock,name').ui)
      .toEqual(['name', 'clock', 'key', 'readouts', 'logos', 'views', 'card', 'layers', 'tabs', 'full', 'zoom']);
  });

  it('offers the reader each choice on its own: the view, the close-up\'s card, the layers, the picture, full screen, zoom', () => {
    expect([...EMBED_UI]).toEqual([...EMBED_UI_SHOWN, ...EMBED_UI_READER]);
    expect([...EMBED_UI_READER]).toEqual(['views', 'card', 'layers', 'tabs', 'full', 'zoom']);
    for (const k of EMBED_UI_READER) {
      const q = embedQuery({ ...base, ui: [...EMBED_UI_OPEN, k] });
      expect(q).toBe('sat=67683&ui=name,clock,key,logos,' + k);
      expect(readEmbed('?' + q).ui).toEqual([...EMBED_UI_OPEN, k]);
    }
    expect(readEmbed('?' + embedQuery({ ...base, ui: ['views', 'layers'] })).ui).toEqual(['views', 'layers']);
  });

  /* L105: the builder starts with full screen and zoom, so an embed made now carries both; an address made before is read as it was */
  it('starts the builder with full screen and zoom, and reads an address without them as before', () => {
    expect([...EMBED_UI_START]).toEqual([...EMBED_UI_OPEN, 'full', 'zoom']);
    const q = embedQuery({ ...base, ui: [...EMBED_UI_START] });
    expect(q).toBe('sat=67683&ui=name,clock,key,logos,full,zoom');
    expect(readEmbed('?' + q).ui).toEqual([...EMBED_UI_START]);
    expect(readEmbed('?sat=67683').ui).toEqual([...EMBED_UI_OPEN]);
    expect(readEmbed('?sat=67683&ui=name,clock,key,logos,full').ui).not.toContain('zoom');
  });
});

/* How the model flies in the close-up (L77): the builder carries the close-up's lists and its reader of gt.attitude, since importing them
   would split them out of the close-up's chunk; these hold the copies to the close-up's own */
describe('how the model flies', () => {
  it('has the close-up\'s pointings, faces, limit, models and key', () => {
    expect([...E_POINTINGS]).toEqual([...POINTINGS]);
    expect([...E_AXES]).toEqual([...AXES]);
    expect(E_MAX_SPIN).toBe(MAX_SPIN);
    expect(KEPT_FLIGHT_KEY).toBe(ATTITUDE_KEY);
    expect(EMBED_MODELS.map(m => ({ id: m.id, sats: [...m.sats], spin: [...m.spin] })))
      .toEqual(BUILT_IN.map(b => ({ id: b.id, sats: [...b.sats], spin: [...(spinRate(spinFrom(b.spin ?? null)) ?? [0, 0, 0])] })));
    for (const b of BUILT_IN) for (const n of b.sats) expect(embedModel(n)!.id).toBe(builtInFor(n)!.id);
    expect(embedModel('99999')).toBeNull();
  });

  it('credits at the foot a model whose licence asks for it, as the close-up\'s card credits it', () => {
    expect(Object.keys(EMBED_CREDITS)).toEqual(['css']);
    for (const [id, c] of Object.entries(EMBED_CREDITS)) {
      const card = JSON.stringify(CREDITS[id as keyof typeof CREDITS]);
      for (const [text, href] of [c.work, c.licence]) expect(card, id).toContain(JSON.stringify({ href, text }));
      expect(card, id).toContain(c.by);
    }
  });

  it('offers the makers\' logos for the spacecraft the globe carries them for, shown unless they are taken out', () => {
    expect(readFileSync('src/components/stage/Globe.svelte', 'utf8')).toContain(`const KNACKSAT2 = '${LOGOS_SAT}';`);
    expect(EMBED_UI_OPEN).toContain('logos');
    expect(embedQuery({ ...base, ui: ['name', 'clock', 'key'] })).toBe('sat=67683&ui=name,clock,key');
    expect(readEmbed('?ui=name,clock,key').ui).not.toContain('logos');
    expect(readEmbed('').ui).toContain('logos');
  });

  it('reads the reader\'s setting from gt.attitude as the close-up does', () => {
    const raws = [
      null, '', 'nope', '[]', '{"v":2,"items":{}}', '{"v":1,"items":[]}',
      writeAttitudes({ iss: { pointing: 'sun', face: '+Y', ypr: [10, -20, 30], spin: { rate: [0, 5, -2.5] } } }),
      '{"v":1,"items":{"iss":{"pointing":"stars","face":"sideways","ypr":[370,-190,"x"],"spin":{"rate":[200,-200,null]}}}}',
      '{"v":1,"items":{"knacksat2":{"pointing":"track","face":"-Z","ypr":[0,0,0],"spin":{"axis":"-Z","degPerSec":2}}}}',
      '{"v":1,"items":{"knacksat2":{"pointing":"track","face":"+Z","ypr":[],"spin":{"axis":"+Q","degPerSec":2}}}}',
      '{"v":1,"items":{"css":{"pointing":"nowhere"},"bogus":{"pointing":"sun"},"own:25544@2026":{"pointing":"sun","face":"-X","ypr":[1,2,3],"spin":null}}}',
      JSON.stringify({ v: 1, items: Object.fromEntries([...Array(40)].map((_, i) => ['own:' + (10000 + i) + '@x', { pointing: 'sun', face: '+Z', ypr: [i, 0, 0], spin: null }]).concat([['iss', { pointing: 'sun', face: '+Z', ypr: [0, 0, 0], spin: null }]])) })
    ];
    const ids = ['iss', 'css', 'knacksat2', 'bogus', 'own:25544@2026', 'own:10005@x', 'own:10035@x'];
    for (const raw of raws) for (const id of ids) expect(keptAttitude(raw, id), String(raw) + ' ' + id).toEqual(readAttitudes(raw)[id] ?? null);
  });

  it('writes how it flies only when it is not the model\'s own, and the embed reads it back', () => {
    expect(embedQuery({ ...base, cam: 'close', flight: FLY_OWN })).toBe('sat=67683&cam=close');
    const f: EmbedFlight = { point: 'sun', face: '+Y', turn: [10, -20.5, 180], spin: [0, 0, 7.5] };
    const q = embedQuery({ ...base, cam: 'close', flight: f });
    expect(q).toBe('sat=67683&cam=close&point=sun&face=top&turn=10,-20.5,180&spin=0,0,7.5');
    expect(readEmbed('?' + q).flight).toEqual(f);
    expect(readFlight(new URLSearchParams('spin=0,0,0'))).toEqual({ ...FLY_OWN, spin: [0, 0, 0] });   // no spin, not the model's own
    expect(readFlight(new URLSearchParams('point=stars&face=right'))).toEqual({ ...FLY_OWN, point: 'stars', face: '-X' });
  });

  it('passes over what is not one of its values, and holds the numbers to the close-up\'s limits', () => {
    expect(readFlight(new URLSearchParams('point=moon&face=+Y&turn=1,2&spin=a,b,c'))).toBeNull();
    expect(readFlight(new URLSearchParams('turn=1e3,0,0&spin=,0,0'))).toBeNull();
    expect(readFlight(new URLSearchParams('turn=400,-400,0.04&spin=500,-500,1.26'))).toEqual({ ...FLY_OWN, turn: [180, -180, 0], spin: [90, -90, 1.3] });
  });

  it('is the close-up\'s attitude, the model\'s own spin kept when the address names none', () => {
    const k = BUILT_IN.find(b => b.id === 'knacksat2')!, own = ownAttitude(k.spin ?? null);
    expect(flightAttitude({ ...FLY_OWN, point: 'sun' }, own)).toEqual({ ...own, pointing: 'sun' });
    expect(flightAttitude({ ...FLY_OWN, spin: [0, 0, 0] }, own).spin).toBeNull();
    expect(flightAttitude({ ...FLY_OWN, spin: [1, 2, 3] }, own).spin).toEqual({ rate: [1, 2, 3] });
  });
});

describe('iframeCode', () => {
  const url = 'https://example.org/embed.html?sat=67683&layers=earth,pin';

  it('escapes the address and the title as attributes', () => {
    const code = iframeCode(url, 'A "quoted" <name> & more', { fit: false, width: 640, height: 400 });
    expect(code).toBe('<iframe src="https://example.org/embed.html?sat=67683&amp;layers=earth,pin" title="A &quot;quoted&quot; &lt;name&gt; &amp; more"'
      + ' width="640" height="400" style="border:0;max-width:100%" loading="lazy" allow="fullscreen" allowfullscreen></iframe>');
  });

  it('fits the width of its column at a ratio', () => {
    expect(iframeCode(url, 't', { fit: true, ratio: '16/9' })).toContain(' style="width:100%;aspect-ratio:16/9;border:0"');
  });
});

describe('consoleUrl', () => {
  it('opens the whole console on the same spacecraft, site and view, without the embed\'s own words', () => {
    expect(consoleUrl('https://example.org', '?sat=67683&site=18.7883,98.9853&place=Chiang%20Mai&zone=Asia%2FBangkok&tab=map&layers=earth,pin&ui=name&theme=dark&speed=60'))
      .toBe('https://example.org/?sat=67683&site=18.7883,98.9853&tab=map&layers=earth,pin');
    expect(consoleUrl('https://example.org/', '?ui=')).toBe('https://example.org/');
    expect(consoleUrl('https://example.org', '?sat=25544&cam=close&point=sun&face=top&turn=1,2,3&spin=0,0,4')).toBe('https://example.org/?sat=25544&cam=close');
  });
});
