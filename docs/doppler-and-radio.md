# Doppler, and where the frequency comes from

[Back to the README](../README.md#documentation)

Range rate is what the pass table was missing. It is taken in the **body-fixed frame**, because
that is the one frame where the ground station is at rest: the site is a constant vector there, so
the closing speed is a projection onto the line of sight and nothing more.

The trap is that the spacecraft's velocity in that frame is *not* the propagated velocity with its
axes turned. Turning the axes leaves the frame's own rotation unaccounted for, and the transport
term −ω × r is what carries the observer: **0.452 km/s at Bangkok**, which is 0.65 kHz
at 435 MHz. Small beside a spacecraft's 7.7 km/s, and far too large to drop from a figure quoted in
kHz. `omega` and `siteFixed` live on the body, so this stays a property of the central body rather
than another Earth assumption.

Checked against a numerical derivative of the range, which shares only the propagator: no frames,
no ω, no transport term. Worst disagreement **3.1 cm/s** over 401 samples of the day after the element set's epoch; dropping the transport
term breaks it by **0.439 km/s**, 14,000× larger, so the check demonstrably has teeth. The day matters: SGP4's velocity is not the exact derivative of its position, and the two part as a set ages (KNACKSAT-2's by 16 cm/s at 102 days).

## The floor that check runs into

The agreement cannot be improved by shrinking the step, and finding out why was the useful part.
The first threshold failed at 2.2e-4 km/s, which looked like a formula error. It was not: moving to
a 4th-order stencil made the agreement *worse*, and shrinking `h` made it worse still: 6e-4 km/s at
h = 0.0625 s, flipping sign as it went. That is quantisation, not truncation.

`satellite.js` carries time as a **Julian date**, about 2.46×10⁶ for these epochs, where a double's
ulp is **4.02×10⁻⁵ s**. At 7.66 km/s that quantises the propagated position at **0.308 m**, so a
differenced range carries ε/(2h) of noise however exact the propagation is:

| h | predicted ε/(2h) | observed |
|---|---|---|
| 0.5 s | 3.08e-4 km/s | 3.2e-4 |
| 1 s | 1.54e-4 | 1.1e-4 |
| 8 s | 1.93e-5 | 1.6e-5 |

`h` is chosen where that noise and the stencil's truncation balance, and the script says so rather
than leaving a tolerance that looks arbitrary.

## The frequency is the one thing that cannot be derived

`data/transmitters.json` (on the old page, `earth/transmitters.js`) is baked from **SatNOGS DB**'s
transmitter endpoint, the same anonymous source that supplies most of the embedded catalogue, so
this adds a field to a source already trusted rather than a new dependency. One request, not
2,158: the whole table is 3.9 MB unpaginated in about seven seconds, and asking per object would
be 2,158 requests for the same bytes. The table is a file of the page's own
(`assets/transmitters-<hash>.json`, the same bytes), fetched as soon as the first answer has been
computed, so the entry the page cannot start without does not carry it. It is fetched rather than
imported as a chunk because a browser keeps a failed `import()` for the life of the page: a table
lost on a dropped connection is asked for again when the next spacecraft is shown, and comes
(`src/lib/net/file.ts`; the box says *no published downlink* until it has).

Kept: **active** transmitters only, with a published downlink, deduplicated on frequency and mode,
at most four per object, and only for objects in the catalogue.

SatNOGS DB is a Libre Space Foundation project, and its data is published under the Creative
Commons Attribution-ShareAlike 4.0 licence ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
`data/transmitters.json` is an adaptation of it (cut down as above), so it carries the same
licence: whoever shares the file, or something made from it, must credit SatNOGS DB, link the
licence, say what was changed, and license it under CC BY-SA 4.0 too. So does
`data/transponders.json`, the uplink and transponder table (below), a second adaptation of the
same transmitter list. The same goes for the 1,437 of the 2,158 element sets in
`data/catalogue.txt` that came from SatNOGS DB's TLE endpoint (see [*Data provenance*](data-provenance.md#data-provenance); the other 721
are CelesTrak's), and for the picker's table of other names, `data/aliases.json` (below): the owner
decided that the database's licence reaches them as well. The page gives the credit in the footer's
last line, *Data: SatNOGS DB (element sets, transmitters, alternative names), CC BY-SA 4.0*, with a
link to each; its "transmitters" covers both adaptations of the transmitter list. The share-alike
reaches that data and what is made from it, not the project's own code, which is MIT (see
[*Licences*](../README.md#licences)).

| | |
|---|---|
| Transmitters | **2,037** on **1,213** objects |
| Coverage | 56.2 % of the catalogue |
| Dropped | 183 not active, 2 with no downlink, 194 duplicate or over cap |
| Bands | 685 S-band, 398 UHF 420–450, 76 VHF 144–148, 878 other |

The other 43.8 % have **no published downlink**, which is the normal case for the government and
commercial half of the catalogue. The panel says so instead of offering a plausible default to tune
to, and the box stays editable either way, since a station knows its own bird better than a database does.

KNACKSAT-2 comes back with 145.825 MHz FSK 9k6 (IARU coordinated, digipeater) and 400.630 MHz for
telemetry. Over its 68.1° pass at 18:12Z on 14 September, in the regression baseline's 72-hour
window, those give a swing of **6.77 kHz** and **18.59 kHz**.

```
node verification/tools/fetch-transmitters.js   # re-bake data/transmitters.json
```

## Other names, from the same database

The catalogue names an object as its element-set source does, and that is often not the name a
radio amateur knows it by. `data/aliases.json` holds the other names of **494** of the 2,158
spacecraft, **712** names in all: the name SatNOGS DB gives each, and its alternative names, where
a search of the catalogue's own name would not find them. AO-7 for OSCAR 7, SO-50 for SAUDISAT 1C,
FO-29 for JAS 2, PO-101 for DIWATA 2B, QO-100 for ES'HAIL 2, RS-44 and DOSAAF-85 for BREEZE-KM R/B,
call signs such as DP0BEE, and the names of launch objects the catalogue still calls OBJECT G or
OBJECT AY (MESAT-1, MO-122; ASRTU-1, AO-123). The picker matches a search against them after its own
rows (see [*Satellite*](assignment.md#satellite)).

It was baked on **16 October 2026** (13:16 UTC) from SatNOGS DB's satellite endpoint,
`db.satnogs.org/api/satellites/`, which is anonymous and answered with all 2,839 of its records in
one unpaginated request (`verification/tools/fetch-aliases.js`, which names the repository in its
User-Agent and would follow a paginated answer one page at a time). Kept: catalogue objects only, by
NORAD number, and of each one's names (the SatNOGS name, and the alternative names, split at commas
and semicolons) only those a search would miss. Both sides are stripped of everything but letters,
marks and digits, as the search strips them, and a name is dropped when it is the catalogue number
or is held in the catalogue's own name (ISS for ISS (ZARYA)), when it is a spelling of one already
kept, when it is not a name at all (an international designator or a date given as one, the
placeholders *Object A* and *Unknown Satellite*: 399 of them), when it is over 30 characters (an
acronym spelled out, *Television Infrared Observation Satellite-N* for TIROS N: 32), or when it is
another object's name in the catalogue. That last is where SatNOGS DB and the catalogue disagree on
which object is which: SatNOGS gives CBERS-4A to 44879, which the catalogue calls OBJECT A, while
the catalogue's CBERS 4A is 44883, and GRUS-1D to 47935, the catalogue's GRUS-1E (2 names; kept,
they would list a second spacecraft under a name that is another's). The file is 14.0 KB (14,021
bytes), 6.0 KB gzipped, keyed by the NORAD number without its leading zeros; it is a file of the
page's own (`assets/aliases-<hash>.json`) that the picker fetches the first time something is typed
into it, not at boot and not when the list opens, so a visit that never searches never loads it.
Fetched, not imported, for the same reason as the transmitter table: one that did not come is asked
for again at the next query typed. The code that searches it is a chunk (0.5 KB), asked for in the
same moment, so the two come in one round trip.
The page asks SatNOGS nothing: the names are a file of the page's own, so the table in [*Data and
privacy*](../README.md#data-and-privacy) is unchanged.

Like the transmitter table, it is an adaptation of SatNOGS DB's data, so it is under CC BY-SA 4.0
too, and the footer's line credits it with the transmitters and the catalogue's element sets:
*Data: SatNOGS DB (element sets, transmitters, alternative names), CC BY-SA 4.0*.

```
node verification/tools/fetch-aliases.js                    # re-bake data/aliases.json (one request)
node verification/tools/fetch-aliases.js --save <file>      # ...and keep the answer
node verification/tools/fetch-aliases.js --from <file>      # re-bake from a kept answer, no request
```

## Uplinks and transponders, from the same table

The downlink table above is for listening: it keeps no uplink, and at most four records an object,
lowest first. Working a spacecraft needs what it leaves out on purpose: the frequency the spacecraft
listens on, the edges of a linear transponder's passband, whether the passband inverts, the mode to
send in and the CTCSS tone a repeater wants. `data/transponders.json` holds them, from the same
SatNOGS DB transmitter records, adapted a second time. `data/transmitters.json` is not touched (the
same bytes, still 2,037 records on 1,213 objects, four at most), so the downlink box, its options and
the Doppler rows read from it are as they were.

It was baked from SatNOGS DB's transmitter endpoint, `db.satnogs.org/api/transmitters/`, which
answered on **17 October 2026** (05:01 UTC) with all 5,118 of its records in one unpaginated request.
That answer was kept, and the file is baked from it with `--from`, no further request
(`verification/tools/fetch-transponders.js`, which names the repository in its User-Agent and would
follow a paginated answer one page at a time, writing nothing if pages are still to come after 50 or
the pages hold other than the count they give). The two tables are a month apart (the downlink table
is of 14 September), and each carries its own date. Of the 5,118 records:

| step | records |
|---|---|
| of objects in the catalogue | 2,418 (2,700 are not) |
| active | 2,228 (190 are not) |
| with an uplink | 83 (2,145 have none) |
| ...and a downlink | 81 (CHUBUSAT 2 and 3 are uplink-only) |
| every edge in an amateur band | 72 (9 out) |
| a linear passband or a single-frequency pair | 71 (KOSEN-1 is neither) |
| exact duplicates | 0 |
| **kept** | **71 records on 47 objects** |

The bands are the amateur service's, in any ITU region (420–450 MHz, say), each leg inside one of
them, not the narrower amateur-satellite sub-bands: AO-7's Mode B uplink at 432.125 MHz is older than
those and would be lost. That drops what no amateur station is meant to transmit to: the S-band
TT&C links of two cubesats, NORSAT 2's maritime VDES link at 157/161 MHz, ORSTED's Radio B, a
laser retroreflector on LARES-2 filed at 40 GHz, and four links of two launch objects at 401 MHz
and in S-band. A **linear passband** is a `Transponder` record with a range on both legs of equal
width, which is what lets the transponder map one onto the other point for point; a **pair** has a
single frequency on each leg (an FM repeater, a digipeater, a transceiver). KOSEN-1's record, an HF
receive range of 21.125–21.150 MHz reporting on one UHF frequency, is neither, and is left out.
There is no cap per object, and records equal in everything the page works with (the four edges,
the invert flag, both modes, the tone) are kept once (none today).

**17 linear passbands on 9 objects**: AO-7 (OSCAR 7) Mode A, 145.850–145.950 MHz up to
29.400–29.500 MHz, filed twice for CW and SSB, and Mode B, 432.125–432.175 to 145.925–145.975 MHz,
inverting; FO-29 (JAS 2), 145.900–146.000 to 435.800–435.900 MHz, inverting, LSB up and USB down;
AO-73 (FUNCUBE 1), EO-79 (QB50P1), UKUBE 1, JO-97 (JY1SAT) and CAS-6 (OBJECT C), U/V and inverting;
RS-44 (BREEZE-KM R/B), 145.935–145.995 to 435.610–435.670 MHz, inverting; and QO-100 (ES'HAIL 2), the
geostationary narrowband transponder, in six segments from 2,400.005 to 2,400.495 MHz, each brought
down by the same 8,089.500 MHz. **54 pairs on 39 objects**: SO-50, the ISS's voice repeater
(145.990 to 437.800 MHz), AO-91, PO-101, IO-86, TAURUS-1, the nine TEVEL-2 cubesats, the Tiangong
core module's eight channels, ESEO's 23 cm uplink, and 18 records on 15 objects that send on the
frequency they hear, digipeaters most of them. The ISS's 145.800 MHz, which the downlink table's cap
leaves out, is here as the downlink of the crew's two FM channels (144.490 MHz up in Regions 2 and
3, 145.200 MHz in Region 1), from SatNOGS's own records. Some well-known transponders are not here:
XW-2A to F and CAS-4A and B are not in the catalogue, and XW-3 (CAS-9) is, but its transponder
record is inactive.

Three things SatNOGS DB files are corrected, and the tool says each one it corrects:

- **One invert flag a passband.** A transponder is one piece of hardware, so every record of an
  object on the same four edges must agree on whether it inverts. JO-97's do not: its CW record is
  filed non-inverting beside its inverting SSB record (LSB up, USB down) on the same 435.100–435.120
  to 145.855–145.875 MHz. Through the CW record, 435.105 MHz on board would come down on 145.860 MHz
  instead of 145.870 MHz, 10 kHz out. A record whose sidebands bear out its own flag settles it:
  one filed inverting with LSB up and USB down (or the other way) makes every record of the passband
  inverting (*invert reconciled*: JO-97's CW record), and one filed non-inverting with the same
  sideband up and down makes every record non-inverting. Where the flags disagree and no record
  settles them, or records settle them both ways, the passband is left out; and a record whose own
  sidebands contradict its own flag is no evidence, and is left out too (none today).
- **No FM on a linear passband.** SatNOGS files five of QO-100's six segments, the SSB-only and
  digimode ones among them, as FM, the one mode its band plan excludes. A passband relays whatever
  is put into it, so a linear record's FM is written as no mode, and the description (*SSB Only
  Transpoder*, as SatNOGS spells it) says what the segment is for.
- **Ranges in order.** A range filed high to low is sorted into ascending order before anything else
  (*range normalised*; none today), and its invert flag is kept as filed.

A tone is read from the description (*CTCSS 67.0 Hz*, *PL 88.5Hz*, *67.0 PL*) and kept only when it
is one of the 50 tones of EIA/TIA-603: 67.0 Hz on the ISS's voice repeater, SO-50, TAURUS-1 and
QMR-KWT 2, 88.5 Hz on IO-86's two records, none on AO-91 (*no CTCSS any longer*). SatNOGS's drift
figures (parts per billion, on AO-27 and SO-50) are not used, as the downlink box does not use them.

Each record is nine fields, `[ulLo, ulHi, dlLo, dlHi, inv, mode, upMode, tone, desc]`: the uplink and
downlink edges in whole hertz (a pair has each leg's two equal), 1 for an inverting passband (never
for a pair), SatNOGS's downlink mode, its uplink mode where it gives a different one, the tone (0 for
none) and the description cut to 44 characters. Each object lists its passbands first, then its
pairs, each by uplink. The file is 6.4 KB (6,521 bytes), 1.6 KB gzipped, keyed by the NORAD number
without its leading zeros. It is the table of the transponder calculator (*Working a transponder*,
below), which fetches it, as a file of the page's own (`assets/transponders-<hash>.json`, the same
bytes), the first time the calculator is opened, so no visit that does not open it fetches it. It is
fetched rather than imported as a chunk because a browser keeps a failed `import()` for the life of
the page: a chunk lost on a dropped connection could not be asked for again, and the calculator's
*Try again* would be a button that cannot work. The loader (`src/lib/data/transponders.ts`, with the
50 tones as `CTCSS_HZ`) builds the table from what it is handed and takes anything that is not the
table's shape as a failure. The page asks SatNOGS nothing, so the table in [*Data and privacy*](../README.md#data-and-privacy) is
unchanged.
`tests/lib/transponders-data.test.ts` holds the file to these rules record by record, checks the
birds above, feeds the tool's rules records of its own (a reversed range, JO-97's two flags, a
passband a non-inverting record settles, one shown both ways, a linear FM, a duplicate), and checks
that `data/transmitters.json` is the same bytes as before.

```
node verification/tools/fetch-transponders.js                  # re-bake data/transponders.json (one request)
node verification/tools/fetch-transponders.js --save <file>    # ...and keep the answer
node verification/tools/fetch-transponders.js --from <file>    # re-bake from a kept answer, no request
```

## Tuning while it is up

The rows above give the shift at three instants. Under the downlink box a line of its own
(`#doplive`) gives it at one instant, as the frequency to tune to: the downlink chosen in the box
as a receiver on the ground hears it, to the hertz, and how far that is from the published figure:
*Receive 145.827 627 MHz +2.627 kHz*. Type the frequency a spacecraft listens on into the
**Uplink** box beside it and a second figure says what to send on: *Transmit 145.897 372 MHz
−2.628 kHz*.

Both come from the range rate and nothing else (`src/lib/analysis/tune.ts`, which only calls the
engine, so the gate has nothing new to compare). Down is the engine's own first-order law,
f (1 − ṙ/c), the same call the Doppler rows make, so the line and the rows agree at AOS,
culmination and LOS. Up is f / (1 − ṙ/c). The spacecraft hears what the ground sends shifted by
that same law, so this is the frequency it brings to exactly f on board, and the round trip
closes. The usual first-order form, f (1 + ṙ/c), falls short of it by f (ṙ/c)²: at 7.5 km/s a
quarter of a hertz at 435 MHz and 1.5 Hz at 2.4 GHz, the size of the second-order terms
(relativistic among them) that a first-order law leaves out either way. The hertz digit is exact
arithmetic, not an exact orbit. Near culmination on a high pass the shift at 435 MHz moves by more
than 100 Hz a second, so an element set one second out along the track puts the figure that far
out too.

"Now" has to mean now. The line says **Tune now**, and is worked out for the wall clock, only
while the page's clock is running at real time within 5 s of it: the countdown's test, with
running added, because a paused clock stays within 5 s for five more seconds and a paused page is
not repainted. At any other instant (scrubbed, paused, sped up, or left behind while the tab was
hidden and the browser stopped the frame loop) it is worked out for the clock's instant and says
which, *Tune at sim time 10-14 19:57:53Z*, beside a **Go live** button that runs the clock at
real time from now, as the AR view does (a window that does not hold now is opened at it). The
button goes once the line is live; a press that had the focus leaves it on the caption, which now
says *Tune now*, so it does not fall to the page, and the next Tab goes on to the Uplink box. While
the spacecraft is under the 5° mask the passes are found with, the line adds *below the 5° mask*.
It is repainted on the clock's tick, ten times a second while the clock plays and never while it is
paused.

The uplink is held in memory for the spacecraft it was typed for: another spacecraft shows an empty
box, and a reload forgets it. It is not stored and not sent anywhere. A screen reader names the box
with its unit, *Uplink frequency in MHz*, as it names the downlink box beside it.

`verify-doppler.js` scrubs 30 % of the way into a pass, where the range rate is several km/s, and
works the line's figures out again from the test surface's range rate at the instant the line
names, with the law written out: for the downlink chosen from the table, for 437.100 MHz typed in,
and for a 145.900 MHz uplink, which must come back to 145.900 MHz on board. That a paused line
does no work cannot be read off its text, which would come out the same, so the suite counts it:
the test surface hands out the engine (`__gt.eng`), and while the clock stands still for 0.7 s the
line must not call its `stateAt` once, then must call it at once when the clock is moved a step;
the paused line must also stay on the clock's instant. It checks that after Go live, pressed with
Enter, the line says now, keeps the focus on its caption, is within a second of the wall clock, is
still right and moves with the clock; and that another spacecraft has an empty uplink box. The old
page has no such line, so with `GT_TARGET=legacy` the suite runs its range-rate checks and says
the line is not checked.

## Working a transponder

The line ends with **Uplink and transponders**, a disclosure. Opened, it lists the spacecraft's
records from the uplink and transponder table (*Uplinks and transponders, from the same table*,
above) and works out, for the one chosen, the frequency to send on and the one to listen on at the
line's instant: the caption above it, *Tune now* or *Tune at sim time ...* with its *Go live*,
speaks for these figures too. For FO-29 (JAS 2), receding at 3 km/s, sending on 145.950 000 MHz:
*Send on 145.950 000 MHz +1.460 kHz*, *Listen on 435.847 101 MHz −4.359 kHz*, and between them what
the spacecraft hears and sends, *On board 145.948 541 → 435.851 460 MHz*. The rows have words of
their own, not the line's *Transmit* and *Receive*, which sit just above for another frequency (the
downlink chosen in the box and an uplink typed there); nothing the calculator does changes either
box or the Doppler rows.

The arithmetic (`src/lib/analysis/transponder.ts`) follows the signal and uses the line's two laws
and nothing else. The spacecraft hears the ground the way the ground hears it, so the uplink on board
is fu = tx (1 − ṙ/c). The transponder maps what it hears onto what it sends: a linear passband point
for point, without inverting, fu + (dlLo − ulLo), or inverting, (ulLo + dlHi) − fu, so that the
uplink's low edge comes down on the downlink's high edge and USB comes down as LSB; a pair (an FM
repeater, a digipeater) sends on its one downlink whatever it hears in its channel. Then the
spacecraft's own offset is added, and the ground hears fd (1 − ṙ/c), the line's own law, so the
figure is the line's to the hertz for the same downlink at the same instant. Backwards, with
f / (1 − ṙ/c), it gives the frequency to send for a frequency held on the receiver, and the two
directions agree to a millihertz, at QO-100's 10 GHz too. Through a non-inverting passband the two
legs' shifts add, about −(fu + fd) ṙ/c; through an inverting one they partly cancel,
about −(fd − fu) ṙ/c, which is why V/U and U/V transponders invert: FO-29's net shift is that of
290 MHz, not 581. A QO-100 band plan filed as six records is measured as the one transponder it is
(the records that share the map, joined over gaps of up to 25 kHz, the guard round its middle
beacon), so a dial in its SSB segment is inside the passband whichever segment is chosen.

**Hold** says which figure stays where it is: **Send** (the transmitter; the receiver follows),
**Listen** (the receiver; the transmitter follows) or **On board** (the spot in the passband, both
ground frequencies following, so that a contact stays put, as computer-controlled stations work).
Choosing a record holds its lower-frequency leg, the one with the smaller shift (the 2 m side of
FO-29 and RS-44, the 2 m downlink of AO-73), at its centre, to the hertz. Changing the hold keeps
every figure where it is: the dial takes the newly held figure. The dial, **Held at**, is a text box
read to the hertz: a decimal comma is taken (the decimal keypad of a phone set to German, French or
Polish has no point), and what is not a frequency (*145.95.5*, *1e3*) leaves the figures as dashes
rather than a frequency you did not mean; what it reads is written back as 145.952000. It moves by
**±100 Hz** and **±1 kHz** with four buttons. Not with the arrow keys: in a text box those move the
caret, and the page's own arrow keys, which step the clock, never act in a field.

The On board row shows how far outside the passband the spacecraft hears you, when it does
(*0.459 kHz below*), and the line under it says so: **⚠ Outside the passband: the spacecraft hears
you below it, and relays nothing.** It is the spacecraft's view, not the dial's: a dial 1 kHz inside
RS-44's low edge is outside on board at 3 km/s receding. A frequency nowhere near the transponder
(FO-29's downlink typed as the frequency to send on, a common slip) gives no figure to follow and
says where the transponder works instead: *⚠ Not in this transponder's uplink, 145.900–146.000 MHz*.
Under it, the mode: *Send LSB, heard as USB* through an inverting passband, *Mode FM* for a
repeater, never FM for a linear passband (see the table's corrections); and the record's CTCSS tone,
*CTCSS tone 67.0 Hz*. The tone is a fact of the record, not a setting: the page drives no radio. The
last line says where the record comes from, *From SatNOGS DB, 2026-10-17 · Mode V/U Linear
Transponder*.

**The offset.** A transponder's oscillator puts its downlink a little off its published place, and
each spacecraft's own drift is what a station corrects by ear. Send, find yourself on the receiver,
type the frequency it shows into **Heard on** and press **Set offset**: the offset moves by how far
the downlink was from the one predicted, worked back on board, T(heard) − T(predicted). The
prediction is the one at the moment you start typing (the first character typed into the empty box),
not at the press seconds later: near culmination it moves by tens of hertz a second, and the stored
offset would carry that. So a figure typed is good for one press. The box is emptied by the press
that sets the offset, by **Reset**, and by another spacecraft, record, hold or held frequency (what
you heard was heard against what was set before), and a press on the empty box asks for a figure
rather than compare the old one with the prediction at the press. A figure the press refuses stays
in the box, against the prediction its typing took, until you put it right. The press works only
while the line says *Tune now* (you hear your own signal now, not at a scrubbed instant) and the
spacecraft hears you inside the passband (outside, it relays nothing to hear); at other times the
button says it cannot be pressed (it stays focusable, and the hint under it says when it can) and a
press says why. A figure more than 50 kHz from the one predicted is refused, with the reason (*That
is 739.860 MHz from the predicted figure: type the frequency your receiver shows for the
spacecraft's downlink*): it is another frequency, a slip, or an LNB's intermediate frequency, and an
LNB's own error belongs in the receiver's setting. So is one that would put the offset beyond 50
kHz. Nothing is clamped, so what is kept is what was heard. **Reset** takes it back to nought. The
offset is per spacecraft: AO-7's Modes A and B share one, though they are two transponders with
oscillators of their own, so set it again after changing mode. It is kept in this browser under
`gt.xpdr`, `{"<NORAD number>": hertz}`, written only by those two presses (a browser that refuses
storage keeps it for the visit and the press says so); another tab follows a change at once, and
*Forget what this page stored* removes it with the rest.

The calculator is a chunk of its own (`xpdr`: the panel, its store, its words and its arithmetic),
asked for the first time the disclosure is opened and rendered in it, and its table a file of its
own, fetched then; the entry carries the disclosure and its one line of words. A table that did not
come is said, with **Try again** (its line goes as the table is asked for again, and a press from
the keyboard leaves the focus on the disclosure's summary, not on the page). A calculator chunk that
did not come leaves the disclosure empty, and the browser keeps that failure for the life of the
page, so a reload is what asks again. The panel works only while open, and asks the engine for
nothing: its figures are for the line's instant and from the range rate the line has already worked
out there, so paused, choosing and nudging are arithmetic on that one figure, and shut it does
nothing at all. An orbit of your own has no records, even when its pasted element set carries a real
NORAD number: it is not that spacecraft. The words are in `src/lib/text/transponder.ts`.

`verify-doppler.js` checks it after the line: neither chunk nor table asked for before the first
opening, and each once at it; the ISS's voice repeater (send T(145.990 MHz), listen R(437.800 MHz),
FM with its 67.0 Hz tone, nothing to hold) and FO-29 at a scrubbed instant, worked out again from
the test surface's range rate with the map written out; the record list saying the record the
figures are for when OSCAR 7's Mode B has been picked in it, the ISS shown, and OSCAR 7 shown again
(a picked option no longer follows its `selected` attribute, so the list is set by its index, as the
downlink list is); the nudges (+1 kHz twice moves the receive figure down by 2 kHz (1 − ṙ/c)²), the
three holds, *145,952*, a frequency outside the passband (the amount to the hertz) and one far from
it; that no box or row golden reads moves; that the arrows in the dial and Space on the summary
leave the clock alone; Set offset refused while scrubbed, set live from 300 Hz above the receive
figure against the snapshot the panel exposes (`data-pred`, `data-pred-ms`), the box emptied by that
press and by a nudge so that a second press asks for a figure, refused 60 kHz out and refused again
against the same snapshot until put right, a new snapshot in the box of a disclosure shut and opened
again, kept only on the press, still there after a reload, and reset; a table refused once and
fetched by Try again pressed from the keyboard, which leaves the focus on the summary; no state
asked of the engine while paused (a nudge and two changes of hold included) and one a tick, the
line's, open or shut; no request to SatNOGS; and a calculator chunk refused, which leaves the
summary working and no page error. `axe.js` scans it open on FO-29, with a frequency outside the
passband and on the ISS's repeater; `verify-layout.js` lays it out open on QO-100, whose options are
the longest, at every size.
