# Exports, links and embeds

[Back to the README](../README.md#documentation)

## The words in a link

The address carries the spacecraft (`sat=`, its NORAD number), the window (`span=`, 6, 12, 24, 72 or 168 hours), the place (`site=`, a
latitude and a longitude) and the tab (`tab=`, `globe` or `map`). `tle=embedded` opens the assignment snapshot.

The globe's view travels in the link too, as the page writes it while you change it (L96): `layers=` the Layers panel's switches that
are on (`earth`, `catalogue`, `pin`, `footprint`, `frame`, `elements`, `constellations`, `borders` (L114); `layers=` alone is every one off), `trail=`
`30m`, `orbit`, `6h` or `24h`, `cam=` `free`, `site`, `close`, `onboard` or `pov`, `surface=` a surface's key and `colour=` `orbit`,
`type` or `purpose`. What the page opens with is left out, so a plain page keeps a plain address, and a linked surface or colouring is
taken for that visit without being saved over your own. `also=`, one word a NORAD number (`also=48274&also=20580`), names the spacecraft drawn with the one on screen (L104).

## Embed it in another page

**Embed**, beside the spacecraft's name and its star in the page's header (on a phone an icon beside Plan), makes the code for an `<iframe>` that shows one spacecraft on the globe or the map
in another page (L102): choose the picture, what is shown with it (the name, the clock, the key, the position and the look, and for KNACKSAT-2 the logos of KMUTNB and INSTED), what the
reader may change (the view, the close-up's card, the layers, globe or map, full screen, zoom, each on its own), what is drawn, the trail, the camera and, for the close-up, how the model flies and how fast it turns, the surface,
the theme, the clock's speed and the size, with a live preview, then copy it: `embed.html`, the console's link words and four of its own:

| Word | Means |
|---|---|
| `ui=` | what is shown around the picture, `name`, `clock`, `key`, `readouts`, `logos` (KNACKSAT-2's makers' logos over the globe, offered for it alone), and what the reader may change, each on its own: `views` (the camera), `card` (the close-up's card), `layers`, `tabs` (globe or map), `full` (full screen), `zoom` (+ and − on the globe) (absent: `name,clock,key,logos`, while the builder starts with `full,zoom` as well; `ui=` alone: the picture and the slim bar that links to the whole console) |
| `theme=` | `light` or `dark` (absent: the reader's system) |
| `speed=` | the clock, 1 to 3600 times real time (absent: real time) |
| `place=`, `zone=` | the observer's name and IANA time zone, with `site=` |

```html
<iframe src="https://sattrackslop.vercel.app/embed.html?sat=25544&amp;layers=earth,pin&amp;trail=orbit"
        title="ISS (ZARYA) on the globe, Ground Track Console" style="width:100%;aspect-ratio:16/9;border:0"
        loading="lazy" allow="fullscreen" allowfullscreen></iframe>
```

An embed keeps nothing in the reader's browser and reads nothing the reader saved on the console, so it opens on what its author
chose. Without `views` the wheel scrolls the page around it, and a pinch, a held <kbd>Ctrl</kbd> or the + and − buttons (`zoom`) zoom the globe. With the Close-up or the Onboard camera, `point=` (`sun`, `stars`), `face=` (`back`, `top`, `bottom`, `left`, `right`), `turn=` (yaw, pitch and roll, degrees) and `spin=` (the rotation speed about the model's own X, Y and Z, degrees a second; `spin=0,0,0` none) say how the model flies, which an embed without its card leaves its reader no way to change. The spacecraft drawn with the one on screen go into the embed too, as `also=` right after `sat=`, each kept or left out in the builder.

## Taking the answer away

Two formats, because they answer different questions. The **CSV** is the whole pass table at full
precision (AOS and LOS as RFC 3339, duration, elevations, azimuths, range, range rate, Doppler,
and the naked-eye verdict with the magnitude estimate behind it), for anything that wants to
compute with it. The **calendar** is for turning up: one `VEVENT` per pass with a 10-minute alarm,
titled with the spacecraft, its peak elevation and where to look, so a phone says
"KNACKSAT-2 — 68° NE" rather than nothing at all (its 18:12Z pass on 14 September, in the
regression baseline's 72-hour window).

Both are built in the page and handed over as a Blob, so nothing is sent anywhere and no server is
needed to make them; the code that writes them is a chunk of its own, fetched at the first press.

**One pass on its own.** Under the selected pass's facts in the rail, *Add this pass to your
calendar* (`#exp-pass`) writes that pass by itself. It is the same calendar writer, handed the
analysis with that one pass in it and nothing else changed (a shallow copy, so the analysis on screen
is not touched), so the file is the whole window's calendar cut down to that pass's event: the same
summary, description and 10-minute alarm, and the same `UID`, which is the spacecraft's number and
the AOS instant in milliseconds, so a calendar that takes both files, written from the same analysis
on screen, holds the pass once. Written from another analysis it may not: the AOS is narrowed to
the millisecond by halving one step of a scan that starts at the window's opening, so after a
reload or with the window moved the same pass can come out a millisecond apart, under another `UID`,
and a calendar given both files shows it twice (the `UID` is the verbatim writer's). It is named for the
spacecraft and the pass's AOS in UTC, `sattrack-knacksat-2-pass-20260914T181233Z.ics`, so two passes
saved one after the other are two files. On a phone or a tablet (a coarse pointer, the AR view's own
test) the file goes to the share sheet when the browser says its sheet takes it (`navigator.canShare`
with the file), so that a calendar app can be picked from it; anywhere else, and where the sheet does
not take a calendar file, it is a download, as Snap's picture is (`src/lib/share.ts`, the AR view's
helper moved where both can use it). A closed sheet is a cancel and says nothing; otherwise a line
beside the button says which pass was written and the file's name, or that it was shared. The
button takes one press at a time, as Snap does: it is disabled until the press is done (the focus
comes back to it), because a second share sheet asked for while one is up is refused, and the
refused file would be downloaded beside the sheet. iOS Safari
keeps a downloaded `.ics` in Files until it is opened, and Google Calendar for Android imports none,
which is why a phone is offered the sheet first. An object SGP4 takes below the entry interface is
refused as the full export refuses it. The button comes with the page; what it runs is the
export's chunk and a small one of its own, fetched at the first press.

A pass cut by the window edge is flagged in both, because its AOS or LOS is where the analysis
stopped and the files otherwise present it as a horizon crossing. The CSV's `aos_clipped` and
`los_clipped` are `true` or `false`, appended after every column that was already there, so each
one a reader finds by name or by position stays where it was; `est_magnitude` went on after
them for the same reason. The calendar event carries `X-GT-CLIPPED`, is marked window-clipped in
its summary, says in its description which end is the window's, and its alarm no longer announces
the window's opening as an AOS.

The CSV also says what it was computed from, which it did not. The element set is replaced as soon
as a newer one is published and the window opens at the reader's clock, so two exports an hour apart
differ, and neither could be reproduced or cited: the filename carried the date and nothing else.
Eight columns now close every row (`tle_epoch_utc`, `tle_line1`, `tle_line2`, `tle_source`,
`window_start_utc`, `window_span_h`, `mask_deg` and `site_alt_km`), with the same values on each,
since a header block would break CSV readers and a value on every row survives sorting and
filtering. `tle_source` is `embedded`, for the snapshot built into the page, with the source that
last confirmed it current if one has, or the source a newer set was fetched from and when. When the
last check found no current set at CelesTrak, or a newer one SGP4 cannot propagate (in practice an
object that has come down), that is appended with its time, as the page says it under the element
set. The site is already in `site`, `site_lat_deg` and `site_lon_deg`.
`verification/suites/verify-export.js` moves the observer away, applies the site from those columns and
`site_alt_km`, hands the two lines and the window from the file back to the propagator, and gets
the same passes: AOS, LOS and peak elevation.

`spacecraft` is the spacecraft's illumination at mid-pass (`sun`, `penumbra` or `umbra`), the value
the calendar description prints as "spacecraft sun". It keeps its short name because columns are
found by name.

Parsing them back, rather than looking at them, found two bugs that look identical to correct
output on screen:

- **`iso()` formats for a reader**: a space instead of a `T`, and a `Z` already on the end.
  Appending another gave `...33ZZ`, which `Date.parse` answers with `NaN`. Every timestamp in both
  files was unparseable.
- **RFC 5545 folds at 75 *octets*, not characters.** The summary carries an em dash: one JavaScript
  character, three UTF-8 bytes. Folding on `.length` let a 74-character line out of the door at 76
  octets, and Google Calendar and Outlook reject an over-long line outright rather than wrapping
  it. The fold iterates by code point now, which also keeps surrogate pairs whole.

`verification/suites/verify-export.js` drives the real buttons, intercepts the download, and re-parses the
result: a strict quoted-field CSV parser checking the column count on every row, and an unfolder
checking every line's octet length, the event count, the UTC stamps and the ordering.

Nothing in the catalogue contains a comma, so CSV quoting was never reached by accident. The site
name is typed by a user though, and `Bangkok, "KMUTNB" site` is the obvious thing to type, so the
check sets exactly that and confirms the field round-trips with doubled quotes rather than shifting
every column after it.

## Embedding a view in another page

The console's link (the spacecraft, the window, the site and the tab, and since L96 the globe's view) already carried everything a
second reader needed to see what the first saw. An embed (L102) is that link, opened in a page that is only the picture: `embed.html`,
the console's own stores, globe and map, filling the frame, with none of the bar, the answer panel, the transport or the report. The
**Embed** button, in the page's header beside the spacecraft's name and the watchlist's star (on a phone, whose line of ids has no room for another target, the icon alone beside Plan; it was beside Layers on the globe and on the flat map until 2026-12-19), opens the builder on the stage's tab as it is (`src/components/share/EmbedBuilder.svelte`, a chunk
of its own fetched at the first press), which starts from the view on screen and lets the embed's author choose:

- the picture (the globe or the map) and what is shown with it: the spacecraft's name, the clock, the key, the logos of KNACKSAT-2's makers, KMUTNB and INSTED (offered for it alone, and shown unless taken out), and the position and the look
  from the observer; and what the reader may change, each on its own: the view (the camera row; with it a dot can be pressed to load
  it), the close-up's card (its spin rates and *How it flies…*), the layers (the Layers panel, on the globe and the map), the picture (Globe and Map as tabs), full screen and zoom (+ and − at the globe's right edge), the last two ticked when the builder opens;
- what is drawn (the Layers panel's switches), the trail, the camera, the surface and the catalogue's colouring, in the link's own words; and, with the Close-up or the Onboard camera, how the spacecraft's model flies (*How it flies*: along the track, toward the Sun or fixed among the stars, the face it leads with, yaw, pitch and roll, and its rotation speed about each of its own axes), all that the close-up's card and its panel set on the console, since the reader of an embed without the card can set none of it; it starts from how the model flies on screen;
- the observer: the one on screen, named, with its time zone, the page's own, or another place, found by its name (Open-Meteo's search, the observer's own, copied into `src/lib/embed/place.ts`, since `lib/places` is the entry's) or typed in as a latitude and a longitude, and named as the author likes (24 characters; with no name, "Linked site"); a position this device gave is never put in the code,
  as the console never puts it in its address (the builder says so, and offers another place; it carries no height, as the console's link carries none);
- the theme, the clock's speed (1 to 3600 times real time) and the frame's size (the width of its column at a ratio, or fixed).

A preview beside the choices is the embed page itself, in a frame, reloaded a moment after the last change. Under it is the code: an
`<iframe>` with the address, a title for screen readers (`ISS (ZARYA) on the globe, Ground Track Console`), the size, no border,
`loading="lazy"` and full screen allowed, its attributes escaped. *Copy code* and *Copy link* put either on the clipboard (a browser that
refuses has the code selected instead), and *Open in a new tab* opens the embed alone.

The address (`src/lib/embed/link.ts`) is the console's link plus words of its own, each written only when it is not what the embed
opens with and read only when it is one of its values (and for the model, beside these: `point=` `sun` or `stars`; `face=` `back`, `top`, `bottom`, `left` or `right`, words since a `+` in a query is a space; `turn=` yaw, pitch and roll, -180 to 180 degrees; `spin=` the three rates, -90 to 90 degrees a second, absent the model's own and `0,0,0` none):

| Word | Values | Absent |
|---|---|---|
| `ui=` | `name`, `clock`, `key`, `readouts`, `logos`, then the reader's `views`, `card`, `layers`, `tabs`, `full`, `zoom`, in that order | `name,clock,key,logos` (`ui=` alone: none); the builder starts from `name,clock,key,logos,full,zoom` |
| `theme=` | `light`, `dark` | the reader's system |
| `speed=` | 1 to 3600 | 1, real time |
| `place=`, `zone=` | a name of up to 24 characters (the console's own limit), an IANA zone | "Linked site", the nearest hour |

The embed page is a build of its own, `vite.embed.config.ts`, run after the console's and the mission planner's (`npm run build:site`),
for the planner's reason: a second input to the console's build would re-cut the console's chunks, which must stay what they are. It
writes `dist/embed.html` and `dist/embed/assets/` only, and the console's `dist/index.html` and `dist/assets/` are byte-identical with and
without it. Its scripts are its own (its chunks import one another by relative paths), but every picture, font and data file it uses is
the console's: an asset the console's build already wrote, with the same hashed name and so the same bytes, is addressed at `/assets/`
and not written again. The embed adds 1.3 MB of scripts to the site and no copy of the globe's maps, and a reader who has seen the
console has those cached. The Doppler panel's store is stubbed in that build (`src/embed/doppler-none.ts`), since the embed has no
panel to tune, so an embed never fetches the transmitter table (21 kB gzipped); a map alone never fetches the 3D scene.

**It keeps nothing.** The console's stores read the reader's saved choices as they start (the observer, the surface, the colouring, the
tab, the theme, the cached element sets) and write a choice back when one is made. An embed is somebody else's page showing what its
author chose: it must open on that, not on what this reader saved, and a press inside it must not change what the console opens on next
time; an embed on the console's own origin, the builder's preview among them, would otherwise share its storage. So `src/embed/memory.ts`,
imported first, gives the page a `localStorage` of its own in memory before any store is evaluated. Its theme is set in its `<head>`
from `theme=` or the system, never from the console's saved one. How the model flies reaches the close-up the same way: `src/embed/flight.ts`, imported next, writes the address's flight into that storage as the reader's setting for the model (`gt.attitude`), before the close-up's chunk is ever fetched, so the craft is put up flying it.

**It sits in somebody's page.** Without `views`, the wheel over the globe scrolls the page around the frame, as it would over a
picture, and a pinch, a held <kbd>Ctrl</kbd> or, with `zoom`, the + and − buttons zoom the globe (L105: a press is two of the wheel's notches, so each camera zooms as it does for the wheel, and the buttons sit in the globe's own box, so they are there in full screen; Onboard's lens is fixed, and with it they are hidden); with `views` the wheel is the globe's, as on the console. The console lays the
globe's controls along its foot under 720 px, where the key is, so a narrow frame with any of the reader's controls has no key, as a
phone's has none; without them a key asked for shows in a narrow frame too. The map's clock, which the console shows only in full
screen, is said under the map. A slim bar under the picture always links to the whole console on the same spacecraft, site and view
(the embed's address less its own words), in a new tab. Without `card` the close-up's card is not shown, and with it the card has no model's description; a credit the model's licence asks for (Tiangong's, CC BY 4.0) is in the slim bar instead, while the close-up shows the model (`EMBED_CREDITS`, held to the card's); *Your model…* is never offered, since a reader's model is kept in IndexedDB and an embed keeps nothing.

**In a small frame** what does not fit goes, in this order: the readouts (under 320 px tall; under 240 where the frame is 720 px wide
or more), the camera row (under 320 px wide or about 180 tall; 240 tall under a finger), the logos, the drag hint and the map's key
(under 240 tall), and the clock last (under 200). The picture, full screen, + and −, *Layers*, the tabs and the link to the console
stay down to 200 × 150, and full screen has room for the rest. Under 720 px wide, with any control, + and − lie side by side at the
left of the foot, across from *Full screen* and *Layers*. The note that suggests a lighter surface on a slow device (L98) is the
console's alone: an embed's author chooses the surface, and an answer kept nowhere would bring the note back at every visit.

**Deploying it.** `vercel.json` gives `/embed.html` a report-only policy of its own whose `frame-ancestors` is `*` (the console's and
the planner's are `'self'`), naming its own inline script by hash, and `/embed/assets/` the immutable cache the console's assets have;
`npm run check:csp` holds each page's policy to its script and its framing.

Checked by `tests/lib/embed-link.test.ts` (the builder's lists equal to the console's link's and the close-up's, its reader of `gt.attitude` equal to the close-up's, how the model flies written and read back, every address it writes read back by the
console's own `readUrl` and `readView`, the iframe's escaping, the console link), `tests/build/bundle.test.ts` (the header's button's two words in
the entry and the builder's out of it, one `EmbedBuilder` chunk, which imports nothing of the close-up's chunks, the embed's files: scripts only, every shared asset present, no
transmitter table, nothing of the test surface) and `check-deps` (the embed page is a layer of its own, `eapp`, which nothing of the
console or the planner may import).

And in a browser by `verify-embed.js` (88 checks), as another site's reader meets it. A host page is served from `localhost` and the
build from `127.0.0.1`, so the frame is cross-origin, and nothing in it is reached by a test surface:
- the code copied from the console's own builder, pasted into the host, for the globe and for the map: each draws, with its name, clock
  and key, and the map never fetches the globe's scene;
- each word of `ui=` alone shows its own part and no other; the theme, the speed, the place and its zone, the layers, the close-up
  with its card and how the model flies, Tiangong's credit, the onboard camera, `also=`, the tabs, and an address of nonsense;
- the wheel over the globe scrolls the host's page, and + and − zoom; with the view offered the wheel is the globe's;
- after a visit that pressed things the frame's real storage is empty, and on the console's own origin the preview neither reads nor
  writes what the reader saved;
- at nine sizes from 200 × 150, in five looks, one of them under a finger, nothing scrolls sideways, every control shown is inside,
  uncovered and apart, no line of text runs into another, and what a small frame keeps is there.

The entry the console starts with grows by 285 bytes gzipped, to 91.91 KB of its 92 KB budget.
