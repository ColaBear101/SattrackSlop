/* The typed surfaces of the three verbatim ports the mission planner runs (src/lib/core/lunar.ts, moon-body.ts and
   kepler-track.ts, moved from the Moon pages' classic scripts with // @ts-nocheck). They describe what those files
   already return; they do not constrain them. */
import type { State, Vec3 } from '../types';

export type DateLike = Date | number | string;

export interface LunarMoon extends Vec3 {
  /** km, centre to centre */
  r: number;
  /** degrees, mean equinox of date */
  ra: number;
  dec: number;
  lon: number;
  lat: number;
  /** 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter */
  phase: number;
  /** illuminated fraction, 0..1 */
  illum: number;
  subsolarLon: number;
  subsolarLat: number;
  libLon: number;
  libLat: number;
  phaseAngle: number;
  elongation: number;
  waxing: boolean;
  eps: number;
  jd: number;
  jde: number;
}

export interface LunarSun extends Vec3 { r: number; lon: number; ra: number; dec: number; eps: number; jd: number; jde: number }

export interface LunarLagrange {
  mu: number;
  /** km, the instantaneous Earth–Moon distance */
  R: number;
  bary: Vec3;
  moon: Vec3;
  L1: Vec3; L2: Vec3; L3: Vec3; L4: Vec3; L5: Vec3;
  /** km from the Earth's centre */
  d: Record<'L1' | 'L2' | 'L3' | 'L4' | 'L5', number>;
  /** km from the Moon's centre */
  fromMoon: Record<'L1' | 'L2' | 'L3' | 'L4' | 'L5', number>;
  vMoon: Vec3;
  erHat: Vec3; hHat: Vec3; etHat: Vec3;
  xi: Record<'L1' | 'L2' | 'L3' | 'L4' | 'L5', number>;
  /** rad/s */
  n: number;
  jde: number;
}

export interface LunarApi {
  moon(date: DateLike): LunarMoon;
  sun(date: DateLike): LunarSun;
  lagrange(date: DateLike): LunarLagrange;
  moonState(jde: number): State;
  moonEcliptic(T: number): { lon: number; lat: number; dist: number; Lp: number; D: number; M: number; Mp: number; F: number; om: number };
  nutation(T: number): { dpsi: number; deps: number };
  meanObliquity(T: number): number;
  eclToEq(lon: number, lat: number, r: number, eps: number): Vec3;
  collinear(mu?: number): { L1: number; L2: number; L3: number };
  gradOmega(x: number, y: number, z: number, mu?: number): Vec3;
  deltaT(year: number): number;
  jdFrom(date: DateLike): number;
  toJDE(jd: number): number;
  centuries(jde: number): number;
  MU: number;
  M_EARTH: number;
  M_MOON: number;
  G: number;
  GM_TOT: number;
  AU: number;
  J2000: number;
}

export interface MoonOrientation { ra: number; dec: number; W: number }

export interface MoonBody {
  id: 'moon';
  name: string;
  Re: number;
  mu: number;
  spin(date: Date): MoonOrientation;
  orientation(date: Date): MoonOrientation;
  toFixed(r: Vec3, o: MoonOrientation): Vec3;
  toGeodetic(r: Vec3, o: MoonOrientation): { latitude: number; longitude: number; height: number };
}

/** One element set of a lunar orbiter (public/moon/moondata.js): km, degrees, UTC ms, referred to ICRF. */
export interface KeplerSet { epoch: number; a: number; e: number; i: number; raan: number; argp: number; M: number }

export interface AnchoredTrack {
  kind: 'anchored';
  ok: boolean;
  span: { from: number; to: number } | null;
  at(ms: number): State | null;
  ageHours(ms: number): number | null;
  beyond(ms: number): boolean;
  anchorAt(ms: number): KeplerSet | null;
}
