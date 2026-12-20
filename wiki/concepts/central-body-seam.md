---
type: concept
title: "Central-body seam (body vs. propagator)"
tags: [architecture, orbital-mechanics, moon]
sources: [readme-ar-and-architecture]
created: 2026-11-24
updated: 2026-12-19
---

# Central-body seam (body vs. propagator)

The **central-body seam** is the architectural split that makes the central body a parameter of the code rather than an assumption. The console was written for the Earth, and the Earth had "leaked into every layer": `RE` and `MU` at module scope in three files, every position routed through `satellite.gstime` → `eciToGeodetic`, and [[sgp4-propagation]] as the only propagator (README.md#L1955-L1957). The README stresses that none of this was wrong, only an assumption rather than a parameter; extending to the Moon meant turning it back into a choice (README.md#L1957-L1958).

## The two objects

The seam separates two objects with one job each (README.md#L1962):

- **Body** (`core/body.js`) — what is a property of the *central body*: where the prime meridian is now, the inertial-to-body-fixed transform, the sub-satellite point, look angles from a surface site, and the constants that used to be globals (README.md#L1969-L1971).
- **Propagator** (`core/propagator.js`) — what is a property of *how an object moves*, behind one interface: `track.at(ms) -> {r, v} | null`, body-centred inertial, in km and km/s (README.md#L1973-L1977).

## Where the files live

The Earth console runs the Earth halves as `src/lib/core/body.ts` and `src/lib/core/propagator.ts`, moved as they were (README.md#L1962-L1964). The classic scripts `public/core/body.js` and `public/core/propagator.js`, which also hold the Moon's halves, remain for `moon-track.html` (see [[lunar-track-console]]) (README.md#L1964-L1965). `tests/lib/core-equivalence.test.ts` holds the two copies of the Earth half to the same bits — on the constants, the frame maths and the track of every element set in the catalogue (README.md#L1965-L1967). This pairing of a typed copy with a held-identical original is the pattern described in [[verbatim-ports]].

## Why the seam sits exactly there

The README calls the split "forced by a hard fact rather than chosen for tidiness": SGP4 is defined only for Earth satellites described by TLEs, and there is no lunar analogue (README.md#L1979-L1980). The evidence it gives is [[celestrak]]'s own catalogue record for LRO (README.md#L1980-L1985): its period, inclination, apogee and perigee fields are blank; its `DATA_STATUS_CODE` is `NEA` (*No Elements Available*); its `ORBIT_CENTER` is `MO`, the Moon; and a request for its elements returns `No GP data found` (README.md#L1987-L1989). The README quotes CelesTrak's documentation that the SGP4 assumptions are completely invalid for other celestial bodies, and notes that the theory hard-wires Earth's μ, Earth's J2/J3/J4 and an Earth-fixed frame, while a [[tle-two-line-element-set]] has no field to say what it orbits (README.md#L1989-L1991).

Hence the propagation half "could not port", and the interface had to sit above it (README.md#L1993-L1994).

## By-products of the refactor

Three things fell out of the work (README.md#L1996-L2007):

1. **Four adapters became one.** `sampleMs`, `sample`, `elevationAt` and `stateAt` were the same three lines written four times, each calling `satellite.js` directly and closing over the observer; they now live in one place, `src/lib/analysis/engine.ts` (README.md#L1998-L2000).
2. **Two latent Earth gates.** `orbitviz` rejected any orbit with `a < RE*0.9`; a 1829 km lunar orbit fails that by a factor of three, and the whole element panel would have vanished without an error. It also carried a second hard-coded μ (README.md#L2001-L2003).
3. **The 3D scene needed little work.** `earth/orbit3d.js` (now `src/scene/orbit3d.ts`) already used one Earth *radius* as its scene unit rather than one kilometre, so its geometry literals — sphere 1, atmosphere 1.022, track 1.004, footprint 1.006 — were body-relative already and survived the swap untouched (README.md#L2004-L2007). See [[globe-scene]].

## How it was guarded

The refactor was checked by the [[regression-gate]]: 67,488 values compared bit-identical across `index.html`, `earth/orbit3d.js` and `earth/orbitviz.js` when the central body became a parameter (README.md#L2025-L2027). The only differences during the refactor were the observer gaining `name` and `tz` fields, which retired a duplicate `ICT` constant (README.md#L2047-L2049).

## Related

- [[sgp4-propagation]], [[tle-two-line-element-set]] — the Earth-only half.
- [[earth-moon-page]], [[lunar-track-console]] — the Moon pages that use the other halves.
- [[layer-dependency-rule]] — `src/lib/core` is part of the pure library layer.
