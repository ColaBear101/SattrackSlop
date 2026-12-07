import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const sha = (f: string) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const manifest: Record<string, string> = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tests/fixtures/moon-sha256.json'), 'utf8')
);

/* The Moon pages are out of scope for the rewrite: they must keep working untouched, at the same
   URLs. The fixture holds the hashes of those files as they were on main (4eadd7a). The Earth–Moon
   page alone has moved on (CHANGES-FROM-LEGACY.md, L70): it is folded into the mission planner, and
   moon.html is a stub that sends the reader there. Its viewer, moonviz.js, is gone; its ephemeris,
   lunar.js, is kept as it was in verification/reference, where tests/lib/lunar-equivalence.test.ts
   holds the planner's port to it. */
const MOVED: Record<string, string> = { 'moon/lunar.js': 'verification/reference/lunar.js' };
describe('the Moon pages and their scripts', () => {
  for (const [file, want] of Object.entries(manifest)) {
    const at = MOVED[file] ?? path.join('public', file);
    it(`${at.replace(/\\/g, '/')} is unchanged`, () => {
      expect(sha(path.join(ROOT, at))).toBe(want);
    });
  }

  const dist = path.join(ROOT, 'dist');
  const built = fs.existsSync(dist);
  for (const [file, want] of Object.entries(manifest)) {
    if (MOVED[file]) continue;
    it.skipIf(!built)(`dist/${file} is unchanged (needs \`npm run build\`)`, () => {
      expect(sha(path.join(dist, file))).toBe(want);
    });
  }

  it('public/moon.html sends the reader to the mission planner\'s Lagrange points, with no script of its own', () => {
    const html = fs.readFileSync(path.join(ROOT, 'public', 'moon.html'), 'utf8');
    expect(html).toContain('<meta http-equiv="refresh" content="0; url=mission.html#lagrange">');
    expect(html).toContain('<a href="mission.html#lagrange">');
    expect(html).not.toMatch(/<script/i);
    expect(fs.existsSync(path.join(ROOT, 'public', 'moon', 'moonviz.js'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'public', 'moon', 'lunar.js'))).toBe(false);
  });
  it.skipIf(!built)('dist/moon.html is the stub (needs `npm run build`)', () => {
    expect(sha(path.join(dist, 'moon.html'))).toBe(sha(path.join(ROOT, 'public', 'moon.html')));
  });
});
