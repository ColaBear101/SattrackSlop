/* How much sunlight reaches a spacecraft, and in what colour (CHANGES-FROM-LEGACY.md, L72).
 *
 * New in the rebuild. The close-up lights a model with the real Sun, so a spacecraft going into the Earth's shadow has to go dark,
 * and on the way it passes through the sunset the reference renders never showed: the last light reaches it through the limb of
 * the atmosphere, which takes the blue out first. The same numbers drive the realistic globe's shaders (scene/look-glsl.ts), so the
 * craft and the sky under it agree about where the terminator is and how red it gets.
 *
 * The Sun is far enough for its rays to be parallel, so a ray from the craft towards the Sun passes the Earth's centre at a distance
 * d, and its least altitude above the sphere is d - 1 (Earth radii). Below zero the Earth is in the way (the umbra), softened over
 * the Sun's own width seen at that range (the penumbra). Above zero the ray grazes the air, and the light that is left is
 * exp(-optical depth) along the whole chord through the tangent point: for an exponential atmosphere of scale height H that column
 * is exp(-h/H) * sqrt(2 pi (R + h) H) (Chapman's grazing-incidence form). Above the top of the air nothing is taken.
 *
 * Inputs are in Earth radii, in any axes as long as both are in the same ones. Pure. */
import { dot, unit, type V3 } from './attitude';

export const RE_KM = 6378.137;
/** The Sun's angular radius at one astronomical unit, radians (959.6 arcsec). */
export const SUN_RADIUS = 0.004652;
/** Extinction at sea level per km: Rayleigh at red, green and blue (680, 550, 440 nm), and the aerosol (Mie, grey). */
export const RAYLEIGH_KM: V3 = [5.8e-3, 13.5e-3, 33.1e-3];
export const MIE_KM = 21e-3;
/** Scale heights, km, and the height above which the air is taken to be nothing. */
export const H_RAYLEIGH_KM = 8;
export const H_MIE_KM = 1.2;
export const TOP_KM = 100;

const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface Sunlight {
  /** the light that arrives, red/green/blue, 1 being the full Sun */
  rgb: [number, number, number];
  /** the share of the Sun's disc the Earth does not cover, 0 to 1, before the air takes its part */
  geometric: number;
  /** the ray's least altitude above the sphere, km (negative inside the Earth's shadow); Infinity on the sunward side */
  tangentKm: number;
}

/** The sunlight at `r` (the craft, Earth radii) with the Sun along the unit vector `s`. */
export function sunlight(r: V3, s: V3): Sunlight {
  const along = dot(r, s);
  if (along >= 0) return { rgb: [1, 1, 1], geometric: 1, tangentKm: Infinity };    // the sunward half: nothing in between
  const d = Math.sqrt(Math.max(0, dot(r, r) - along * along));
  const hKm = (d - 1) * RE_KM;
  /* the penumbra: the Sun's disc, seen from the craft, slides behind the limb over this many km of tangent altitude */
  const halfKm = Math.max(0.5, -along * RE_KM * SUN_RADIUS);
  const geometric = smoothstep(-halfKm, halfKm, hKm);
  if (geometric <= 0) return { rgb: [0, 0, 0], geometric: 0, tangentKm: hKm };
  if (hKm >= TOP_KM) return { rgb: [geometric, geometric, geometric], geometric, tangentKm: hKm };
  const h = Math.max(hKm, 0);
  const colR = Math.exp(-h / H_RAYLEIGH_KM) * Math.sqrt(2 * Math.PI * (RE_KM + h) * H_RAYLEIGH_KM);
  const colM = Math.exp(-h / H_MIE_KM) * Math.sqrt(2 * Math.PI * (RE_KM + h) * H_MIE_KM);
  const rgb = RAYLEIGH_KM.map(b => geometric * Math.exp(-(b * colR + MIE_KM * colM))) as [number, number, number];
  return { rgb, geometric, tangentKm: hKm };
}

export interface EarthGlow {
  /** how much of the day side's light reaches the craft, 1 being the light with the Sun straight overhead below it */
  share: number;
  /** the unit vector from the craft towards where that light comes from, in the inputs' axes: straight down under a high Sun,
   *  towards the sunward horizon at dusk; straight down when there is none */
  toward: V3;
}

/* the patches of the Earth the glow is summed over: rings out from the point below the craft to its horizon, and half-turns about it
   (the other half is the mirror image, whose sideways part cancels) */
const RINGS = 32, SECTORS = 32;
const COS_PHI = Array.from({ length: SECTORS }, (_, j) => Math.cos((j + 0.5) * Math.PI / SECTORS));

/** The Earth's own light on a craft at `r` (Earth radii) with the Sun along the unit vector `s`: the day side it can see, each patch
 *  of ground lit by the Sun as high as it stands there and giving its light back evenly (Lambert), summed as the light falling from
 *  it, at its slant and its distance, as a vector. Over the subsolar point that is straight down, and its strength is the 1 the
 *  close-up's glow is scaled to; through the Earth's shadow the ground below is night, and what is left is the day side's edge at the
 *  sunward horizon, which sinks out of sight a few minutes in, so the glow goes out with the Sun rather than staying on over the
 *  night side. What the earthshine on the underside of a model, and the day-lit Earth's reflection in it, are scaled by. */
export function earthGlow(r: V3, s: V3): EarthGlow {
  const rho = Math.sqrt(dot(r, r)), u = unit(r);
  const down: V3 = [-u[0], -u[1], -u[2]];
  if (!(rho > 1)) return { share: 0, toward: down };
  const su = dot(u, s);
  /* a: the Sun's direction across the local vertical (any, under a Sun straight overhead or underfoot) */
  let a: V3 = [s[0] - su * u[0], s[1] - su * u[1], s[2] - su * u[2]];
  const q = Math.sqrt(dot(a, a));
  if (q > 1e-12) a = [a[0] / q, a[1] / q, a[2] / q];
  else a = unit(Math.abs(u[0]) < 0.9 ? [0, -u[2], u[1]] : [-u[2], 0, u[0]]);
  const psiMax = Math.acos(1 / rho), dPsi = psiMax / RINGS;
  let fu = 0, fa = 0, f0 = 0;
  for (let i = 0; i < RINGS; i++) {
    const psi = (i + 0.5) * dPsi, cp = Math.cos(psi), sp = Math.sin(psi);
    const d2 = 1 + rho * rho - 2 * rho * cp, d = Math.sqrt(d2);
    const cosE = (rho * cp - 1) / d;                          // the slant the ground is seen at
    const w = cosE / d2 * sp / d;                              // its solid angle per unit of light, over d for the unit direction
    f0 += SECTORS * cp * w * (rho - cp);                      // the same ground with the Sun straight overhead below the craft
    for (let j = 0; j < SECTORS; j++) {
      const lit = cp * su + sp * COS_PHI[j]! * q;              // the Sun's height at that patch
      if (lit <= 0) continue;
      fu += lit * w * (cp - rho);
      fa += lit * w * sp * COS_PHI[j]!;
    }
  }
  const f = Math.hypot(fu, fa);
  if (!(f > 0)) return { share: 0, toward: down };
  return {
    share: f / f0,
    toward: [(fu * u[0] + fa * a[0]) / f, (fu * u[1] + fa * a[1]) / f, (fu * u[2] + fa * a[2]) / f]
  };
}
