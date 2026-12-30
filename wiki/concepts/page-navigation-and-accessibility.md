---
type: concept
title: "Page navigation and accessibility"
tags: [earth-console, architecture, verification]
sources: [readme-globe-and-views]
created: 2026-11-24
updated: 2026-12-28
---

# Page navigation and accessibility

This page covers how the Earth console's page is laid out across screen sizes, how a reader finds the written analysis below the console, and the legibility and keyboard rules the page keeps: responsive breakpoints, the Report link and sticky section links, skip links, the Layers popover, the phone layout, minimum text sizes, the Terms glossary, the footer credits, and the `npm run layout` check. The README frames almost every point as a fix to the [[legacy-earth-console]]; the matching ledger rows of the [[change-ledger]] are L1 to L3, L5, L17, L21, L26 and L35 (docs/globe-and-page.md#L611-L613).

## The problem: the console hid the report

The console fills the first screen (docs/globe-and-page.md#L450). On the old page at 1440×900 nothing on that screen said that the analysis the assignment asks for — elements, ground-track map, pass table — was underneath; the one pointer was a link at the foot of the self-scrolling rail, about 1000 px out of view (docs/globe-and-page.md#L452-L456). The old header later gained a line of section links, which cost the globe 8 px at that size and about 50 px between 901 and about 1030 px wide, where the links wrapped (docs/globe-and-page.md#L456-L460).

## Desktop layout (1100 px and wider)

From 1100 px wide the header is one row, 76 px high; the console takes the rest of the screen, with the stage on the left, the answer rail in a 360 px column beside it, and the transport docked under both (docs/globe-and-page.md#L450-L452).

**The stage is filled** (ledger row L113, CHANGES-FROM-LEGACY.md#L168). The globe ends at the stage's 16 px of padding above the transport, and beside the planner's drawer too; until then it stopped 84 px short, and at 880 px at most. In a stage much taller than wide it stops at 1.4 times the stage's width, where the Earth is still whole. The flat map, which is 2:1, is the largest that fits what its key, controls and readouts leave; where the stage is about twice as wide as tall, as with the answer rail folded away, those stand beside it (docs/globe-and-page.md#L452). `App.svelte` makes the stage's cell a CSS container named `stage`, and `Stage.svelte`'s rules for it apply only there, so one column is untouched.

**Finding the report.** The stage's row of tabs carries a **Report ↓** link at its right, and the report opens with a sticky line of section links — Elements, Ground track, Passes, Decay, Method, Terms — with both Moon pages at its right end and again in the footer (docs/globe-and-page.md#L462-L465; see [[earth-moon-page]], [[lunar-track-console]]). Two skip links come before everything else, "Skip to the page" and "Skip to the written analysis", and a link into the report lands 56 px below the top of the screen to clear the sticky line (docs/globe-and-page.md#L465-L467).

## The Layers popover

The old page's layers panel was always open, 327 px tall from 92 px down, so it wanted a 431 px globe; between 901 and about 1030 px wide or in a short window its last switches ran under the transport and were clipped out of reach (docs/globe-and-page.md#L469-L473). Now Layers is a button on the globe, under the camera and trail rows, closed to begin with; the panel is 260 px wide, scrolls within 60 % of the window height (420 px at most), opens upward where it would not fit below and there is more room above, and hangs from its other edge where it would run off the screen (docs/globe-and-page.md#L474-L477). At every size, the desktop included, the button reports its state in `aria-expanded`, and the panel closes on Escape (returning focus to the button) and on a press outside it (docs/globe-and-page.md#L491-L493). The layers themselves are described in [[globe-scene]].

## Narrow screens (under 1100 px)

Below 1100 px the console is one column in reading order — stage, transport, answer (docs/globe-and-page.md#L479-L480). The answer rail is a panel under the stage that folds behind its headline from 720 px; under 720 px it is a sheet along the foot of the screen whose peek is the headline and countdown, for which the page leaves 72 px at its end (docs/globe-and-page.md#L480-L482).

On a 390×844 phone the old page had three problems, each addressed (docs/globe-and-page.md#L482-L528):

- **Layers panel** hung open over half the globe with nothing to close it; fixed as above (docs/globe-and-page.md#L485-L493).
- **Transport bar** was sticky at the foot, wrapped to four rows (193 px) and covered the camera and trail buttons — a tap on Free landed on the transport (docs/globe-and-page.md#L494-L496). In the rebuilt page the header and transport are ordinary bars at every size, header above the console and transport under the globe; the only sticky bars are the report's line of links, the planner's Add bar above 900 px, and from 1100 px the sky plot beside the pass table within its section (docs/globe-and-page.md#L503-L507). The window's controls are a Window button in the transport opening a popover (docs/globe-and-page.md#L507-L508). Under 820 px the transport is three rows (play/rate/Window; scrubber; the two clocks, which wrap onto two lines on a 360 px phone rather than widen the page) (docs/globe-and-page.md#L508-L510).
- **Captions** over the button rows were hidden below 900 px, leaving three unlabelled rows of "6 h"/"24 h" (docs/globe-and-page.md#L511-L513). Now the window's start, steps and length are in the Window popover under "Window opens" and "Span"; the camera's caption is drawn from 720 px up (the trail's went into the Layers panel with the trail, ledger row L80), but not from 901 to 1124 px wide with the planner's drawer open, where there is no room for it. There the observer's button holds at most 6em of its name, up to 1000 px the camera buttons draw in their sides, and up to 1024 px, since the sixth camera (ledger row L89), the controls sit under the clock, where in a window up to 800 px tall the globe's key keeps only the rows of the layer that asked for it; elsewhere the observer's button holds at most 9em, and 7em below 760 px, the widths counting a classic scrollbar (docs/globe-and-page.md#L514-L523). The close-up's card stops below the controls wherever it reaches across under them (docs/globe-and-page.md#L523-L524). The caption is left out on screens 520 px tall or less and on phones, where the controls are a strip along the globe's foot, the camera row across its width and Full screen and Layers under it (docs/globe-and-page.md#L524-L527). Without a caption the buttons name themselves: Free, Satellite, Bangkok, Close-up, Onboard, POV (docs/globe-and-page.md#L527-L528). A year typed there moves the window once it is whole, and not at 0002, 0020 and 0202 on the way (ledger row L110, CHANGES-FROM-LEGACY.md#L165).

## Text size

No text on the page is smaller than 11 px: HTML text comes from a type scale whose floor is 12 px, and labels drawn into the sky plot, map, decay chart and AR readout go down to 11 (docs/globe-and-page.md#L530-L532). The old page went down to 9 px; twenty labels were 9.5 px, and each pass's local time in the rail — "the figure a reader most wants" — was 10 px (docs/globe-and-page.md#L532-L534). The degree sign on the element cards now sits on its number (docs/globe-and-page.md#L534-L535).

## Terms glossary and tooltips

A **Terms** section at the foot of the page spells out the vocabulary: AOS and LOS, Z, NORAD and COSPAR IDs, TEME, B* in 1/ER, standard magnitude, penumbra, POV, FOV and GSD, AR, heading and declination, the entry interface, and the brief's Earth Resources group (docs/globe-and-page.md#L537-L539). It has a search box; a non-matching entry is hidden, not removed, so links to it still land (docs/globe-and-page.md#L539-L541). Abbreviations in the header, over the globe, in the rail, sky plot and pass table carry their expansion as a tooltip, and notes that rely on a term — the re-entry warning, [[the-professor]]'s notes — link to its entry (docs/globe-and-page.md#L541-L543).

## Footer credits and licence

The footer's last line reads *Ground Track Console 1.0.0 · github.com/ColaBear101/SattrackSlop · Data: SatNOGS DB (element sets, transmitters, alternative names), CC BY-SA 4.0*, with links to the repository, SatNOGS DB and the data licence (docs/globe-and-page.md#L545-L547). It names no licence for the code, which is MIT: the repository's `LICENSE` file and `package.json` say so (docs/globe-and-page.md#L547-L549; ledger row L49). The version is written in at build time from `package.json` (`__APP_VERSION__`, defined in `vite.config.ts`) and never edited by hand; the links are only links, and the page requests nothing from those hosts (docs/globe-and-page.md#L550-L552). Why the data carries its own licence is explained elsewhere in the README (docs/globe-and-page.md#L552-L554; see [[doppler-and-transmitters]], [[satellite-aliases]]).

## Forget what this page stored

Under the credits sits the two-press **Forget what this page stored** button, which clears every key the page keeps in `localStorage` plus the reader-model database in IndexedDB, then reloads (docs/globe-and-page.md#L557-L599). It is covered in full by [[forget-data]]; the keys it clears include `gt.catcolour` ([[catalogue-colouring]]), `gt.attitude` ([[spacecraft-attitude]]) and `gt.models` ([[reader-uploaded-models]]). Its keyboard behaviour is part of this page's accessibility story: Escape stands it down wherever the focus is, because Safari and Firefox on macOS do not focus a clicked button, and a second press within 0.6 s or a held Enter's repeats are ignored (docs/globe-and-page.md#L580-L585).

## How the layout is checked

`npm run layout` checks the production build in light and dark at 1440×900, 1280×720, at 1100 and 1099 px wide, at 1024×650, on a tablet, on a phone upright and sideways, on the two largest phones sideways (915×412, 932×430) and the two smallest (360×640, 320×568) (docs/globe-and-page.md#L601-L604). It covers the states that change what is on screen: the Layers panel, the picker, the observer's form, the window popover, the Map tab, the answer rail's three tabs, the pass filter, the planner, and the decay comparison with and without its search (on a second page whose storage alone is seeded) (docs/globe-and-page.md#L604-L607). Coverage is tested with `elementFromPoint` at each button's or switch's centre — with scrolling panels scrolled to the control and the page at several scroll positions — rather than by reading z-indices (docs/globe-and-page.md#L607-L611). See [[verification-harness]].

## Related

- [[globe-scene]] — the stage these controls sit on.
- [[orbit-planner]], [[decay-comparison]] — panels whose open states the layout check covers.
