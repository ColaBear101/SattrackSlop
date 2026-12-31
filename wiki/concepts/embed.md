---
type: concept
title: "The embed: one spacecraft in another page"
tags: [earth-console, globe, architecture, data]
sources: [readme-moon-data-and-radio, sattrackslop-readme, changes-from-legacy, claude-md-project-instructions]
created: 2026-12-18
updated: 2026-12-31
---

# The embed: one spacecraft in another page

**The embed** (ledger row L102, CHANGES-FROM-LEGACY.md#L157) is `embed.html`, a third page beside the console and the [[mission-planner]] that shows one spacecraft on the console's globe or flat map, filling an `<iframe>` in somebody else's page (docs/exports-links-and-embeds.md#L16-L21). It is the console's link opened in a page that is only the picture: the console's own stores, globe and map, without the bar, the answer panel, the transport or the report (docs/exports-links-and-embeds.md#L126-L129). The person who embeds it chooses what it shows, and which of the view, the layers, the picture (globe or map), full screen and zoom the reader may change, each on its own; the builder starts with full screen and zoom ticked (L105, CHANGES-FROM-LEGACY.md#L160).

## The builder

**Embed**, in the page's header beside the spacecraft's name and the watchlist's star (on a phone the `<>` icon alone beside Plan, since the line of ids has no room for a target 8 px clear of the star; until 2026-12-19 it was beside Layers on the globe and on the flat map), opens the builder on the stage's tab as it is, `src/components/share/EmbedBuilder.svelte`, a modal dialog in a chunk of its own (`EmbedBuilder`) fetched at the first press (docs/exports-links-and-embeds.md#L129-L130). It starts from the view on screen and offers (docs/exports-links-and-embeds.md#L132-L138):

- the picture, globe or map, and what is shown with it: the name, the clock, the key, the position and the look from the observer, and for KNACKSAT-2 alone its makers' logos, KMUTNB's and INSTED's, shown unless taken out (`logos`);
- what the reader may change, each on its own: the view (the globe's camera row; with it a dot can be pressed to load it), the close-up's card (its spin rates and *How it flies…*; without it no card is shown; with it, no model's description), the layers (the Layers panel, on the globe and the map), the picture (Globe and Map as tabs), full screen and zoom (+ and − at the globe's right edge), the last two ticked when the builder opens (L105; docs/exports-links-and-embeds.md#L134);
- what is drawn (the Layers switches), the trail, the camera, the surface and the catalogue's colouring, in the words of the console's own link (L96; see [[globe-scene]], [[catalogue-colouring]], [[realistic-globe]]);
- with the Close-up or the Onboard camera, how the spacecraft's model flies: along the track, toward the Sun or fixed among the stars, the face it leads with, yaw, pitch and roll, and its rotation speed about each of its own axes ([[spacecraft-attitude]]). This is all that the close-up's card and its panel set on the console, which the reader of an embed without the card cannot; it starts from how the model flies on screen (docs/exports-links-and-embeds.md#L135);
- the observer: the one on screen, with its name and time zone, the page's own, or another place, found by its name or typed in as a latitude and a longitude and named as the author likes (24 characters; with none the embed says "Linked site"). The search is Open-Meteo's, the observer chip's own, copied into `src/lib/embed/place.ts` because `lib/places` is the entry's and a lazy chunk imports nothing from the entry ([[lazy-chunks-and-entry-budget]]); a place carries no height, since the console's link carries none. Text with a grid square's shape is sent to nobody (row L119, CHANGES-FROM-LEGACY.md#L174). A position the device gave is never written into the code, as the console never writes it into its address (docs/exports-links-and-embeds.md#L136-L137; [[observer-value]]);
- the theme, the clock's speed (1 to 3600 times real time) and the frame's size (the column's width at a ratio, or fixed);
- *Other spacecraft*: the ones drawn with it on the console (L104, `also=`), each kept or left out, its swatch the colour the embed draws it in; they are written right after `sat=`, the embed draws them with the console's own store, their names not pressable, and the link to the whole console keeps them (docs/globe-and-page.md#L192-L193, CHANGES-FROM-LEGACY.md#L159; [[spacecraft-shown-together]]).

A preview beside the choices is the embed page itself in a frame, reloaded a moment after the last change; under it the `<iframe>` code, with a title for screen readers, `loading="lazy"`, full screen allowed and its attributes escaped, and *Copy code*, *Copy link* and *Open in a new tab* (docs/exports-links-and-embeds.md#L140-L143). An orbit of the reader's own has no NORAD number and is not embedded; the builder says so (CHANGES-FROM-LEGACY.md#L157).

The builder is handed the `app` and `globe` stores as props, as the close-up is handed them in `attach()`, so the chunk imports nothing from the entry (CLAUDE.md#L17; see [[lazy-chunks-and-entry-budget]]). The button's two words are the entry's (`lib/text/embed-open.ts`); the rest are in `lib/text/embed.ts` (CLAUDE.md#L17).

## The address

`src/lib/embed/link.ts` writes the console's link plus four words of its own, each written only when it differs from what the embed opens with and read only when it is one of its values (docs/exports-links-and-embeds.md#L145-L153):

| Word | Values | Absent |
|---|---|---|
| `ui=` | `name`, `clock`, `key`, `readouts`, `logos`, then the reader's `views`, `card`, `layers`, `tabs`, `full`, `zoom` | `name,clock,key,logos` (`ui=` alone: none); the builder starts from `name,clock,key,logos,full,zoom` |
| `theme=` | `light`, `dark` | the reader's system |
| `speed=` | 1 to 3600 | real time |
| `place=`, `zone=` | a name of up to 24 characters, an IANA zone (with `site=`) | "Linked site", the nearest hour |
| `point=` | `sun`, `stars` | along the track |
| `face=` | `back`, `top`, `bottom`, `left`, `right` (words: a `+` in a query is a space) | the front |
| `turn=` | yaw, pitch and roll, -180 to 180 degrees | none |
| `spin=` | the rates about the model's own X, Y and Z, -90 to 90 degrees a second | the model's own (`0,0,0`: none) |

Every other word (`sat=`, `span=`, `site=`, `tab=`, `layers=`, `trail=`, `cam=`, `surface=`, `colour=`) is the console's, read by its own `readUrl` and `readView`. A slim bar under the picture always links to the whole console on the same spacecraft, site and view, the embed's address less its own words (docs/exports-links-and-embeds.md#L175-L176).

## Its own build

The page is a build of its own, `vite.embed.config.ts`, run after the console's and the planner's in `npm run build:site`, for the planner's reason: a second input to the console's build would re-cut the console's chunks (docs/exports-links-and-embeds.md#L155-L158; CLAUDE.md#L17). It writes only `dist/embed.html` and `dist/embed/assets/`, and the console's `dist/index.html` and `dist/assets/` are byte-identical with and without it. Its scripts are its own, but every picture, font and data file is the console's: an asset the console's build already wrote is addressed at `/assets/` (`renderBuiltUrl`) and not written again, so the embed adds 1.3 MB of scripts and no copy of the globe's maps (docs/exports-links-and-embeds.md#L158-L161). Its Doppler store is a stub (`src/embed/doppler-none.ts`, put in place by a resolve alias), since it has no Doppler panel, so it never fetches the transmitter table; a map alone never fetches the 3D scene (docs/exports-links-and-embeds.md#L161-L162). See [[doppler-and-transmitters]].

## It keeps nothing

The console's stores read the reader's saved choices as they start and write a choice back when one is made. An embed is somebody else's page and must open on what its author chose, and a press inside it must not change what the console opens on next; an embed on the console's own origin, the builder's preview among them, would otherwise share its storage. So `src/embed/memory.ts`, imported first, gives the page a `localStorage` in memory before any store is evaluated, and the theme is set in its `<head>` from `theme=` or the system (docs/exports-links-and-embeds.md#L164-L169). See [[forget-data]]: there is nothing of an embed's to forget.

## It sits in somebody's page

Without `views` the wheel over the globe scrolls the host page, as it would over a picture, and a pinch, a held Ctrl or, with `zoom`, the + and − buttons zoom the globe (docs/exports-links-and-embeds.md#L171-L172). Under 720 px the console lays the globe's controls along its foot, where the key is, so a narrow frame with any of the reader's controls has no key, as a phone's page has none; without controls a key asked for shows in a narrow frame too. The map's clock, which the console shows only in full screen, is written under the map (docs/exports-links-and-embeds.md#L172-L175).

## Zoom from buttons

`zoom` (L105) puts a pair of buttons, + and −, at the globe's right edge, halfway down: clear of the controls at the top and of the key, the hint and the logos at the foot. A press does not zoom anything of the embed's own: it dispatches two wheel notches (`WheelEvent`, `deltaY` ±100) on the scene's canvas `#globe`, which a flag lets past the embed's capture handler that otherwise keeps the wheel for the host page, so each camera zooms exactly as for the wheel (the range in Free, Satellite and the observer's camera, the distance in Close-up, the lens in POV) and `orbit3d.ts`, a verbatim port, is unchanged (see [[verbatim-ports]]). Onboard's lens is fixed, so with it the pair is hidden. The pair is moved into the globe's own box (`.viewport`) when it is made, so it is there when the console's full-screen button shows that box alone. The map has no zoom on the console either, so the choice is *globe only* in the builder, greyed while the map alone is embedded. On a phone the close-up's card, when open, covers the pair as it covers the globe; *Hide* uncovers both. The + and − are drawn in the embed's own file in the console's icon style, since `Icon.svelte` is the entry's (CHANGES-FROM-LEGACY.md#L160; docs/exports-links-and-embeds.md#L172).

Full screen was there from the start as `full`, the console's own button; L105 only ticks it, with `zoom`, when the builder opens (`EMBED_UI_START`), so an embed made now offers both and an address already in use is read as before (`EMBED_UI_OPEN`) (CHANGES-FROM-LEGACY.md#L160).

## In a small frame

Under 720 px wide, with any control, + and − lie side by side at the left of the foot, across from *Full screen* and *Layers*. What does not fit goes in an order: the readouts, the camera row, the logos, the drag hint and the map's key, the clock. The picture, full screen, zoom, *Layers*, the tabs and the console's link stay down to 200 × 150 (docs/exports-links-and-embeds.md#L178-L183). The console's note that suggests a lighter surface (L98) is never shown: the embed's storage starts with it answered (`src/embed/memory.ts`), since an answer kept nowhere brought the note back at every visit. The browser suite found both (CHANGES-FROM-LEGACY.md#L157).

## Deployment and layers

`vercel.json` gives `/embed.html` a report-only policy of its own whose `frame-ancestors` is `*` (the console's and the planner's are `'self'`), naming its inline script by hash, and `/embed/assets/` the console's immutable cache; `npm run check:csp` holds each page's policy to its script and its framing (docs/exports-links-and-embeds.md#L185-L187). `check-deps` has the page as a layer of its own, `eapp`, which nothing of the console or the planner may import (CLAUDE.md#L17; see [[layer-dependency-rule]]).

## How the model flies

The close-up flies each model as the reader set it in `gt.attitude` ([[spacecraft-attitude]]), and on the console that is set from the card and its *How it flies* panel. An embed's reader has no way to set it unless the author leaves the card in, so the builder sets all of it and the address carries it (`point=`, `face=`, `turn=`, `spin=`). `src/embed/flight.ts`, imported right after the in-memory storage, writes it there as the reader's setting for the page's model of that spacecraft, before the close-up's chunk is fetched, so the craft is put up flying it (docs/exports-links-and-embeds.md#L169). Only KNACKSAT-2, the ISS and Tiangong have a model of the page's own; for any other spacecraft the builder says there is nothing to fly. Without `card` the card is not shown, and with it the card has no model's description; Tiangong's CC BY 4.0 licence asks for its credit beside the model, so the slim bar carries it while the close-up shows the model (`EMBED_CREDITS`, held to the card's by the tests). *Your model…* is never offered, because a reader's model is kept in IndexedDB (docs/exports-links-and-embeds.md#L176).

The builder takes the close-up's pointings, faces, rate limit, three models and its reader of `gt.attitude` from copies in `lib/embed/link.ts`, which the tests hold equal to `lib/models`. Importing `lib/models` itself split it out of the close-up's chunk into a chunk of its own, which the entry then named (14 bytes gzipped); a bundle test now checks that the builder imports nothing of the close-up's chunks (CHANGES-FROM-LEGACY.md#L157; see [[lazy-chunks-and-entry-budget]]).

## How it is checked

`tests/lib/embed-place.test.ts` holds the builder's place search to the console's (the address asked for and each field kept), reads typed coordinates and writes a place picked as `readUrl` reads it; `tests/lib/embed-link.test.ts` holds the builder's lists equal to the console link's, reads every address it writes back through `readUrl`, `readView` and `readEmbed`, and checks the escaping and the console link; `tests/build/bundle.test.ts` holds the button's words in the entry and the builder's in one `EmbedBuilder` chunk and out of it, and the embed's files to scripts only, every shared asset present, no transmitter table and nothing of the [[test-facade]] (docs/exports-links-and-embeds.md#L189-L207). With L105 the link tests hold the sixth reader's choice, `zoom`, and the builder's start; the buttons were driven by hand in the browser (CHANGES-FROM-LEGACY.md#L160). The button cost the entry 285 bytes gzipped, 91.63 to 91.91 KB of the 92 KB budget; the gate stays BIT-IDENTICAL (CHANGES-FROM-LEGACY.md#L157; see [[regression-gate]]).

In a browser, `verify-embed.js` (stage `embed`, 88 checks) meets the page as another site's reader does: the code copied from the console's own builder, pasted into a page on another origin (`localhost` against `127.0.0.1`), with nothing in the frame reached by a test surface. It checks that the globe and the map draw, each word of the address, whose the wheel is and the zoom buttons, that the frame's real storage stays empty and the console's own is neither read nor written, and nine frame sizes from 200 × 150 in five looks, one of them under a finger (docs/exports-links-and-embeds.md#L195-L204). See [[verification-harness]].

## Open questions

- A host page cannot talk to the embed (no `postMessage` interface); what it shows is fixed by its address.
- With the card left in, its line reads "As you set it: …" for the author's flight, though the embed's reader did not set it: the words are the close-up's own (`lib/text/closeup-card.ts`).
