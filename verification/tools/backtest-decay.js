/*
 * The decay forecast against objects that have come down: docs/orbital-decay.md's "How well it works", and the figures the Decay section's note
 * quotes (src/lib/text/life-words.ts, lifeAccuracy). CHANGES-FROM-LEGACY.md, L111.
 *
 * Each object's history is cut at a fixed lead before its decay date, the forecast is run on what is left, and the date is compared with
 * the day in CelesTrak's SATCAT (taken at its middle). The tables go by the lead, which is how good the method is so far out, and by the
 * length of the forecast given, which is what a reader has in hand, over leads of 15 to 600 days in steps of 15. Beside the headline (the
 * fitted trend's date where there is one) each gives the date with the atmosphere held still, which the page prints too.
 *
 *   npm run backtest:decay -- <folder>          the folder holds <NORAD>.html, one for each object listed below, each CelesTrak's own page
 *                                               https://celestrak.org/NORAD/elements/graph-orbit-data.php?CATNR=<NORAD>
 *   npm run backtest:decay -- <folder> --lines  one line an object instead, as verification/fixtures/decay-backtest.txt keeps them
 *   GT_TARGET=legacy ... <folder>               the old page's fit, for comparison (needs the legacy worktree)
 *
 * It takes some minutes, and fetches nothing. CelesTrak rebuilds a history at each request and slows down for whoever asks for many (after
 * some twenty in a few minutes, on 28 December 2026, from under a second to over half a minute each): save each page once, one at a time,
 * and keep them.
 */
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');
require(H.earthFile('lifetime'));
const L = globalThis.Lifetime;

/* The first 24 came down within one fortnight (the README's first set), so they met the same solar weather. The others are the first eleven
   of 42 drawn at random from the SATCAT's debris and rocket bodies that came down from April 2025 to December 2026, 500 days or more after
   launch and outside that fortnight. */
const FORTNIGHT = {
  12892: '2026-09-02', 12907: '2026-09-03', 20877: '2026-08-28', 25520: '2026-09-03', 26235: '2026-09-09', 30988: '2026-09-02',
  34478: '2026-08-30', 39554: '2026-09-05', 41142: '2026-09-06', 47953: '2026-09-10', 51825: '2026-09-12', 52444: '2026-09-01',
  52446: '2026-09-01', 53323: '2026-09-12', 55878: '2026-08-29', 58284: '2026-09-02', 58821: '2026-08-30', 58925: '2026-09-06',
  58993: '2026-09-08', 60499: '2026-09-02', 60558: '2026-08-29', 60803: '2026-09-11', 62638: '2026-09-08', 66205: '2026-08-30'
};
const OTHERS = {
  30261: '2025-12-05', 30924: '2025-05-01', 31090: '2026-06-29', 31850: '2026-03-21', 35729: '2025-10-25', 35970: '2025-08-21',
  39866: '2025-06-03', 42293: '2025-09-07', 54328: '2026-08-08', 55881: '2026-01-20', 64628: '2026-10-15'
};
const STEPS = Array.from({ length: 40 }, (_, i) => 15 * (i + 1)), LEADS = STEPS.concat(365);       // 365 for the first table alone
const DAY = 86400000, STALE = 10;           // a record that had already ended this many days before the cut is left out: the page would date it from a set that old

const dir = process.argv[2];
if (!dir) { console.error('usage: npm run backtest:decay -- <folder of CelesTrak history pages, <NORAD>.html>'); process.exit(2); }

/** every forecast of one object: { lead, truth: the days to go at its last set, days: the forecast's, still: with the atmosphere held still, why: none was given } */
function runs(id, date) {
  const f = path.join(dir, id + '.html');
  if (!fs.existsSync(f)) return null;
  const P = L.readPlot(fs.readFileSync(f, 'utf8')).P, down = Date.parse(date + 'T12:00:00Z'), out = [];
  if (P) for (const lead of LEADS) {
    const cut = P.filter(p => p.t <= down - lead * DAY);
    if (cut.length < 2) continue;
    const last = cut[cut.length - 1].t;
    if (down - lead * DAY - last > STALE * DAY) { out.push({ lead, why: 's' }); continue; }
    const r = L.predict(cut), ok = r.verdict === 'decaying';
    out.push({ lead, truth: (down - last) / DAY, days: ok ? r.days : null, still: ok ? r.simple : null, why: ok ? '' : r.verdict[0] });
  }
  return out;
}
const quantile = (v, f) => { const i = f * (v.length - 1), k = Math.floor(i); return v[k] + (i - k) * (v[Math.min(k + 1, v.length - 1)] - v[k]); };
const sorted = v => v.slice().sort((a, b) => a - b);
/** the middle error, early or late, of the headline's date or the still air's */
const middle = (x, k) => { const v = sorted(x.filter(q => q[k] !== null).map(q => Math.abs(q[k] - q.truth))); return v.length ? quantile(v, .5).toFixed(0).padStart(3) : '  -'; };
const sgn = x => { const r = Math.round(x) || 0; return (r > 0 ? '+' : '') + r; };

const all = [], missing = [];
for (const [set, list] of [['fortnight', FORTNIGHT], ['others', OTHERS]])
  for (const id of Object.keys(list)) {
    const r = runs(id, list[id]);
    if (!r) missing.push(id); else for (const x of r) all.push(Object.assign({ set, id }, x));
  }
if (missing.length) console.error('no page saved for: ' + missing.join(', ') + '\n');
if (process.argv.includes('--lines')) {
  const cell = (id, lead) => { const x = all.find(q => q.id === id && q.lead === lead);
    return !x ? '' : x.why || [x.days, x.truth, x.still].map(d => (d === null ? '' : (Math.floor(d * 10) / 10).toFixed(1))).join('/'); };   // cut, not rounded: 59.98 stays under 60
  for (const list of [FORTNIGHT, OTHERS]) for (const id of Object.keys(list)) if (!missing.includes(id))
    console.log(id + ' ' + list[id] + ' ' + STEPS.map(l => cell(id, l)).join(',').replace(/,+$/, '') + ' 365:' + cell(id, 365));
  process.exit(0);
}
const given = all.filter(x => !x.why);

console.log('by lead: the forecast less the truth, days (minus: early)');
for (const set of ['fortnight', 'others'])
  for (const lead of [30, 60, 90, 120, 180, 270, 365]) {
    const x = given.filter(q => q.set === set && q.lead === lead), v = sorted(x.map(q => q.days - q.truth));
    if (v.length) console.log('  ' + set.padEnd(10) + String(lead).padStart(4) + ' d   n ' + String(v.length).padStart(2) + '   median ' + sgn(quantile(v, .5)).padStart(5)
      + '   half-IQR ' + ((quantile(v, .75) - quantile(v, .25)) / 2).toFixed(0).padStart(4));
  }
console.log('\nby lead, both sets: the middle error, early or late, of the headline and with the atmosphere held still');
for (const lead of [30, 60, 90, 120, 150, 180, 225, 270]) {
  const x = given.filter(q => q.lead === lead);
  if (x.length) console.log('  ' + String(lead).padStart(4) + ' d   n ' + String(x.length).padStart(2) + '   ' + middle(x, 'days') + '   still ' + middle(x, 'still'));
}
/* The page's words (lifeAccuracy) quote this table's quartiles and middles, but for the row of 220 to 330 days, whose size is set by where the
   leads end (no forecast can be more than 600 days short of the truth here): they give its direction alone. */
console.log('\nby the length of the forecast: when the object came down, days after the date given (minus: before)');
for (const [a, b] of [[0, 60], [60, 90], [90, 220], [220, 330], [330, Infinity]]) {
  const x = given.filter(q => q.lead !== 365 && q.days >= a && q.days < b), v = sorted(x.map(q => q.truth - q.days));
  if (v.length) console.log('  ' + (b === Infinity ? a + ' or more' : a + '-' + b).padEnd(13) + 'n ' + String(v.length).padStart(3) + ' of ' + String(new Set(x.map(q => q.id)).size).padStart(2) + ' objects   half between '
    + sgn(quantile(v, .25)).padStart(4) + ' and ' + sgn(quantile(v, .75)).padStart(4) + ', the middle one ' + sgn(quantile(v, .5)).padStart(4) + (b === Infinity ? '; half wrong by more than ' + quantile(sorted(v.map(Math.abs)), .5).toFixed(0) : '')
    + '; middle error ' + middle(x, 'days') + ', still ' + middle(x, 'still'));
}
