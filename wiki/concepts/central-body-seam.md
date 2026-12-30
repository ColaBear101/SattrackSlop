---
type: concept
title: "Central-body seam (body vs. propagator)"
tags: [architecture, orbital-mechanics, moon]
sources: [readme-ar-and-architecture]
created: 2026-11-24
updated: 2026-12-19
---

# Central-body seam (body vs. propagator)

The **central-body seam** is the architectural split that makes the central body a parameter of the code rather than an assumption. The console was written for the Earth, and the Earth had "leaked into every layer": `RE` and `MU` at module scope in three files, every position routed through `satellite.gstime` → `eciToGeodetic`, and [[sgp4-propagation]] as the only propagator (docs/architecture.md#L5-L7). The README stresses that none of this was wrong, only an assumption rather than a parameter; extending to the Moon meant turning it back into a choice (docs/architecture.md#L7-L8).

## The two objects

The seam separates two objects with one job each (docs/architecture.md#L12):

- **Body** (`core/body.js`) — what is a property of the *central body*: where the prime meridian is now, the inertial-to-body-fixed transform, the sub-satellite point, look angles from a surface site, and the constants that used to be globals (docs/architecture.md#L19-L21).
- **Propagator** (`core/propagator.js`) — what is a property of *how an object moves*, behind one interface: `track.at(ms) -> {r, v} | null`, body-centred inertial, in km and km/s (docs/architecture.md#L23-L27).

## Where the files live

The Earth console runs the Earth halves as `src/lib/core/body.ts` and `src/lib/core/propagator.ts`, moved as they were (docs/architecture.md#L12-L14). The classic scripts `public/core/body.js` and `public/core/propagator.js`, which also hold the Moon's halves, remain for `moon-track.html` (see [[lunar-track-console]]) (docs/architecture.md#L14-L15). `tests/lib/core-equivalence.test.ts` holds the two copies of the Earth half to the same bits — on the constants, the frame maths and the track of every element set in the catalogue (docs/architecture.md#L15-L17). This pairing of a typed copy with a held-identical original is the pattern described in [[verbatim-ports]].

## Why the seam sits exactly there

The README calls the split "forced by a hard fact rather than chosen for tidiness": SGP4 is defined only for Earth satellites described by TLEs, and there is no lunar analogue (docs/architecture.md#L29-L30). The evidence it gives is [[celestrak]]'s own catalogue record for LRO (docs/architecture.md#L30-L35): its period, inclination, apogee and perigee fields are blank; its `DATA_STATUS_CODE` is `NEA` (*No Elements Available*); its `ORBIT_CENTER` is `MO`, the Moon; and a request for its elements returns `No GP data found` (docs/architecture.md#L37-L39). The README quotes CelesTrak's documentation that the SGP4 assumptions are completely invalid for other celestial bodies, and notes that the theory hard-wires Earth's μ, Earth's J2/J3/J4 and an Earth-fixed frame, while a [[tle-two-line-element-set]] has no field to say what it orbits (docs/architecture.md#L39-L41).

Hence the propagation half "could not port", and the interface had to sit above it (docs/architecture.md#L43-L44).

## By-products of the refactor

Three things fell out of the work (docs/architecture.md#L46-L57):

1. **Four adapters became one.** `sampleMs`, `sample`, `elevationAt` and `stateAt` were the same three lines written four times, each calling `satellite.js` directly and closing over the observer; they now live in one place, `src/lib/analysis/engine.ts` (docs/architecture.md#L48-L50).
2. **Two latent Earth gates.** `orbitviz` rejected any orbit with `a < RE*0.9`; a 1829 km lunar orbit fails that by a factor of three, and the whole element panel would have vanished without an error. It also carried a second hard-coded μ (docs/architecture.md#L51-L53).
3. **The 3D scene needed little work.** `earth/orbit3d.js` (now `src/scene/orbit3d.ts`) already used one Earth *radius* as its scene unit rather than one kilometre, so its geometry literals — sphere 1, atmosphere 1.022, track 1.004, footprint 1.006 — were body-relative already and survived the swap untouched (docs/architecture.md#L54-L57). See [[globe-scene]].

## How it was guarded

The refactor was checked by the [[regression-gate]]: 67,488 values compared bit-identical across `index.html`, `earth/orbit3d.js` and `earth/orbitviz.js` when the central body became a parameter (docs/architecture.md#L75-L77). The only differences during the refactor were the observer gaining `name` and `tz` fields, which retired a duplicate `ICT` constant (docs/architecture.md#L97-L99).

## Related

- [[sgp4-propagation]], [[tle-two-line-element-set]] — the Earth-only half.
- [[earth-moon-page]], [[lunar-track-console]] — the Moon pages that use the other halves.
- [[layer-dependency-rule]] — `src/lib/core` is part of the pure library layer.
