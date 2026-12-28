/* Jupiter's four large moons beside it (CHANGES-FROM-LEGACY.md, L115), for the view zoomed in on the planet: Meeus, "Astronomical
 * Algorithms", 2nd ed., chapter 44, the low-accuracy method, good to a few hundredths of the planet's radius for Io and a tenth or two
 * for Callisto, which is what a dot on the screen needs. tests/lib/sky-planets.test.ts holds it to the planner's moons, which are fitted
 * to JPL Horizons. Pure. */
const RAD = Math.PI / 180;
export interface JupiterMoon { name: string; /** in Jupiter's equatorial radii: to the west of it, and to the north, square to the line of sight */ west: number; north: number; /** towards us */ near: number }

/** `T` is Julian centuries of TT from J2000; `tilt` how far north of Jupiter's equator the Earth stands, degrees (planets.ts). */
export function jupiterMoons(T: number, tilt: number): JupiterMoon[] {
  const s = (a: number): number => Math.sin(a * RAD), c = (a: number): number => Math.cos(a * RAD);
  const d = T * 36525;
  const V = 172.74 + 0.00111588 * d, M = 357.529 + 0.9856003 * d;
  const N = 20.020 + 0.0830853 * d + 0.329 * s(V), J = 66.115 + 0.9025179 * d - 0.329 * s(V);
  const A = 1.915 * s(M) + 0.020 * s(2 * M), B = 5.555 * s(N) + 0.168 * s(2 * N), K = J + A - B;
  const R = 1.00014 - 0.01671 * c(M) - 0.00014 * c(2 * M), r = 5.20872 - 0.25208 * c(N) - 0.00611 * c(2 * N);
  const D = Math.sqrt(r * r + R * R - 2 * r * R * c(K)), psi = Math.asin(R / D * s(K)) / RAD;
  const t = d - D / 173, o = psi - B;
  let u1 = 163.8069 + 203.4058646 * t + o, u2 = 358.4140 + 101.2916335 * t + o, u3 = 5.7176 + 50.2345180 * t + o, u4 = 224.8092 + 21.4879800 * t + o;
  const G = 331.18 + 50.310482 * t, H = 87.45 + 21.569231 * t, a12 = 2 * (u1 - u2), a23 = 2 * (u2 - u3);
  u1 += 0.473 * s(a12); u2 += 1.065 * s(a23); u3 += 0.165 * s(G); u4 += 0.843 * s(H);
  const at = (name: string, u: number, q: number): JupiterMoon => ({ name, west: q * s(u), north: -q * c(u) * s(tilt), near: q * c(u) });
  return [at('Io', u1, 5.9057 - 0.0244 * c(a12)), at('Europa', u2, 9.3966 - 0.0882 * c(a23)), at('Ganymede', u3, 14.9883 - 0.0216 * c(G)), at('Callisto', u4, 26.3627 - 0.1939 * c(H))];
}
