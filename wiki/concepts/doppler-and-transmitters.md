---
type: concept
title: "Doppler, range rate and the transmitter table"
tags: [radio, orbital-mechanics, data]
sources: [readme-moon-data-and-radio]
created: 2026-11-24
updated: 2026-12-23
---

# Doppler, range rate and the transmitter table

The Earth console computes the **range rate** of the spacecraft relative to the observer and from it the **Doppler shift** of the spacecraft's radio downlink (and of an uplink a station types in). The frequencies themselves come from a baked copy of SatNOGS DB's **transmitter table**, "the one thing that cannot be derived" (README.md#L4909). Range rate is described as what the pass table was missing (README.md#L4874).

## Range rate in the body-fixed frame

Range rate is taken in the body-fixed frame, the one frame where the ground station is at rest: the site is a constant vector, so the closing speed is a projection onto the line of sight (README.md#L4874-L4876).

The trap is that the spacecraft's body-fixed velocity is not the propagated velocity with its axes turned: the frame's rotation adds a transport term −ω × r, worth 0.452 km/s at Bangkok, or 0.65 kHz at 435 MHz (README.md#L4878-L4881). `omega` and `siteFixed` live on the body object, keeping this a property of the central body rather than an Earth assumption (README.md#L4882-L4883); see [[central-body-seam]].

## Checked against a numerical derivative

The range rate is compared with a numerical derivative of the range, which shares only the propagator. Worst disagreement is 3.1 cm/s over 401 samples of the day after the element set's epoch (SGP4's velocity and the derivative of its position part as a set ages, by 16 cm/s at 102 days); dropping the transport term breaks it by 0.439 km/s, 14,000× larger (README.md#L4885-L4887). See [[independent-reference-checks]].

**The floor.** A first threshold failed at 2.2e-4 km/s; a higher-order stencil and smaller steps made it worse, which identified quantisation rather than truncation (README.md#L4891-L4894). `satellite.js` carries time as a Julian date (~2.46×10⁶), where a double's ulp is 4.02×10⁻⁵ s, quantising position at 0.308 m at 7.66 km/s, so a differenced range carries ε/(2h) of noise (README.md#L4896-L4898). Predicted versus observed noise (README.md#L4900-L4904):

| h | predicted ε/(2h) | observed |
|---|---|---|
| 0.5 s | 3.08e-4 km/s | 3.2e-4 |
| 1 s | 1.54e-4 | 1.1e-4 |
| 8 s | 1.93e-5 | 1.6e-5 |

The step is chosen where this noise balances the stencil's truncation, and the script says so (README.md#L4906-L4907).

## The transmitter table

`data/transmitters.json` (formerly `earth/transmitters.js`) is baked from SatNOGS DB's transmitter endpoint in one 3.9 MB request rather than 2,158 per-object requests; it is a file of the page's own, fetched after the first answer is computed and asked for again if it was lost (L65) (README.md#L4911-L4920). Kept: active transmitters with a published downlink, deduplicated on frequency and mode, at most four per object, and only for catalogue objects (README.md#L4922-L4923).

| | (README.md#L4940-L4945) |
|---|---|
| Transmitters | 2,037 on 1,213 objects |
| Coverage | 56.2 % of the catalogue |
| Dropped | 183 not active, 2 with no downlink, 194 duplicate or over cap |
| Bands | 685 S-band, 398 UHF 420–450, 76 VHF 144–148, 878 other |

The other 43.8 % have no published downlink, normal for government and commercial objects; the panel says so rather than offering a plausible default, and the frequency box stays editable (README.md#L4947-L4949). [[knacksat-2]] has 145.825 MHz FSK 9k6 and 400.630 MHz telemetry; over its 68.1° pass at 18:12Z on 14 September these swing 6.77 kHz and 18.59 kHz (README.md#L4951-L4953). `node verification/tools/fetch-transmitters.js` re-bakes the table (README.md#L4955-L4957).

**Licence.** SatNOGS DB (a Libre Space Foundation project) publishes under CC BY-SA 4.0, and the cut-down table is an adaptation under the same licence; the footer credits it (README.md#L4925-L4938). See [[data-provenance]].

## Tuning while it is up

A live line under the downlink box (`#doplive`) gives the frequency a ground receiver hears at one instant, to the hertz, and its offset from the published figure — e.g. *Receive 145.827 627 MHz +2.627 kHz*; an **Uplink** box adds the frequency to transmit on — e.g. *Transmit 145.897 372 MHz −2.628 kHz* (README.md#L5111-L5116).

Both use only the range rate (`src/lib/analysis/tune.ts`) (README.md#L5118-L5119). Downlink is f(1 − ṙ/c), the engine's existing first-order law, so the line agrees with the Doppler rows at AOS, culmination and LOS; uplink is f / (1 − ṙ/c), which brings the signal to exactly f on board (README.md#L5119-L5122). The usual first-order uplink form f(1 + ṙ/c) falls short by f(ṙ/c)² — a quarter hertz at 435 MHz, 1.5 Hz at 2.4 GHz at 7.5 km/s (README.md#L5123-L5125). The hertz digit is exact arithmetic, not an exact orbit: near culmination the shift at 435 MHz moves over 100 Hz a second (README.md#L5125-L5128).

The line says **Tune now** only when the page clock runs at real time within 5 s of the wall clock; otherwise it says *Tune at sim time …* beside a **Go live** button, and adds *below the 5° mask* when appropriate (README.md#L5130-L5139). The uplink is held in memory per spacecraft, never stored or sent (README.md#L5143-L5144); see [[forget-data]].

## Working a transponder

Under the live line, *Uplink and transponders* opens a calculator: for one record of `data/transponders.json` it gives the frequency to send on and the one to listen on at the line's instant, and between them what the spacecraft hears and sends (README.md#L5160-L5270; ledger row L63, CHANGES-FROM-LEGACY.md#L118).

- **The table** is baked from the same SatNOGS records as the downlinks (17 October 2026): active records with an uplink and a downlink in the amateur bands (README.md#L5004-L5108; row L62, CHANGES-FROM-LEGACY.md#L117).
- **The arithmetic** applies the line's two laws in turn: the uplink on board is tx (1 − ṙ/c), the transponder maps it (straight, or inverting as (ulLo + dlHi) − fu), and the ground hears that by the downlink's law. Through an inverting passband the two shifts partly cancel (`src/lib/analysis/transponder.ts`).
- **Hold** keeps one of the three frequencies (Send, Listen, On board) where it is and moves the others.
- **The offset** of a spacecraft's oscillator is set from a frequency the reader heard, and kept under `gt.xpdr` only when *Set offset* is pressed; see [[forget-data]].

## Checks

`npm run doppler` (`verify-doppler.js`) scrubs 30 % into a pass and recomputes the line's figures from the test surface's range rate, including a 145.900 MHz uplink that must return to 145.900 MHz on board; it counts engine `stateAt` calls to prove a paused line does no work, and checks Go live, focus and the per-spacecraft uplink (README.md#L5147-L5156). The old page has no such line, so on `GT_TARGET=legacy` only range-rate checks run (README.md#L5156-L5158). See [[test-facade]] and [[verification-harness]].

## Related

- [[satellite-aliases]] — other names from the same database.
- [[pass-prediction]]
- [[readme-moon-data-and-radio]]
