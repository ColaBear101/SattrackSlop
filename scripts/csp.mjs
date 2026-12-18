/* Each built page's one inline script (the theme, set before the first paint) and the Content-Security-Policy-Report-Only header in
 * vercel.json that names it by hash.
 *
 *   node scripts/csp.mjs            print the hash of each page's inline script
 *   node scripts/csp.mjs --check    fail unless every page's own policy in vercel.json carries exactly its hash (a changed script, a
 *                                   stale header) and allows no other inline script
 *
 * The header is report-only: it says what an enforcing policy would refuse and refuses nothing. The pages are the console (`/` and
 * `/index.html`), the mission planner (`/mission.html`) and the embed (`/embed.html`, L102, whose policy lets any page frame it:
 * `frame-ancestors *`), the last two built by `npm run build:site`; the Moon pages load three.js from cdnjs under integrity hashes, which
 * is another policy, and carry none. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = [
  { file: 'index.html', sources: ['/', '/index.html'], build: 'npm run build' },
  { file: 'mission.html', sources: ['/mission.html'], build: 'npm run build:site' },
  { file: 'embed.html', sources: ['/embed.html'], build: 'npm run build:site', frame: '*' }
];
const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
const check = process.argv.includes('--check');
let failed = false;

for (const page of PAGES) {
  const path = join(ROOT, 'dist', page.file);
  if (!existsSync(path)) {
    console.error('csp: no dist/' + page.file + ' (run `' + page.build + '` first)');
    failed = true;
    continue;
  }
  const html = readFileSync(path, 'utf8');
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  if (inline.length !== 1) {
    console.error('csp: expected exactly one inline script in dist/' + page.file + ', found ' + inline.length);
    failed = true;
    continue;
  }
  const hash = "'sha256-" + createHash('sha256').update(inline[0], 'utf8').digest('base64') + "'";
  if (!check) { console.log(page.file + ' ' + hash); continue; }
  const own = (vercel.headers || []).filter(h => page.sources.includes(h.source));
  const policies = own.flatMap(h => (h.headers || []).filter(x => x.key === 'Content-Security-Policy-Report-Only').map(x => x.value));
  if (policies.length !== page.sources.length) {
    console.error('csp: vercel.json has ' + policies.length + ' Content-Security-Policy-Report-Only header(s) for ' + page.sources.join(', ') + ', wants one each');
    failed = true;
    continue;
  }
  const script = policies.map(p => (/(?:^|;)\s*script-src\s+([^;]*)/.exec(p) || [])[1] || '');
  const bad = script.filter(s => !s.split(/\s+/).includes(hash) || /'unsafe-inline'/.test(s));
  if (bad.length) {
    console.error('csp: the policy for ' + page.sources.join(', ') + ' does not name dist/' + page.file + '\'s inline script by ' + hash + ' (script-src: ' + script.join(' | ') + ')');
    failed = true;
    continue;
  }
  /* a page that is made to be framed says so (the embed: any page may frame it); every other page may be framed by its own site only */
  const frames = policies.map(p => ((/(?:^|;)\s*frame-ancestors\s+([^;]*)/.exec(p) || [])[1] || '').trim());
  const wantFrame = page.frame || "'self'";
  if (frames.some(f => f !== wantFrame)) {
    console.error('csp: the policy for ' + page.sources.join(', ') + ' has frame-ancestors ' + frames.join(' | ') + ', wants ' + wantFrame);
    failed = true;
    continue;
  }
  console.log('csp ok: ' + page.sources.join(' and ') + ' name dist/' + page.file + '\'s inline script ' + hash + ' and allow no other inline script; framed by ' + wantFrame);
}
process.exit(failed ? 1 : 0);
