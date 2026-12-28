/* Where the planets are, without a file (CHANGES-FROM-LEGACY.md, L115): the mean orbits and the largest periodic terms of Simon et al.
 * (1994, Astronomy & Astrophysics 282, 663), heliocentric, on J2000's mean equator, for any date the page's clock can show.
 *
 * The tables and the arithmetic are those of ERFA's plan94.c ("Copyright (C) 2013-2023, NumFOCUS Foundation", BSD 3-clause; derived, with
 * permission, from the International Astronomical Union's "Standards of Fundamental Astronomy" library), the tables copied by a script.
 * Its authors give the largest errors in longitude over 1800-2050 as 4 arcsec for Mercury, 5 Venus, 6 the Earth, 17 Mars, 71 Jupiter, 81
 * Saturn, 86 Uranus and 11 Neptune; tests/lib/sky-planets.test.ts measures what is left against JPL's DE440, which the mission planner
 * carries, seen from the Earth. The console does not read DE440 itself: half a megabyte a decade, to move a planet by an arcminute that
 * neither the eye nor a phone's compass can tell. Pure.
 *
 * ERFA's notice: Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following
 * conditions are met: 1 Redistributions of source code must retain the above copyright notice, this list of conditions and the following
 * disclaimer. 2 Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer
 * in the documentation and/or other materials provided with the distribution. 3 Neither the name of the Standards Of Fundamental Astronomy
 * Board, the International Astronomical Union nor the names of its contributors may be used to endorse or promote products derived from this
 * software without specific prior written permission.
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED
 * TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR
 * CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
 * PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
 * LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
 * SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE. */

/* one row a planet, Mercury to Neptune, the Earth and Moon's barycentre the third: the semi-major axis (au), the mean longitude, the
 * eccentricity, the longitude of perihelion, the inclination and the node (degrees, then arcseconds a millennium), and the periodic terms
 * in the axis (KP, CA, SA) and in the longitude (KQ, CL, SL) */
const A = [
  [0.3870983098, 0.0, 0.0],
  [0.7233298200, 0.0, 0.0],
  [1.0000010178, 0.0, 0.0],
  [1.5236793419, 3e-10, 0.0],
  [5.2026032092, 19132e-10, -39e-10],
  [9.5549091915, -0.0000213896, 444e-10],
  [19.2184460618, -3716e-10, 979e-10],
  [30.1103868694, -16635e-10, 686e-10]
];
const DLM = [
  [252.25090552, 5381016286.88982, -1.92789],
  [181.97980085, 2106641364.33548, 0.59381],
  [100.46645683, 1295977422.83429, -2.04411],
  [355.43299958, 689050774.93988, 0.94264],
  [34.35151874, 109256603.77991, -30.60378],
  [50.07744430, 43996098.55732, 75.61614],
  [314.05500511, 15424811.93933, -1.75083],
  [304.34866548, 7865503.20744, 0.21103]
];
const E = [
  [0.2056317526, 0.0002040653, -28349e-10],
  [0.0067719164, -0.0004776521, 98127e-10],
  [0.0167086342, -0.0004203654, -0.0000126734],
  [0.0934006477, 0.0009048438, -80641e-10],
  [0.0484979255, 0.0016322542, -0.0000471366],
  [0.0555481426, -0.0034664062, -0.0000643639],
  [0.0463812221, -0.0002729293, 0.0000078913],
  [0.0094557470, 0.0000603263, 0.0]
];
const PI_ = [
  [77.45611904, 5719.11590, -4.83016],
  [131.56370300, 175.48640, -498.48184],
  [102.93734808, 11612.35290, 53.27577],
  [336.06023395, 15980.45908, -62.32800],
  [14.33120687, 7758.75163, 259.95938],
  [93.05723748, 20395.49439, 190.25952],
  [173.00529106, 3215.56238, -34.09288],
  [48.12027554, 1050.71912, 27.39717]
];
const DINC = [
  [7.00498625, -214.25629, 0.28977],
  [3.39466189, -30.84437, -11.67836],
  [0.0, 469.97289, -3.35053],
  [1.84972648, -293.31722, -8.11830],
  [1.30326698, -71.55890, 11.95297],
  [2.48887878, 91.85195, -17.66225],
  [0.77319689, -60.72723, 1.25759],
  [1.76995259, 8.12333, 0.08135]
];
const OMEGA = [
  [48.33089304, -4515.21727, -31.79892],
  [76.67992019, -10008.48154, -51.32614],
  [174.87317577, -8679.27034, 15.34191],
  [49.55809321, -10620.90088, -230.57416],
  [100.46440702, 6362.03561, 326.52178],
  [113.66550252, -9240.19942, -66.23743],
  [74.00595701, 2669.15033, 145.93964],
  [131.78405702, -221.94322, -0.78728]
];
const KP = [
  [69613, 75645, 88306, 59899, 15746, 71087, 142173, 3086, 0],
  [21863, 32794, 26934, 10931, 26250, 43725, 53867, 28939, 0],
  [16002, 21863, 32004, 10931, 14529, 16368, 15318, 32794, 0],
  [6345, 7818, 15636, 7077, 8184, 14163, 1107, 4872, 0],
  [1760, 1454, 1167, 880, 287, 2640, 19, 2047, 1454],
  [574, 0, 880, 287, 19, 1760, 1167, 306, 574],
  [204, 0, 177, 1265, 4, 385, 200, 208, 204],
  [0, 102, 106, 4, 98, 1367, 487, 204, 0]
];
const CA = [
  [4, -13, 11, -9, -9, -3, -1, 4, 0],
  [-156, 59, -42, 6, 19, -20, -10, -12, 0],
  [64, -152, 62, -8, 32, -41, 19, -11, 0],
  [124, 621, -145, 208, 54, -57, 30, 15, 0],
  [-23437, -2634, 6601, 6259, -1507, -1821, 2620, -2115, -1489],
  [62911, -119919, 79336, 17814, -24241, 12068, 8306, -4893, 8902],
  [389061, -262125, -44088, 8387, -22976, -2093, -615, -9720, 6633],
  [-412235, -157046, -31430, 37817, -9740, -13, -7449, 9644, 0]
];
const SA = [
  [-29, -1, 9, 6, -6, 5, 4, 0, 0],
  [-48, -125, -26, -37, 18, -13, -20, -2, 0],
  [-150, -46, 68, 54, 14, 24, -28, 22, 0],
  [-621, 532, -694, -20, 192, -94, 71, -73, 0],
  [-14614, -19828, -5869, 1881, -4372, -2255, 782, 930, 913],
  [139737, 0, 24667, 51123, -5102, 7429, -4095, -1976, -9566],
  [-138081, 0, 37205, -49039, -41901, -33872, -27037, -12474, 18797],
  [0, 28492, 133236, 69654, 52322, -49577, -26430, -3593, 0]
];
const KQ = [
  [3086, 15746, 69613, 59899, 75645, 88306, 12661, 2658, 0, 0],
  [21863, 32794, 10931, 73, 4387, 26934, 1473, 2157, 0, 0],
  [10, 16002, 21863, 10931, 1473, 32004, 4387, 73, 0, 0],
  [10, 6345, 7818, 1107, 15636, 7077, 8184, 532, 10, 0],
  [19, 1760, 1454, 287, 1167, 880, 574, 2640, 19, 1454],
  [19, 574, 287, 306, 1760, 12, 31, 38, 19, 574],
  [4, 204, 177, 8, 31, 200, 1265, 102, 4, 204],
  [4, 102, 106, 8, 98, 1367, 487, 204, 4, 102]
];
const CL = [
  [21, -95, -157, 41, -5, 42, 23, 30, 0, 0],
  [-160, -313, -235, 60, -74, -76, -27, 34, 0, 0],
  [-325, -322, -79, 232, -52, 97, 55, -41, 0, 0],
  [2268, -979, 802, 602, -668, -33, 345, 201, -55, 0],
  [7610, -4997, -7689, -5841, -2617, 1115, -748, -607, 6074, 354],
  [-18549, 30125, 20012, -730, 824, 23, 1289, -352, -14767, -2062],
  [-135245, -14594, 4197, -4030, -5630, -2898, 2540, -306, 2939, 1986],
  [89948, 2103, 8963, 2695, 3682, 1648, 866, -154, -1963, -283]
];
const SL = [
  [-342, 136, -23, 62, 66, -52, -33, 17, 0, 0],
  [524, -149, -35, 117, 151, 122, -71, -62, 0, 0],
  [-105, -137, 258, 35, -116, -88, -112, -80, 0, 0],
  [854, -205, -936, -240, 140, -341, -97, -232, 536, 0],
  [-56980, 8016, 1012, 1448, -3024, -3710, 318, 503, 3767, 577],
  [138606, -13478, -4964, 1441, -1319, -1482, 427, 1236, -9167, -1918],
  [71234, -41116, 5334, -4935, -1848, 66, 434, -1748, 3780, -701],
  [-47645, 11647, 2166, 3194, 679, 0, -244, -419, -2531, 48]
];

const AS = Math.PI / 648000;                                    // an arcsecond in radians
const SIN_EPS = 0.3977771559319137, COS_EPS = 0.9174820620691818;   // J2000's mean obliquity (IAU 1976)

/** A planet from the Sun, au, on J2000's mean equator, at T Julian centuries of TT from J2000. `np` is 1 Mercury, 2 Venus, 3 the
 *  Earth and Moon's barycentre, 4 Mars, 5 Jupiter, 6 Saturn, 7 Uranus, 8 Neptune. */
export function helio(np: number, T: number): [number, number, number] {
  const n = np - 1, t = T / 10;                                 // millennia
  const poly = (m: number[][]): number => m[n]![0]! + (m[n]![1]! + m[n]![2]! * t) * t;
  const arc = (m: number[][]): number => (3600 * m[n]![0]! + (m[n]![1]! + m[n]![2]! * t) * t) * AS;
  let da = poly(A), dl = arc(DLM);
  const de = poly(E), dp = arc(PI_), di = arc(DINC), dom = arc(OMEGA), dmu = 0.35953620 * t;
  for (let k = 0; k < 8; k++) {
    const a = KP[n]![k]! * dmu, l = KQ[n]![k]! * dmu;
    da += (CA[n]![k]! * Math.cos(a) + SA[n]![k]! * Math.sin(a)) * 1e-7;
    dl += (CL[n]![k]! * Math.cos(l) + SL[n]![k]! * Math.sin(l)) * 1e-7;
  }
  { const a = KP[n]![8]! * dmu; da += t * (CA[n]![8]! * Math.cos(a) + SA[n]![8]! * Math.sin(a)) * 1e-7; }
  for (let k = 8; k < 10; k++) { const l = KQ[n]![k]! * dmu; dl += t * (CL[n]![k]! * Math.cos(l) + SL[n]![k]! * Math.sin(l)) * 1e-7; }
  const am = (dl - dp) % (2 * Math.PI);
  let ae = am + de * Math.sin(am);
  for (let k = 0; k < 10; k++) { const d = (am - ae + de * Math.sin(ae)) / (1 - de * Math.cos(ae)); ae += d; if (Math.abs(d) < 1e-12) break; }
  const at = 2 * Math.atan2(Math.sqrt((1 + de) / (1 - de)) * Math.sin(ae / 2), Math.cos(ae / 2));
  const r = da * (1 - de * Math.cos(ae)), si2 = Math.sin(di / 2), xq = si2 * Math.cos(dom), xp = si2 * Math.sin(dom);
  const tl = at + dp, xsw = Math.sin(tl), xcw = Math.cos(tl), xm2 = 2 * (xp * xcw - xq * xsw), ci2 = Math.cos(di / 2);
  const x = r * (xcw - xm2 * xp), y = r * (xsw + xm2 * xq), z = r * (-xm2 * ci2);
  return [x, y * COS_EPS - z * SIN_EPS, y * SIN_EPS + z * COS_EPS];
}
