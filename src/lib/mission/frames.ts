/* The planner's frame, and the two rotations into it.

   Everything the planner computes is geocentric (or selenocentric), equatorial, referred to the MEAN equator and MEAN
   equinox of date: the frame of the lunar ephemeris (src/lib/core/lunar.ts, whose header explains why it is that one).
   Two kinds of input arrive in other frames:
   - An Earth satellite's state comes from SGP4, which works in TEME: the TRUE equator and a mean equinox. TEME → mean of
     date is the equation of the equinoxes (about z), then the nutation, undone (Vallado §3.7): about 20″ in all, which
     is 0.7 km at a geostationary radius and 37 km at the Moon's distance. It uses lunar.ts's own four-term nutation
     (good to about 0.5″), so the two frames are the ephemeris's to its own precision.
   - A lunar orbiter's element set (public/moon/moondata.js) is referred to ICRF, which is J2000's mean equator and
     equinox to within 0.02″. J2000 → of date is the IAU 1976 precession (Lieske et al. 1977; Meeus ch. 21): 0.36° by
     2026, which tilts an orbit 1,800 km from the Moon by 11 km.
   The rotation's own rate (about 1e-11 rad/s for the precession, 1e-12 for the nutation) is left out of the velocity:
   it moves a velocity by under a micrometre a second. */
import type { State, Vec3 } from '../types';
import type { IauPole, MissionBody } from './bodies';
import { jdeOf, lunar as Lunar, moonBody } from './ephem';

const DEG = Math.PI / 180, AS = DEG / 3600;

/** Julian centuries of TT from J2000, from UTC milliseconds (lunar.ts's own ΔT model). */
export const centuriesTT = (ms: number): number => Lunar.centuries(jdeOf(ms));

type M3 = readonly [number, number, number, number, number, number, number, number, number];
const mul = (m: M3, v: Vec3): Vec3 => ({
  x: m[0] * v.x + m[1] * v.y + m[2] * v.z,
  y: m[3] * v.x + m[4] * v.y + m[5] * v.z,
  z: m[6] * v.x + m[7] * v.y + m[8] * v.z
});
const mulT = (m: M3, v: Vec3): Vec3 => ({
  x: m[0] * v.x + m[3] * v.y + m[6] * v.z,
  y: m[1] * v.x + m[4] * v.y + m[7] * v.z,
  z: m[2] * v.x + m[5] * v.y + m[8] * v.z
});
const mm = (a: M3, b: M3): M3 => [
  a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
  a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
  a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]
];
const tr = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
/* passive rotations of the axes (Vallado's ROT1, ROT2, ROT3) */
const rot1 = (t: number): M3 => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, c, s, 0, -s, c]; };
const rot2 = (t: number): M3 => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
const rot3 = (t: number): M3 => { const c = Math.cos(t), s = Math.sin(t); return [c, s, 0, -s, c, 0, 0, 0, 1]; };

/** TEME → mean of date: r_MOD = ROT1(−ε̄)·ROT3(Δψ)·ROT1(ε)·ROT3(−Eq)·r_TEME, with Eq = Δψ·cos ε̄ the equation of the
 *  equinoxes (its two small complementary terms, under 0.003″, left out). */
export function temeToModMatrix(ms: number): M3 {
  const T = centuriesTT(ms);
  const nut = Lunar.nutation(T);
  const epsM = Lunar.meanObliquity(T) * DEG, dpsi = nut.dpsi * DEG, epsT = epsM + nut.deps * DEG;
  const eq = dpsi * Math.cos(epsM);
  return mm(rot1(-epsM), mm(rot3(dpsi), mm(rot1(epsT), rot3(-eq))));
}

/** J2000 → mean of date, the IAU 1976 precession: r_MOD = ROT3(−z)·ROT2(θ)·ROT3(−ζ)·r_J2000. */
export function j2000ToModMatrix(ms: number): M3 {
  const T = centuriesTT(ms), T2 = T * T, T3 = T2 * T;
  const zeta = (2306.2181 * T + 0.30188 * T2 + 0.017998 * T3) * AS;
  const z = (2306.2181 * T + 1.09468 * T2 + 0.018203 * T3) * AS;
  const theta = (2004.3109 * T - 0.42665 * T2 - 0.041833 * T3) * AS;
  return mm(rot3(-z), mm(rot2(theta), rot3(-zeta)));
}

/** A body's own frame (x through its prime meridian, z its north pole) turned into the planner's frame at an instant, from
 *  its IAU orientation: the pole's right ascension and declination and the prime meridian's angle W, radians, referred to
 *  ICRF (src/lib/core/moon-body.ts gives the Moon's). ICRF → body-fixed is ROT3(W)·ROT1(90° − δ)·ROT3(90° + α), which
 *  moon-body.ts's toFixed writes out, so body-fixed → planner is the precession times its transpose: a body-fixed b is M·b
 *  here. The map view draws the Moon's face with it. */
export function bodyFixedToModMatrix(o: { ra: number; dec: number; W: number }, ms: number): M3 {
  return mm(j2000ToModMatrix(ms), tr(mm(rot3(o.W), mm(rot1(Math.PI / 2 - o.dec), rot3(Math.PI / 2 + o.ra)))));
}

export const rotate3 = mul;
export const rotate3T = mulT;
export const rotateState = (m: M3, s: State): State => ({ r: mul(m, s.r), v: mul(m, s.v) });
export const rotateStateT = (m: M3, s: State): State => ({ r: mulT(m, s.r), v: mulT(m, s.v) });

/** An SGP4 (TEME) state as the planner's (mean of date) at the same instant. */
export const temeToMod = (s: State, ms: number): State => rotateState(temeToModMatrix(ms), s);
/** A J2000/ICRF state as the planner's, and back. */
export const j2000ToMod = (s: State, ms: number): State => rotateState(j2000ToModMatrix(ms), s);
export const modToJ2000 = (s: State, ms: number): State => rotateStateT(j2000ToModMatrix(ms), s);

/** The lunar pole (the Moon's spin axis) in the planner's frame at an instant: body.js's IAU orientation, which is
 *  referred to ICRF, precessed to the mean equator of date. */
export function lunarPole(ms: number): Vec3 {
  const o = moonBody().orientation(new Date(ms));
  const p = { x: Math.cos(o.dec) * Math.cos(o.ra), y: Math.cos(o.dec) * Math.sin(o.ra), z: Math.sin(o.dec) };
  return rotate3(j2000ToModMatrix(ms), p);
}

/** A planet's spin pole in ICRF at an instant, from its IAU rotation model (bodies.ts, IauPole): the quadratics in Julian centuries
 *  T (TT, which TDB is taken equal to) and the periodic terms in the planet system's angles θᵢ = Σⱼ aᵢⱼ·Tʲ, as NAIF's SPICE reads
 *  them; turned round for a body that turns backwards. */
export function iauPole(p: IauPole, ms: number): Vec3 {
  const T = centuriesTT(ms);
  let ra = p.ra[0] + p.ra[1] * T + p.ra[2] * T * T, dec = p.dec[0] + p.dec[1] * T + p.dec[2] * T * T;
  for (let i = 0; i < p.angles.length; i++) {
    const a = p.angles[i]!;
    let th = 0;
    for (let j = a.length - 1; j >= 0; j--) th = th * T + a[j]!;
    ra += (p.raSin[i] ?? 0) * Math.sin(th * DEG);
    dec += (p.decCos[i] ?? 0) * Math.cos(th * DEG);
  }
  const al = ra * DEG, de = dec * DEG, s = p.spin;
  return { x: s * Math.cos(de) * Math.cos(al), y: s * Math.cos(de) * Math.sin(al), z: s * Math.sin(de) };
}

/** the planner's own z: the Earth's pole, its frame being the Earth's mean equator of date */
const Z: Vec3 = Object.freeze({ x: 0, y: 0, z: 1 });
/** the pole of the ecliptic of J2000 in ICRF, at the obliquity JPL's ecliptic frame uses, 84381.448″ */
const ECLIPTIC_POLE: Vec3 = Object.freeze({ x: 0, y: -Math.sin(84381.448 * AS), z: Math.cos(84381.448 * AS) });

/** A body's pole in the axes of its arcs at an instant, as its record says (bodies.ts, PoleModel): the frame's own z for the Earth,
 *  the lunar pole for the Moon, a planet's IAU pole in ICRF, the ecliptic's for the Sun. Every inclination to a body's own equator, and the orbit wanted's frame,
 *  is reckoned from it. */
export function poleOf(B: Pick<MissionBody<string>, 'pole'>, ms: number): Vec3 {
  if (B.pole === 'frame') return Z;
  if (B.pole === 'moon') return lunarPole(ms);
  return B.pole === 'ecliptic' ? ECLIPTIC_POLE : iauPole(B.pole.iau, ms);
}

export type { M3 };
