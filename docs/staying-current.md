# Staying current

[Back to the README](../README.md#documentation)

A TLE is a snapshot, and the embedded catalogue is a snapshot of snapshots. At 360 km with
`ndot = .00056` the KNACKSAT-2 element set is worth about a day; quoting pass times from a
week-old set is quoting fiction. So the page does not rely on what is baked into it.

**On load, on every change of spacecraft, and every three hours the page stays open, it fetches
the current element set for that one object**, not the whole catalogue. A few hundred bytes, for
the object being analysed:

1. The page's own cache API, `/api/tle/<id>`, if one answers as itself (below). It asks
   Space-Track for the object's OMM first when it has an account, then the sources below.
2. `celestrak.org/NORAD/elements/gp.php?CATNR=<id>&FORMAT=json`: the same set as an OMM
   (see **OMM first, and Space-Track**).
3. `celestrak.org/NORAD/elements/gp.php?CATNR=<id>&FORMAT=tle`: the two lines, ~170 bytes.
4. `tle.ivanstanojevic.me/api/tle/<id>`: fallback, JSON.
5. The embedded snapshot, if none of them answers.

Both live sources send `Access-Control-Allow-Origin: *`, which is the only reason a static page with
no backend can do this at all, and the way every visit goes where there is no cache API. (CelesTrak
emits the header only when the request carries an `Origin`, so a bare `curl` appears to show no CORS
support; a browser sees it.)

The first of those is new with the rebuild, and optional. `server/` is a small Elysia app
(`GET /api/health`, `/api/tle/:norad` and `/api/history/:norad`, with the types the two ends share
in `shared/`) that does what the page would otherwise do for itself: ask CelesTrak, then the
mirror, and judge what comes back with the same functions the page uses (`shared/tle.ts`). It
keeps the answer, so that N visitors cost CelesTrak one request, not N, and it computes nothing:
every number on the page is still made in the browser. An element set is served from memory for
three hours counted from the instant it was fetched, not the instant it was asked for, so passing
through the cache does not make a set look younger, and concurrent requests for one object share
one upstream call. A set older than the one already held, or with an epoch more than three days
ahead of the server's clock, is refused. CelesTrak's "No GP data found" is an answer and is kept
like one; a failure is never kept, and a set past its three hours is not served because a source
is down. The decay history is the same arrangement with a twelve-hour life.

For the mission planner it has one more route, `GET /api/horizons/:probe?t=<ms>`
(`server/routes/horizons.ts`): a spacecraft's state from JPL Horizons, about the Sun's centre in
ICRF, at the start of the hour `t` falls in. JPL asks that its APIs are not called from a web
page, and none of them sends CORS headers, so the planner never asks Horizons itself. The server
passes on no id but its own list's eight (`shared/probes.ts`: Juno, Europa Clipper, JUICE, Psyche,
Lucy, BepiColombo, Parker Solar Probe, New Horizons), and no instant outside 2000-2100. It asks
Horizons one question at a time, across every probe and client, with the User-Agent that names
the project. It keeps each answer for six hours, Horizons's "no ephemeris" (before a launch, past
the predicts) among them. A failure is never kept, as with the others.

`npm run dev` starts it beside Vite, which proxies `/api` to it; `npm run serve` starts it alone,
on 127.0.0.1:3001, and with `SERVE_STATIC=1` it serves `dist/` too, so that one process is the
whole site. Outside production it also serves its own OpenAPI documentation at `/api/docs`.
Nothing in the repository chooses a host for it: the deploy `vercel.json` describes is the
frontend alone, and there the page does what the old one did.

The page does not take the API's word for being the API. Only a reply that carries the header
`x-gt-api: 1` and whose body is the JSON the schema promises counts (`src/lib/net/api.ts`); a 404
page, the app shell, a captive portal, a rate limit, a timeout or a connection that failed is "no
API here", and the page goes straight on to CelesTrak and the mirror. Such a failure opens a
circuit breaker, which leaves the API alone for ten minutes and then probes it once more, so a
page with no API behind it costs one failed request per ten minutes and not one for every
spacecraft picked. The one failure that does not open it is the API answering as itself that its
own sources are down (502 or 504): the page goes direct for that object and asks the API about
the next. `VITE_API=off` at build time skips even the probe, and `VITE_API_BASE` points the page
at another origin. Under `?tle=embedded` nothing is asked, the API included, and nothing is asked
for an orbit you designed.

Five details that matter more than the fetch itself:

- **It only ever moves forward.** A mirror can legitimately serve an element set *older* than the
  embedded one. Epochs are compared and an older set is refused, since replacing a newer TLE with an
  older one in the name of freshness would be backwards.
- **It validates before believing.** A source that is up but has no such object answers **200**
  with an HTML error page. Line lengths and the NORAD ID on line 1 are checked against the
  requested object before anything is swapped in.
- **It says which set is on screen.** "Updated live from CelesTrak", "Confirmed current against…",
  or "No live source reachable, so the page shows the embedded snapshot." Failing without a word and letting the
  page imply the numbers are fresh is the one outcome worth engineering against.
- **The clock stays where you put it.** The window and span are unchanged, so a swap re-runs the
  analysis underneath the scrubber without throwing away the time you were looking at. Results are
  cached per NORAD ID in `localStorage` for three hours, so switching back and forth costs nothing.
- **It keeps checking.** This used to be one check per object per *session*, which is right for a
  visit and wrong for a console left running: the set on screen would age unnoticed past the point
  where its pass times were worth quoting. The check now re-arms on the same three-hour beat as the
  cache, so the retry lands exactly when the cached copy goes stale rather than being answered from
  the copy it is trying to refresh. It rides the 30 s timer the age readout already uses, so all but
  one call in 360 is a comparison rather than a request. Background tabs have their timers throttled
  hard (Chrome drops them to about once a minute and may suspend them outright), so returning to
  the tab also triggers a check. And the provenance line now says *when*: "confirmed current against
  CelesTrak · checked 2.4 h ago" reads differently from the same sentence with no time on it, which
  is the point.

The embedded catalogue remains the offline fallback and what the first answer is computed from, and
the other 2,157 objects in the 3D catalogue cloud are still drawn from it; they are context, not
analysis. To refresh that baseline, rebuild the catalogue and replace `data/catalogue.txt` (and
`data/catalogue.meta.json`) with it, together with `verification/fixtures/catalog.txt`, its independent
copy, which a unit test holds equal to it.

## OMM first, and Space-Track

A TLE is one way of writing an element set: two 69-character lines, with every value squeezed
into fixed columns. The same set can be written as an OMM, the CCSDS Orbit Mean-Elements Message,
which CelesTrak and Space-Track serve as JSON: one field a value, the epoch to the microsecond,
and room for a catalogue number past 99999, which the TLE's five columns cannot hold. The page
now asks for the OMM first and the lines second (L97):

- **The cache API asks Space-Track first, when it has an account.** `SPACETRACK_USER` and
  `SPACETRACK_PASS` (both or neither) give the server one; it logs in with them
  (`/ajaxauth/login`), keeps the session cookie, and asks `class/gp` for the object's newest
  OMM (`server/lib/spacetrack.ts`). A query refused for the session logs in once more and asks
  once more. A login that fails is not tried again for 30 minutes, so a wrong password cannot
  lock the account, and every request to Space-Track counts against a budget of 20 a minute and
  250 an hour (`RATE_SPACETRACK_PER_MIN`, `RATE_SPACETRACK_PER_HOUR`), under the limits
  Space-Track sets. The password never reaches the page, and the page never asks Space-Track:
  it sends no CORS headers, and the credentials are the server's. Without an account the server
  skips it.
- **Then CelesTrak's OMM, then the lines.** The server and the page both ask CelesTrak for
  `FORMAT=json` before `FORMAT=tle`; once an OMM has answered the lines are not asked for.
  CelesTrak's "No GP data found" is the same answer in either format. `OMM_FIRST=0` turns the
  server back to the lines alone (its own tests run that way, so the TLE path keeps its checks).
- **The OMM is the set; the lines are written from it.** `shared/omm.ts` reads an OMM, Space-Track's
  (every value a string) or CelesTrak's (numbers), and refuses one whose values a TLE's columns
  cannot hold, whose number is not the one asked for, or whose ephemeris type is not 0 (SGP4's own
  mean elements). It writes the two lines from it, the checksums recomputed, so the rest of the page
  (the elements table, the exports, the decay history's matching) reads a set as it always did.
  SGP4 itself is started from the OMM with `json2satrec` (`src/lib/core/propagator.ts`, a CHANGED
  line), the epoch rounded to the millisecond as `satellite.js` reads it. The page reads again every
  OMM the API sends and writes its lines itself, whatever lines came with it, and a stored one is
  read again before it is used. The two starts agree to within 50 m three hours after the epoch,
  for every seventh set in the catalogue (`tests/shared/omm.test.ts`): the epoch is good to
  0.864 ms in a TLE and 1 ms through `json2satrec`, a few metres at 8 km/s. The embedded catalogue and the gate stay on the
  lines, so no number the gate holds moves.
- **Numbers past 99999.** A link, the picker and the API take a number of up to six digits. A TLE
  writes 100000 to 339999 in the Alpha-5 form (`A0000` to `Z9999`, without I and O), which
  `shared/tle.ts` reads and `shared/omm.ts` writes; a number past 339999 cannot be written in a TLE
  at all and is refused.

The provenance line names which it was: "Updated live from Space-Track (OMM)", "…from CelesTrak
(OMM)", or "…from CelesTrak" when only the lines answered.

## Your own element set, in the picker

Under the picker's list, *Paste a TLE or OMM, or look up a NORAD number…* opens one field (its own
chunk, `AddSet.svelte`, made at the first press). It takes three things, and its button says which
it will do:

- **A TLE**, two lines or three with a name (Space-Track's `0 ` before the name dropped). Both
  checksums are checked, and the two lines must name the same object.
- **An OMM**, the JSON of one, or a list of them, from either source; the newest for its number is
  taken.
- **A NORAD number**, one to six digits, which is looked up as the page looks up any spacecraft:
  the cache API, then CelesTrak.

A pasted set for an object in the catalogue replaces that object's set for this visit; one for
any other object, and any number looked up that the catalogue does not hold, joins the list under
*Added this visit*, above the catalogue, and the count says "+ N added". Either way it is on screen
at once, and the live check (above) treats it as it treats any set: a pasted set is checked
against the sources in three hours, and the provenance line says until then "Pasted here as a
TLE, not from any source". A link to a number the catalogue does not hold (`?sat=148493`) looks
it up the same way when the page opens. Nothing pasted is saved: a reload is the catalogue again.
A paste is read in the browser (`src/lib/catalogue/addset.ts`), and is refused, with the reason,
when it is not one of the three; the exports say "pasted by the reader" of a set that came this
way.

## When the object is no longer there

The catalogue is a snapshot, and some of what it holds has since come down. SGP4 meets such an
object in one of two ways, and the page used to handle neither.

- **SGP4 refuses it.** Once the drag terms put the orbit inside the Earth, SGP4 returns error 6
  ("decayed") for every instant and there is nothing to analyse. By late September 2026 that is
  fourteen catalogue entries (COSMOS 2558, ODIN and DUCHIFAT 1 among them, all three recorded as
  re-entered in the CelesTrak SATCAT), plus STARLINK-2342, whose set SGP4 reads cleanly but refuses
  with error 1 from 11 August, two days after its epoch, once its drag terms have taken the mean
  eccentricity below SGP4's floor. Picking one threw after the picker had already moved: the
  masthead, passes and globe stayed on the previous spacecraft under a picker naming the new one,
  and every later change of span or window threw again. The new analysis is now computed before
  anything on screen is touched. If it cannot be, the picker, window and span go back to what is
  still on screen, and a note under the picker gives SGP4's reason: "ODIN not loaded: SGP4 cannot
  propagate it anywhere in this window (error 6: decayed)". A window SGP4 cannot fill is refused the
  same way, playback that runs into one stops at its edge, and a default spacecraft that has itself
  come down falls back to the next in the preference list rather than opening a blank page. To make
  the reason available at all, the propagator keeps SGP4's error code (`track.lastError`) where it
  used to flatten it to `null`; the success path, and the `r` and `v` it hands through, are
  untouched.
- **SGP4 propagates it anyway.** Short of that point it goes on producing positions at 40 km,
  then at 20, and the page quoted passes, naked-eye verdicts and Doppler for them. ICEYE-X34,
  re-entered 14 September, showed a mean altitude of 42.7 km. The analysis now records how low the
  propagation goes, over the window's own samples and the densely-sampled first revolution from
  its start, and whether SGP4 raised error 6 on the way. Below the ~120 km entry interface, or at
  any error 6, the answer block says so above the minutes-in-view figure, and neither export will
  write the passes: once they are a spreadsheet row or a phone alarm, the warning is no longer
  beside them. The revolution matters on its own account. CLUSTER II-FM8 has a 53 h period, so a
  24 h window can hold nothing but apogee arcs from an object whose perigee is underground.

**The picker marks what SGP4 has down now.** A row of the spacecraft picker whose element set SGP4
has down at the clock's instant when the list is opened reads *decayed now* beside its number, and
while one is in the list a line under it says what the mark is: "Decayed now: at the clock's instant
SGP4 has it below the 120 km entry interface, or refuses it as decayed (error 6), or its drag terms
have carried it past what they can model (after the set's epoch: refused with error 1 to 4, or put
above its own apogee). It is still listed; picking it asks SGP4 for its whole window." It is one
SGP4 sample per entry, at that instant, through the page's own propagator
(`src/lib/catalogue/decayed.ts`), on the lines a pick would analyse (the live set, where one was
taken). The instant is the clock's, not the wall clock's: a load puts the clock at the start of the
window it analyses, so moving the window (to a set's epoch with the Window popover's *Epoch*, say)
moves the marks with it, and while the clock runs at real time it is now. The mark takes nothing
away: the list still holds 2,158, and a marked row is picked as any other is (ODIN is then refused
with SGP4's reason, STARLINK-2342 with its error 1, and COSMOS 2558 on 14 September loads with its
re-entry note). At 2026-09-14 00:00 UTC it marks fourteen entries, ODIN, COSMOS 2558 and
STARLINK-2342 among them; at 00:00 UTC on 16 October, twenty-four.

The third way down is SGP4's own arithmetic. In its near-earth theory (periods under 225 minutes)
only the drag terms change the mean orbit's size and shape over time, and with a positive B* they
only shrink it after the epoch: the semi-major axis goes as a(1 − C1·t − …)², and the eccentricity
falls with t. Run far enough, the eccentricity falls through SGP4's floor and SGP4 refuses the set
(error 1, or 4), or the polynomial passes zero and the orbit grows again, to thousands of
kilometres. So for a near-earth set SGP4 read without complaint, with a positive B*, after its
epoch, a refusal with error 1 to 4, or a position more than 1 % over the set's own apogee radius, is
a decay and not an orbit; SGP4's short-period terms take such a set at most 0.16 % over its apogee
in this catalogue before the drag runs out. STARLINK-2342 is the first kind: SGP4 reads its set
(epoch 9 August) cleanly, has it under 120 km 16 hours later and refuses it with error 1 from 11
August. DUCHIFAT 1 is the second: refused with error 6 from late September, it is put at 2,690 km on
28 October and at 19,464 km on 1 November. Before a set's epoch (where SGP4 runs the drag backwards,
to a larger orbit), with a B* of zero or less, or in deep space (where the Sun and the Moon move the
eccentricity), an error 1 to 4 is not called a decay: the analysis names the reason.

None of this is the analysis's test, which samples the whole window and a revolution. An orbit whose
perigee SGP4 puts underground can be above 120 km at the instant asked, and a set long gone can, for
a while, sit between 120 km and its apogee as its drag polynomial passes back through the size it
had, so a row without the mark can still be refused, and the window's answer is the one that counts.
Long after a decay the runaway can even be analysed: on 1 November compute() loads DUCHIFAT 1 with
no re-entry note at a mean height of 22,562 km, which the mark there contradicts; that is the
analysis's, and older than the mark. The 2,158 propagations take a few tens of milliseconds. They
are a chunk of their own, asked for the first time the list opens and spread over the browser's idle
moments, so a visit that never opens the list does none of them, and the marks appear together once
every entry has been through. They are worked out again at the next opening when a live set has been
taken or given back since (the check after a pick can adopt one), or when the clock is more than an
hour from the instant they were worked out for. Under `?tle=embedded` nothing is marked, because
each window there opens at its own set's epoch and a mark for one instant could contradict a window
that loads. Nothing is stored and nothing is asked of any host. `verify-catalogue.js` opens the list
on a clock that starts on 14 September and checks every row it reads against the pinned satellite.js
run apart from the page, then again with the clock put at KNACKSAT-2's epoch; `axe.js` and
`verify-layout.js` look at the marked rows too.

The live refresh has three answers of its own that are not a fresher set:

- **A newer set SGP4 cannot propagate is refused.** A source can serve a later set for an object
  that has since come down, as the TLE API does for ICEYE-X34. Adopting it threw out of the reload
  with the entry already rewritten. The page now tries it, keeps the set that works if it fails,
  and says what the newer one showed.
- **CelesTrak's "No GP data found" is a withdrawal, not an outage.** CelesTrak answers for an
  object it no longer carries with a 404 and that text, and for something in this catalogue that
  nearly always means re-entry. It was treated as a failure and the mirror asked next, which,
  still serving the last set it had seen, turned CLUSTER II-FM8 (re-entered 1 September) into
  "Confirmed current". The page now says "CelesTrak has no current elements for this object; it
  may have re-entered", and does not ask the mirror.
- **The provenance line belongs to the spacecraft on screen.** It was one page-wide value that a
  change of spacecraft never reset, so it described whichever object had been checked last:
  GOES 18's embedded set read "Updated live from CelesTrak" because KNACKSAT-2's had been, and
  KNACKSAT-2's live set, revisited, read "No live source reachable" because GOES 18's check had
  failed. The result of each object's last check is now kept under its own NORAD number, and the
  line is read for the object on screen.

These objects stay in the embedded catalogue for now. Dropping them belongs to the next rebuild;
doing it by hand would change the catalogue count the regression gate compares.
`verification/suites/verify-catalogue.js` drives both SGP4 cases through the picker, the window and span
buttons, the transport and the export buttons, in a fixed window (which objects are decayed
depends on when you ask), and phases 6 to 8 of `verify-refresh.js` cover the three refresh answers.
On the rebuilt page it also types `iss zarya`, `ao91`, `007530` and `landsat 9` into the picker and
reads what it lists, and presses Enter on `oscar 7530`, which picks OSCAR 7 rather than opening the
planner. It types the other names, on a page of its own: the table not asked for at boot or when
the list opens; the table and its code, each held back 1.5 s, both asked for at once on the first
query, and until they come `fo29` saying neither that nothing matches nor offering the Plan row;
Enter at once on it waiting and then picking JAS 2; on fresh loads, Enter on a first `fo29` then
`iss` typed, and on a first `tango` then Escape, `/` and `zzqq nothing`, each doing nothing when
the table comes; `cube` with ArrowUp to the Plan row, which stays the active option when the six
rows of its other names come, and Enter then opening the planner; `rs44` (and `rs-44`, `RS 44`,
`RS-44`) listing BREEZE-KM R/B with *matches
RS-44* in plain text in its option; `ao7` listing OSCAR 7 before FUNCUBE 1; `so50` SAUDISAT 1C, and
Enter on it picking it; `iss` its seven rows as before, with no line; `o000`, `customs` and the
empty query as before; the table and its code asked for once each from the page's own origin,
nothing asked of any SatNOGS host, and nothing stored. It then works the watchlist's star: beside the
name on its row, reached by Tab from the name, its focus ring whole inside its own box, and pressed
with Space, nothing stored until then and `gt.watch` written at the press; the picker's *Watched* group on the
empty query, in the order starred, with the same 80 rows and notes and a query's order untouched;
a second tab that follows the first without a reload; nothing left stored once the last is off; no
star for an orbit of your own; and, with 50 watched, a 51st refused with the sentence under the bar.
The default's fallback is not in the suite: exercising it needs a doctored catalogue.
