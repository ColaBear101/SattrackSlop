import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as CMP from '../../src/lib/text/life-compare';
import { CMP_OPEN, CMP_OPEN_FAILED } from '../../src/lib/text/life-compare-open';
import * as EMB from '../../src/lib/text/embed';
import { EMBED_BUTTON, EMBED_BUTTON_TITLE } from '../../src/lib/text/embed-open';
import * as ALSO from '../../src/lib/text/also';
import { ALSO_OPEN } from '../../src/lib/text/also-open';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const dist = path.join(ROOT, 'dist');
const built = fs.existsSync(path.join(dist, 'index.html'));

/* Needs `npm run build`. What a visitor downloads must not contain the test surface. */
describe.skipIf(!built)('the production bundle', () => {
  const html = built ? fs.readFileSync(path.join(dist, 'index.html'), 'utf8') : '';
  const entry = /<script[^>]*type="module"[^>]*src="\/(assets\/[^"]+\.js)"/.exec(html)?.[1];
  const assets = built ? fs.readdirSync(path.join(dist, 'assets')) : [];
  const read = (f: string) => fs.readFileSync(path.join(dist, f), 'utf8');

  it('has a single module entry', () => {
    expect(entry).toBeTruthy();
  });

  it('keeps `__gt` out of the entry chunk', () => {
    expect(read(entry!)).not.toContain('__gt');
  });

  it('ships the test surface as a separate chunk the harness can ask for', () => {
    const withGt = assets.filter(f => f.endsWith('.js') && read('assets/' + f).includes('__gt'));
    expect(withGt.length).toBe(1);
    expect('assets/' + withGt[0]).not.toBe(entry);
  });

  it('references no third-party host from the page', () => {
    expect(html).not.toMatch(/https?:\/\/(?!localhost|127\.0\.0\.1)/);
  });

  it('is a document with a doctype, a language and a description', () => {
    expect(html.trimStart().toLowerCase().startsWith('<!doctype html>')).toBe(true);
    expect(html).toMatch(/<html lang="en"[ >]/);
    expect(html).toContain('<meta name="description"');
  });

  it('chooses the theme in the head, before the stylesheet can paint', () => {
    const inline = html.indexOf("localStorage.getItem('gt.prefs')");
    const sheet = html.indexOf('rel="stylesheet"');
    expect(inline).toBeGreaterThan(-1);
    expect(sheet).toBeGreaterThan(inline);
  });

  /* The transponder calculator (CHANGES-FROM-LEGACY.md, L63): the entry carries the disclosure's words and the import of its chunk, and
     nothing else of it; the panel, its store (the one reader and writer of gt.xpdr) and its words are one chunk, xpdr, and the table is a
     file of its own (assets/transponders-<hash>.json, the same bytes as data/transponders.json), named by that chunk alone. */
  it('keeps the transponder calculator out of the entry, but for its opener', () => {
    const js = assets.filter(f => f.endsWith('.js'));
    const e = read(entry!);
    expect(e).toContain('Uplink and transponders');
    for (const s of ['gt.xpdr', 'Transpoder', 'Send LSB', 'Heard on', 'transponders-']) expect(e, s).not.toContain(s);
    const withKey = js.filter(f => read('assets/' + f).includes('gt.xpdr'));
    expect(withKey.length).toBe(1);
    expect(withKey[0]).toMatch(/^xpdr-[A-Za-z0-9_-]{8}\.js$/);
    expect(read('assets/' + withKey[0])).toContain('Set offset');
    const table = assets.filter(f => /^transponders-[A-Za-z0-9_-]{8}\.json$/.test(f));
    expect(table.length).toBe(1);
    expect(fs.readFileSync(path.join(dist, 'assets', table[0]!))).toEqual(fs.readFileSync(path.join(ROOT, 'data', 'transponders.json')));
    expect(js.filter(f => read('assets/' + f).includes(table[0]!))).toEqual(withKey);
  });

  /* The downlink table and the picker's other names (CHANGES-FROM-LEGACY.md, L65) are files of their own too, the same bytes as data/,
     fetched rather than imported (a browser keeps a failed import() for the life of the page): no chunk holds either, and their loaders,
     in the entry, name them. */
  it('ships the downlink table and the other names as files of their own, fetched by the entry', () => {
    const js = assets.filter(f => f.endsWith('.js'));
    for (const name of ['transmitters', 'aliases']) {
      expect(js.filter(f => new RegExp('^' + name + '-[A-Za-z0-9_-]{8}\\.js$').test(f)), name).toEqual([]);
      const file = assets.filter(f => new RegExp('^' + name + '-[A-Za-z0-9_-]{8}\\.json$').test(f));
      expect(file.length, name).toBe(1);
      expect(fs.readFileSync(path.join(dist, 'assets', file[0]!))).toEqual(fs.readFileSync(path.join(ROOT, 'data', name + '.json')));
      expect(js.filter(f => read('assets/' + f).includes(file[0]!)), name).toEqual([entry!.replace(/^assets\//, '')]);
    }
  });

  /* The footer's credit line (CHANGES-FROM-LEGACY.md, L49, which gives its words) states package.json's version: Vite writes it in, so no chunk may still
     name __APP_VERSION__ (it would throw in the page), and the chunk with the line carries the version. */
  it('has the version written in where the footer states it', () => {
    const js = assets.filter(f => f.endsWith('.js'));
    expect(js.filter(f => read('assets/' + f).includes('__APP_VERSION__'))).toEqual([]);
    const withCredit = js.filter(f => read('assets/' + f).includes(' (element sets, transmitters, alternative names), '));
    expect(withCredit.length).toBe(1);
    const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
    expect(read('assets/' + withCredit[0])).toContain(version);
  });

  /* The decay history's direct fetch and CelesTrak's page reader (CHANGES-FROM-LEGACY.md, L68) are not in the entry (the module script
     and what index.html preloads with it): the fetch is a chunk of its own, direct-history, and the reader is in the lifetime chunk it
     imports, which the first screen fetches anyway. The history's URL and the reader's pattern are what give each away. */
  it('keeps the decay history\'s direct fetch and page reader out of the entry', () => {
    const preload = [...html.matchAll(/<link rel="modulepreload"[^>]*href="\/(assets\/[^"]+\.js)"/g)].map(m => m[1]!);
    const entryCode = [entry!, ...preload].map(read).join('\n');
    const own = assets.filter(f => /^direct-history-[A-Za-z0-9_-]{8}\.js$/.test(f));
    const lifetime = assets.filter(f => /^lifetime-[A-Za-z0-9_-]{8}\.js$/.test(f));
    expect(own).toHaveLength(1);
    expect(lifetime).toHaveLength(1);
    expect(entryCode).not.toContain('graph-orbit-data.php');
    expect(entryCode).not.toContain('var plotData');
    expect(read('assets/' + own[0])).toContain('graph-orbit-data.php');
    expect(read('assets/' + lifetime[0])).toContain('var plotData');
  });

  /* The decay comparison (CHANGES-FROM-LEGACY.md, L66) is a chunk of its own, DecayCompare, asked for at the first press of "Compare
     with other spacecraft". The entry (the module script and what index.html preloads with it) holds none of its words; the report's
     chunk, counted on every visit, holds the opener's two (life-compare-open.ts) and the record's key once, as the probe, and none of
     the comparison's own words. Its own words are life-compare.ts's sentences and names, but the few the page already says elsewhere
     in the same words: the picker's "nothing matches", the single chart's 120 km line, the section's "Mean altitude" and "Decay rate",
     "element sets", and 'Eccentricity', which the entry holds inside the propagator's error names. The sentences its functions build
     ("Added ISS (ZARYA) · 3 in the comparison") are checked by their pieces: every quoted literal of 12 or more characters in its
     source, its imports left out (the regex takes whole literals and comments in order, so no two quotes of different literals pair
     up). */
  describe('the decay comparison', () => {
    const preload = [...html.matchAll(/<link rel="modulepreload"[^>]*href="\/(assets\/[^"]+\.js)"/g)].map(m => m[1]!);
    const entryCode = built ? [entry!, ...preload].map(read).join('\n') : '';
    const named = (re: RegExp) => assets.filter(f => re.test(f));
    const SHARED = new Set<string>([CMP.CMP_NO_MATCH, CMP.CMP_REENTRY, CMP.CMP_ALT_NAME, CMP.CMP_RATE_NAME, 'element sets', 'Eccentricity']);
    const own = Object.values(CMP).filter((v): v is string => typeof v === 'string' && v.length >= 14 && !SHARED.has(v));
    const source = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'text', 'life-compare.ts'), 'utf8').replace(/^import [^\n]*\n/gm, '');
    const pieces = [...new Set([...source.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1]))]
      .filter((v): v is string => v !== undefined && v.length >= 12 && !SHARED.has(v) && !own.includes(v));

    it('builds its sentences from pieces of its own source', () => {
      expect(pieces.length).toBeGreaterThanOrEqual(30);
      for (const w of ['Press again to clear the comparison of ', ' in the comparison', 'Cleared the comparison of ', ' are highlighted']) {
        expect(pieces, w).toContain(w);
      }
    });

    it('is one chunk, DecayCompare, holding its own words', () => {
      const chunk = named(/^DecayCompare-/);
      expect(chunk).toHaveLength(1);
      expect(chunk[0]).toMatch(/^DecayCompare-[A-Za-z0-9_-]{8}\.js$/);
      expect(own.length).toBeGreaterThanOrEqual(10);
      const code = read('assets/' + chunk[0]);
      for (const w of [...own, ...pieces]) expect(code, w).toContain(w);
    });

    it('keeps every word of it, and its record, out of the entry', () => {
      expect(preload.length).toBeGreaterThan(0);
      for (const w of [...own, ...pieces, CMP_OPEN, CMP_OPEN_FAILED, 'gt.decaycmp']) expect(entryCode, w).not.toContain(w);
    });

    it('leaves the report\'s chunk only the opener\'s words and the record\'s key, read once', () => {
      const report = named(/^Report-[A-Za-z0-9_-]{8}\.js$/);
      expect(report).toHaveLength(1);
      const code = read('assets/' + report[0]);
      expect(code).toContain(CMP_OPEN);
      expect(code).toContain(CMP_OPEN_FAILED);
      expect(code.split('gt.decaycmp').length - 1).toBe(1);
      for (const w of [...own, ...pieces]) expect(code, w).not.toContain(w);
    });
  });

  /* The embed (CHANGES-FROM-LEGACY.md, L102): the button's two words are in the entry, the builder is one chunk of the console's with every
     other word of it, and the embed page is a build of its own beside the console's (npm run build:site), whose scripts are in dist/embed/
     and whose pictures, fonts and data are the console's own files. */
  describe('the embed', () => {
    const preload = [...html.matchAll(/<link rel="modulepreload"[^>]*href="\/(assets\/[^"]+\.js)"/g)].map(m => m[1]!);
    const entryCode = built ? [entry!, ...preload].map(read).join('\n') : '';
    /* the builder's own sentences (the module's other words are the embed page's, or the console's own as well) */
    const words = [EMB.EMBED_HEAD, EMB.EMBED_NONE, EMB.EMBED_DEVICE, EMB.EMBED_COPY_FAILED, EMB.EMBED_SHOW, EMB.EMBED_READER, EMB.EMBED_SIZE_FIT,
      ...Object.values(EMB.EMBED_UI_WORDS)];
    const plain = (code: string) => code.replace(/\\'/g, '\'');           // a minifier may write an apostrophe escaped

    it('has its button in the entry and the builder a chunk of its own, holding the builder\'s words', () => {
      expect(entryCode).toContain(EMBED_BUTTON_TITLE);
      expect(entryCode).toMatch(new RegExp('[`"\']' + EMBED_BUTTON + '[`"\']'));
      const chunk = assets.filter(f => /^EmbedBuilder-[A-Za-z0-9_-]{8}\.js$/.test(f));
      expect(chunk).toHaveLength(1);
      const code = read('assets/' + chunk[0]);
      for (const w of words) expect(plain(code), w).toContain(w);
      /* how the model flies (L77) is set here with lib/embed/link.ts's copies of the close-up's lists: the builder imports nothing of the
         close-up's chunks, so lib/models is not split out of them into a chunk the entry would have to name */
      const imports = [...code.matchAll(/from\s*["']\.\/([A-Za-z0-9_.-]+)\.js["']/g)].map(m => m[1]!);
      for (const i of imports) expect(i, 'EmbedBuilder imports ' + i).not.toMatch(/^(closeup|attitude|flight|registry|attitude-record)-/);
      expect(assets.filter(f => /^(registry|attitude-record)-/.test(f))).toEqual([]);
    });

    it('keeps the builder\'s words and the embed\'s address out of the entry', () => {
      for (const w of words) expect(plain(entryCode), w).not.toContain(w);
      expect(entryCode).not.toContain('embed.html');
    });

    const page = path.join(dist, 'embed.html');
    const site = built && fs.existsSync(page);
    it.skipIf(!site)('is a page of its own, whose scripts are its own and whose other files are the console\'s', () => {
      const ehtml = fs.readFileSync(page, 'utf8');
      const mod = /<script[^>]*type="module"[^>]*src="\/(embed\/assets\/[^"]+\.js)"/.exec(ehtml)?.[1];
      expect(mod).toMatch(/^embed\/assets\/embed-[A-Za-z0-9_-]{8}\.js$/);
      const own = fs.readdirSync(path.join(dist, 'embed', 'assets'));
      /* scripts and stylesheets only: every picture, font and data file is addressed at the console's /assets/, where it is */
      expect(own.filter(f => !/\.(js|css)$/.test(f))).toEqual([]);
      let shared = 0;
      for (const f of own) {
        const code = read('embed/assets/' + f);
        for (const m of code.matchAll(/(embed)?\/assets\/([A-Za-z0-9_.-]+\.[a-z0-9]+)/g)) {
          if (m[1]) { expect(own, m[0]).toContain(m[2]); continue; }
          expect(assets, m[0]).toContain(m[2]);
          shared++;
        }
      }
      expect(shared).toBeGreaterThan(10);                     // the catalogue, the world, the fonts, the globe's maps
      /* no transmitter table: the embed has no Doppler panel (src/embed/doppler-none.ts) */
      expect(own.some(f => /^transmitters-/.test(f))).toBe(false);
      /* nothing of the test surface */
      for (const f of own.filter(f => f.endsWith('.js'))) expect(read('embed/assets/' + f), f).not.toContain('__gt');
    });

    it('stands the Doppler store in for one whose only use by the app store is ensure()', () => {
      const app = fs.readFileSync(path.join(ROOT, 'src', 'state', 'app.svelte.ts'), 'utf8');
      const used = new Set([...app.matchAll(/\bdoppler\.(\w+)/g)].map(m => m[1]).filter(m => m !== 'svelte'));   // not the module's name
      expect([...used]).toEqual(['ensure']);
    });
  });

  /* The spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104): the picker's button in the entry, everything else one chunk
     the entry names (the store, the dialog with its styles, the globe's part), and the globe's overlay one the chunk fetches. */
  describe('the spacecraft shown with the one on screen', () => {
    const preload = [...html.matchAll(/<link rel="modulepreload"[^>]*href="\/(assets\/[^"]+\.js)"/g)].map(m => m[1]!);
    const entryCode = built ? [entry!, ...preload].map(read).join('\n') : '';
    const words = [ALSO.ALSO_HEAD, ALSO.ALSO_NONE_YET, ALSO.ALSO_FIND_HINT, ALSO.ALSO_CLEAR, ALSO.ALSO_FULL];
    const plain = (code: string) => code.replace(/\\'/g, '\'');
    const named = (re: RegExp) => assets.filter(f => re.test(f));

    it('has its button in the entry and the rest in one chunk, which the entry names', () => {
      expect(entryCode).toContain(ALSO_OPEN);
      const chunk = named(/^also-chunk-[A-Za-z0-9_-]{8}\.js$/);
      expect(chunk).toHaveLength(1);
      expect(entryCode).toContain(chunk[0]);
      const code = plain(read('assets/' + chunk[0]));
      for (const w of words) expect(code, w).toContain(w);
      expect(code).toMatch(/\.alsodlg\.svelte-[a-z0-9]+ ?\{/);              // the dialog's styles, injected
      for (const w of words) expect(plain(entryCode), w).not.toContain(w);
      expect(named(/\.css$/).some(f => /^(also|Also)/.test(f))).toBe(false);
    });

    it('fetches the globe\'s overlay from that chunk, and splits nothing else out', () => {
      const own = named(/^also3d-[A-Za-z0-9_-]{8}\.js$/);
      expect(own).toHaveLength(1);
      expect(entryCode).not.toContain(own[0]);
      /* three.js is handed to it by the scene: no chunk of three's own besides three.module, the scene's */
      expect(named(/^three-[A-Za-z0-9_-]{8}\.js$/)).toEqual([]);
      /* the address's word and its words are in the chunk, not split into ones the entry would name */
      expect(named(/^also(?!-chunk|3d)[A-Za-z0-9_.-]*\.js$/)).toEqual([]);
    });
  });
});
