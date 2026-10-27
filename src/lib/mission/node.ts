/* A manoeuvre node, as Kerbal Space Program draws it: an impulse given in the frame of the orbit at that instant.
     P̂  prograde:  along the velocity
     N̂  normal:    along the orbit's angular momentum (r × v), "north" of a prograde orbit's plane
     R̂  radial out: P̂ × N̂, in the plane and away from the body for a circular orbit
   The components are metres per second, as a reader types and reads them; the state is km and km/s. */
import type { State, Vec3 } from '../types';
import { cross, dot, norm, unit } from './vec';

export interface Dv {
  /** prograde (+) / retrograde (−), m/s */
  p: number;
  /** normal (+) / anti-normal (−), m/s */
  n: number;
  /** radial out (+) / radial in (−), m/s */
  r: number;
}

export interface NodeFrame { P: Vec3; N: Vec3; R: Vec3 }

/** The node frame of a state. A state with no angular momentum (a fall straight down) has no plane: N̂ is then taken
 *  perpendicular to the velocity and the z axis (or the x axis, if the velocity is along z). */
export function nodeFrame(s: State): NodeFrame {
  const P = unit(s.v);
  let N = cross(s.r, s.v);
  if (!(norm(N) > 1e-12 * norm(s.r) * norm(s.v))) {
    N = cross(P, Math.abs(P.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 });
  }
  N = unit(N);
  return { P, N, R: cross(P, N) };
}

/** The impulse as an inertial vector, km/s. */
export function dvVector(f: NodeFrame, dv: Dv): Vec3 {
  const k = 1 / 1000;
  return {
    x: (dv.p * f.P.x + dv.n * f.N.x + dv.r * f.R.x) * k,
    y: (dv.p * f.P.y + dv.n * f.N.y + dv.r * f.R.y) * k,
    z: (dv.p * f.P.z + dv.n * f.N.z + dv.r * f.R.z) * k
  };
}

/** An inertial impulse (km/s) as node components (m/s). */
export function dvComponents(f: NodeFrame, d: Vec3): Dv {
  return { p: dot(d, f.P) * 1000, n: dot(d, f.N) * 1000, r: dot(d, f.R) * 1000 };
}

export const dvMag = (d: Dv): number => Math.hypot(d.p, d.n, d.r);

/** The state just after the node. */
export function applyDv(s: State, dv: Dv): State {
  const d = dvVector(nodeFrame(s), dv);
  return { r: { ...s.r }, v: { x: s.v.x + d.x, y: s.v.y + d.y, z: s.v.z + d.z } };
}
