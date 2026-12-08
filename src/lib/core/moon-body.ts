// @ts-nocheck - verbatim; the typed surface is MoonBody in ../mission/types.ts
/* The Moon half of public/core/body.js, MOVED VERBATIM (main@4ce1719), lines 97-254, with its one module
   constant (RAD, line 30). The Earth half is src/lib/core/body.ts, which the console runs; this one is the mission
   planner's. tests/lib/lunar-equivalence.test.ts holds it to the classic file bit for bit. */
const RAD = Math.PI/180;

/* ---- the Moon -------------------------------------------------------------
 * Self-contained: no satellite.js, because satellite.js is an Earth library all
 * the way down. Everything below is the IAU/NAIF model, implemented directly.
 *
 * Three ways this is genuinely simpler than the Earth, and one way it is much
 * harder.
 *
 * Simpler: the Moon is a SPHERE. NAIF pck00011.tpc gives
 * BODY301_RADII = (1737.4 1737.4 1737.4) - all three axes equal - so there is
 * no flattening, no prime-vertical radius of curvature, and geodetic latitude
 * is identical to geocentric latitude. Earth's WGS-84 machinery has no analogue
 * here and is not needed.
 *
 * Harder: the rotation. Earth's GMST is a smooth polynomial in time. The Moon's
 * orientation is a polynomial PLUS a 13-term libration series, and that series
 * is not a rounding detail - the leading prime-meridian coefficient is
 * 3.5610 DEGREES, which is 108 km along the lunar equator. Drop it and a ground
 * track lands on the wrong side of a named crater. It is implemented in full.
 */

/* NAIF pck00011.tpc, BODY3_NUT_PREC_ANGLES: the 13 arguments E1..E13, each
   given as (constant, rate) in degrees.
   The rate is per Julian CENTURY, not per day — a trap, because every other
   term in this model is per day. The check that settles it: E1 is the lunar
   node, and -1935.5364525/36525 = -0.052992 deg/day, which is the 18.6-year
   nodal regression. Using the raw number as a daily rate advances the arguments
   36525x too fast and produces a pole ~2 deg out — measured, before it was
   fixed. */
const MOON_E = [
  [125.045,  -1935.5364525000], [250.089,  -3871.0729050000],
  [260.008, 475263.3328725000], [176.625, 487269.6299850000],
  [357.529,  35999.0509575000], [311.589, 964468.4993100000],
  [134.963, 477198.8693250000], [276.617,  12006.3007650000],
  [ 34.226,  63863.5132425000], [ 15.134,  -5806.6093575000],
  [119.743,    131.8406400000], [239.961,   6003.1503825000],
  [ 25.053, 473327.7964200000]
];
/* BODY301_NUT_PREC_RA / _DEC / _PM, degrees. Zeros are real - not every
   argument contributes to every quantity. */
const MOON_DRA = [-3.8787, -0.1204,  0.0700, -0.0172, 0,       0.0072, 0,
                   0,       0,      -0.0052, 0,       0,       0.0043];
const MOON_DDEC = [1.5419,  0.0239, -0.0278,  0.0068, 0,      -0.0029, 0.0009,
                   0,       0,       0.0008, 0,       0,      -0.0009];
const MOON_DPM  = [3.5610,  0.1208, -0.0642,  0.0158, 0.0252, -0.0066, -0.0047,
                  -0.0046,  0.0028,  0.0052,  0.0040,  0.0019, -0.0044];

/* Days from J2000. UTC is used where TDB is meant; the difference is ~70 s,
   which moves W by 13.17635815 deg/day * 70/86400 = 1.1e-5 deg, about 0.3 m on
   the surface. Irrelevant here, and stated rather than hidden. */
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
const moonDays = date => (date.getTime() - J2000_MS)/86400000;

function moonOrientation(date){
  const d = moonDays(date), T = d/36525;
  let ra = 269.9949 + 0.0031*T;
  let dec = 66.5392 + 0.0130*T;
  let W = 38.3213 + 13.17635815*d - 1.4e-12*d*d;
  for(let i=0;i<13;i++){
    const E = (MOON_E[i][0] + MOON_E[i][1]*T) * RAD;    // T: centuries, see above
    if(MOON_DRA[i])  ra  += MOON_DRA[i]  * Math.sin(E);
    if(MOON_DDEC[i]) dec += MOON_DDEC[i] * Math.cos(E);
    if(MOON_DPM[i])  W   += MOON_DPM[i]  * Math.sin(E);
  }
  return { ra: ra*RAD, dec: dec*RAD, W: ((W % 360) + 360) % 360 * RAD };
}

function Moon(){
  /* Inertial (ICRF/J2000 equatorial) -> body-fixed is the standard IAU triple
     rotation Rz(W) . Rx(90-dec) . Rz(90+ra). Written out rather than composed
     from a matrix library so the three angles stay visible. */
  const toFixed = (r, o) => {
    const sa = Math.sin(o.ra + Math.PI/2), ca = Math.cos(o.ra + Math.PI/2);
    const x1 =  ca*r.x + sa*r.y, y1 = -sa*r.x + ca*r.y, z1 = r.z;
    const b  = Math.PI/2 - o.dec, sb = Math.sin(b), cb = Math.cos(b);
    const x2 = x1, y2 =  cb*y1 + sb*z1, z2 = -sb*y1 + cb*z1;
    const sw = Math.sin(o.W), cw = Math.cos(o.W);
    return { x:  cw*x2 + sw*y2, y: -sw*x2 + cw*y2, z: z2 };
  };

  return {
    id: 'moon',
    name: 'Moon',
    symbol: '☾',

    /* A sphere, per pck00011.tpc. Rp === Re is not laziness, it is the model. */
    Re: 1737.4, Rp: 1737.4, flattening: 0, sgp4Re: null,
    /* GM from the Horizons Moon record. Measured directly by tracking, so it
       carries none of G's ~2.2e-5 uncertainty - same argument as lunar.js. */
    mu: 4902.800066,
    J2: 2.034e-4,

    /* The whole orientation, not just the spin angle, because unlike Earth the
       pole itself librates. Callers hand this straight back to toFixed. */
    spin: date => moonOrientation(date),
    orientation: moonOrientation,

    toFixed,

    toGeodetic(r, o){
      const f = toFixed(r, o);
      const m = Math.hypot(f.x, f.y, f.z);
      return { latitude: Math.asin(f.z/m),
               longitude: Math.atan2(f.y, f.x),   // east-positive, IAU
               height: m - 1737.4 };
    },

    /* ENU from a site on a sphere. No ellipsoid term, so this is the textbook
       form rather than Earth's prime-vertical version. */
    lookAngles(site, rFixed){
      const la = site.lat*RAD, lo = site.lon*RAD;
      const rs = 1737.4 + (site.altKm || 0);
      const sx = rs*Math.cos(la)*Math.cos(lo),
            sy = rs*Math.cos(la)*Math.sin(lo),
            sz = rs*Math.sin(la);
      const dx = rFixed.x - sx, dy = rFixed.y - sy, dz = rFixed.z - sz;
      const sl = Math.sin(la), cl = Math.cos(la),
            so = Math.sin(lo), co = Math.cos(lo);
      const e = -so*dx + co*dy;
      const n = -sl*co*dx - sl*so*dy + cl*dz;
      const u =  cl*co*dx + cl*so*dy + sl*dz;
      const rng = Math.hypot(dx, dy, dz);
      return { azimuth: (Math.atan2(e, n) + 2*Math.PI) % (2*Math.PI),
               elevation: Math.asin(u/rng),
               rangeSat: rng };
    },

    /* Mean rotation rate, 13.17635815 deg/day sidereal. The real orientation is
       the IAU polynomial PLUS the libration series, so this is not the
       instantaneous rate - but it is only ever used for the velocity of a
       surface site, and the Moon carries one at about 4.6 m/s against an
       orbiter's 1.56 km/s. The difference is far below anything that reads. */
    omega: 2.6616995e-6,                         // rad/s
    siteFixed: site => {
      const la = site.lat*RAD, lo = site.lon*RAD, rs = 1737.4 + (site.altKm || 0);
      return { x: rs*Math.cos(la)*Math.cos(lo),
               y: rs*Math.cos(la)*Math.sin(lo),
               z: rs*Math.sin(la) };
    },

    /* A synodic lunar day, because that is what governs sunlight at a landing
       site: ~29.53 Earth days, half of it dark. The sidereal rotation period is
       27.32 d and is not the number a surface mission cares about. */
    daySeconds: 29.530589*86400,
    siderealDaySeconds: 27.321661*86400,

    hasAtmosphere: false,
    reentryAltKm: null,

    /* Chang'e-4 in Von Karman crater: the first far-side landing, and the one
       site that makes the Earth-visibility story immediate - from here the
       Earth never rises, which is the entire reason Queqiao exists. */
    defaultSite: { lat: -45.4446, lon: 177.5991, altKm: 0,
                   name: "Chang'e-4", tz: 0 },

    sunSyncBand: null,
    sunSyncDriftDegPerDay: 0
  };
}

export { Moon, moonOrientation };
