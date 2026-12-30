/* The realistic globe (CHANGES-FROM-LEGACY.md, L71): clouds, the air and the sea, drawn over the shipped Blue Marble the way the
 * owner's Blender renders draw them.
 *
 * A chunk of its own (`realism`), asked for by orbit3d when the Layers panel's "Realistic: clouds & atmosphere" surface is chosen
 * (scene/globetex.ts, the mode that says `real`), and never otherwise: the default globe, and every state the ab3d gate draws,
 * is the old page's to the pixel and to the scene graph. While it is on it changes four things, and puts each back exactly when
 * it goes:
 *
 *   - the Earth's material: a shader that keeps the day and night maps the photographic surface already has on the GPU (nothing
 *     is uploaded twice, and every sharper rung sharpen() fetches lands here too, through surface()), and adds the sunlight that
 *     is left after the air (red at the terminator), the shadows of the clouds a little way towards the Sun, the Sun's glint off
 *     open water, the city lights fading in through twilight, and the haze between the ground and the eye;
 *   - a cloud shell 11.5 km up (1.0018 Earth radii), in the Earth's group so it turns with it, under the access ring, the track and
 *     the footprint (1.003, 1.004, 1.006), lit the same way and by its own relief (L108), finer noise laid in when the camera is close
 *     enough to see past the map's texels;
 *   - the atmosphere shell's geometry and material: a wider shell (1.12) whose shader is the sky itself, single-scattered sunlight
 *     along each ray that misses the planet, dark where the Earth's shadow falls on the air, with the soft cyan glow the owner's
 *     compositor laid outside the limb (a blur of 1 % of the frame's height);
 *   - the clear colour: opaque black, because space is black in the renders and the look is graded against it.
 *
 * Every colour goes through the same AgX curve as the close-up's model (scene/look-glsl.ts), against the Sun of the renders
 * (4 W/m2). The land and ocean mask for the glint is drawn here from the same coastlines as the flat map (GT.WORLD), so nothing is
 * downloaded for it. The cloud map is NASA's Blue Marble cloud composite, shipped with the page (src/assets/globe/clouds-*.jpg;
 * scripts/bake/bake-clouds.py makes the sharper rungs from NASA's larger file). */
import {
  BackSide, CanvasTexture, ClampToEdgeWrapping, Color, CustomBlending, LinearFilter, LinearMipmapLinearFilter, LuminanceFormat, Mesh, OneFactor,
  RepeatWrapping, ShaderMaterial, SphereGeometry, Texture, Vector2, Vector3, Vector4, ZeroFactor,
  type BufferGeometry, type Group, type Material, type PerspectiveCamera, type Scene, type WebGLRenderer
} from 'three';
import { EARTH_DIFFUSE, LOOK_COMMON, nearness, SUN_E } from './look-glsl';
import { DETAIL_GLSL, TILE_GLSL, makeDetail } from './realism-detail';
import { makeSky, type SkyHandles } from './realsky';
import { moonState } from '../lib/core/moon';

/** The look's own maps, whatever src/assets/globe holds at build time (but clouds-16384.jpg, which the 4096 and the tiles are baked from, L109), each in the widths it was baked at: the clouds
 *  (clouds-2048.jpg, NASA's own file; sharper ones once baked by scripts/bake/bake-clouds.py), and the sharper night, the land's relief and
 *  the open sea (scripts/bake/bake-realism.py). A map that is not there is a map the look does without. */
const FILES = import.meta.glob(['../assets/globe/{clouds,blackmarble,relief,ocean}-*.{jpg,png,webp}', '!../assets/globe/clouds-16384.jpg'], { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const rungs = (name: string) => Object.entries(FILES)
  .map(([p, url]) => ({ w: +(new RegExp(name + '-(\\d+)\\.').exec(p)?.[1] ?? 0), url }))
  .filter(r => r.w > 0).sort((a, b) => a.w - b.w);
const CLOUD_RUNGS = rungs('clouds'), NIGHT_RUNGS = rungs('blackmarble'), RELIEF_RUNGS = rungs('relief'), OCEAN_RUNGS = rungs('ocean');

export interface LookHandles {
  renderer: WebGLRenderer;
  earth: Mesh;
  earthGroup: Group;
  atmo: Mesh;
  /** the photographic surface's material: the maps, and the Sun direction orbit3d keeps current in it */
  photoMat: ShaderMaterial;
  /** the coastlines (GT.WORLD), for the glint's land and ocean mask */
  world: { features: { geometry: { type: string; coordinates: unknown } }[] };
  /** Save-Data or a slow link: the coarse cloud map, and half the steps through the air */
  lean: boolean;
  /** ask the page for a frame (a map that arrives is a picture that changed) */
  wake?: () => void;
  /** for the realistic sky (realsky.ts, L75): the scene, the sky layers, the page's clock and its star catalogue; without them the
   *  look draws the Earth and its air alone */
  scene?: Scene;
  viz?: SkyHandles['viz'];
  now?: () => Date;
  stars?: () => Promise<string>;
  moonAt?: SkyHandles['moonAt'];
  /** is the close-up the camera (the sky's exposure counts its sunlit model, L83) */
  closeUp?: () => boolean;
}

export interface Look {
  /** the material the Earth wears in place of the photographic one handed in (whose maps it takes) */
  surface(photo: ShaderMaterial): ShaderMaterial;
  /** once a frame, before the render: the Sun, and what depends on the camera */
  frame(cam: PerspectiveCamera): void;
  /** put everything back as it was */
  remove(): void;
}

/** The cloud layer's height, Earth radii (11.5 km). */
const CLOUD_H = 0.0018;
/** The clouds' tiles (L109, scripts/bake/bake-cloud-tiles.py), files of the page's own on GIBS's 512-pixel grid: level 5 is 2 km a pixel, 6 is 1 km. */
const CLOUD_TILE = (z: number, row: number, col: number) => `/clouds/${z}/${row}/${col}.webp`;
const CLOUD_LEVELS = [5, 6];
/** How strongly the cloud map's slopes, taken as the deck's height, turn its light (L108). */
const CLOUD_RELIEF = 1.4;
/** The air's density against the real atmosphere's: the owner's renders sit between half (the latest) and one (January). */
const DENSITY = 0.75;
/** orbit3d's TEX_SLACK: a map is wide enough while its width is within a quarter of what the view needs */
const SLACK = 1.25;
/** City lights, against the full Sun on the ground. */
const NIGHT_GAIN = 0.55;
/** How much of the haze between the ground and the eye is taken out in low orbit, looking down (L112): not at the limb, where the air is the view. */
const CLEAR = 0.4;
/** The relief map's top (GEBCO's white), Earth radii, and how much its slopes are steepened to be seen from orbit. */
const HMAX = 6400 / 6378137;
const RELIEF_K = 6.0;
/** The compositor's glow outside the limb: its strength at the limb, and its width as a share of the frame's height. */
const HALO = 0.24;
const HALO_SHARE = 0.01;

/* The Earth and the cloud shell are spheres of 160 x 96 facets, whose middles lie inside the true sphere by up to 1 - cos 1.46 deg
   (3.3e-4 of the radius, 2 km for the Earth). The sky's shader leaves every ray that meets the true sphere to the Earth's, so between
   the facets' edge and the true limb a sliver was drawn by neither: a dashed dark line along the horizon, seen close up. Each is drawn
   inflated by INFLATE, which covers the true sphere, and its fragments whose ray misses the true sphere are let go: both limbs are
   then the true circle, drawn once. */
const INFLATE = 1.0004;
/** the Rayleigh scale height, 8 km, in Earth radii (look-glsl's H_R) */
const H_R_RADII = 8 / 6378.137;
const smoothstep = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

const VERT = `
uniform float uInflate;
varying vec2 vUv;
varying vec3 vWP;
varying vec3 vWN;
varying vec3 vON;
varying vec3 vEast;
varying vec3 vNorth;
void main(){
  vec3 pos = position * uInflate;
  vUv = uv;
  vWP = (modelMatrix * vec4(pos, 1.0)).xyz;
  vWN = normalize(mat3(modelMatrix) * normal);
  vON = normal;
  /* the local east and north, for the relief's slopes: east is where longitude grows (the sphere's u), north the spin axis's way */
  vec3 n = normalize(normal), e = normalize(vec3(n.z, 0.0, -n.x) + vec3(1e-6, 0.0, 0.0));
  vEast = normalize(mat3(modelMatrix) * e);
  vNorth = normalize(mat3(modelMatrix) * cross(n, e));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`;

/* How near the ray from the eye through this fragment passes to the Earth's centre: the sky's own measure (SKY_FRAG), so that the
   shaders share the limb exactly. A sphere of radius r covers the fragment by (r - r0) over r0's change across a pixel, plus a half:
   that coverage, given to the multisample buffer as alpha (alphaToCoverage), smooths the limb the way the GPU smooths a polygon's edge;
   without multisampling (uA2C 0) the fragment is drawn or not at the half. */
const MEETS = `
uniform float uA2C;
float closest(vec3 wp){
  vec3 C = cameraPosition, D = normalize(wp - C);
  float tca = dot(-C, D);
  return tca > 0.0 ? sqrt(max(dot(C, C) - tca * tca, 0.0)) : length(C);
}
float coverage(float r0, float r){
  float c = clamp((r - r0) / max(fwidth(r0), 1e-7) + 0.5, 0.0, 1.0);
  return uA2C > 0.5 ? c : step(0.5, c);
}`;

/* The clouds over Thailand thinned (CHANGES-FROM-LEGACY.md, L84): NASA's cloud composite is one still picture, and the page's own
   country is its first view, so its land is left clear, an ellipse round 13 N 100.8 E (about 5 degrees of longitude and 8.5 of latitude
   across its half-widths, feathered over 4 more) where the deck keeps an eighth of its cover, its shadows with it. The credit says so. */
const CLOUD_OPACITY = `
uniform float uNear;          /* 1 in low orbit, 0 from farther out than half an Earth radius (L112) */
float cloudOpacity(float v){ return smoothstep(0.08 + 0.04 * uNear, 0.85 - 0.13 * uNear, v); }
float clearSky(vec2 uv){
  vec2 d = vec2((uv.x * 360.0 - 180.0 - 100.8) / 5.0, (uv.y * 180.0 - 90.0 - 13.0) / 8.5);
  float r = length(d);
  return mix(0.12, 1.0, smoothstep(1.0, 1.0 + 4.0 / 6.5, r));
}`;

/* The clouds' value at a point of the sphere's uv: the map's, or a tile's where one has arrived (L109; the window is realism-detail.ts's,
   which says how it is addressed). A tile has no coarser levels, so where a pixel's footprint is long, toward the horizon, the map's
   own are read. cloudEye(foot, uv) is called first: what it works out holds for the fragment. */
const CLOUD_MAP = `${TILE_GLSL}
uniform sampler2D uClouds;
uniform vec2 uCloudTexel;     /* one over the map's width and height */
uniform sampler2D uCloudTiles;
uniform sampler2D uCloudTilesOk;
uniform vec4 uCloudWin;       /* the window's first column and row, its size in tiles, and a tile's span in degrees */
uniform float uCloudTilesOn;
float tileFade = 0.0;
vec2 cloudTexel;              /* the texel of what is read here, the tile's or the map's */
vec2 cloudTile(vec2 uv){      /* a tile's value, and how much of it to take */
  float s = uCloudWin.w, n = uCloudWin.z;
  vec2 t = vec2(mod(uv.x * 360.0 / s - uCloudWin.x, 360.0 / s), (1.0 - uv.y) * 180.0 / s - uCloudWin.y);
  if (t.x < 0.0 || t.y < 0.0 || t.x >= n || t.y >= n) return vec2(0.0);
  vec2 cell = floor(t), slot = mod(cell + uCloudWin.xy, n);
  if (texture2D(uCloudTilesOk, (slot + 0.5) / n).r < 0.5) return vec2(0.0);
  vec2 f = tileAt(uCloudTilesOk, slot, t - cell, n);
  return vec2(texture2D(uCloudTiles, (slot + f) / n).r, smoothstep(0.0, 0.6, min(min(t.x, n - t.x), min(t.y, n - t.y))));
}
void cloudEye(float foot, vec2 uv){
  cloudTexel = uCloudTexel;
  if (uCloudTilesOn < 0.5) return;
  float w = uCloudWin.w / 512.0;                              /* degrees */
  tileFade = 1.0 - smoothstep(2.0, 4.0, foot / radians(w));
  if (tileFade * cloudTile(uv).y > 0.5) cloudTexel = w / vec2(360.0, 180.0);
}
float cloudMap(vec2 uv, float bias){
  float v = texture2D(uClouds, uv, bias).r;
  if (tileFade <= 0.0) return v;
  vec2 t = cloudTile(uv);
  return mix(v, t.x, t.y * tileFade);
}`;

const EARTH_FRAG = `
uniform sampler2D uDay;
${DETAIL_GLSL}
uniform sampler2D uNight;
uniform sampler2D uNight2;
uniform sampler2D uMask;
uniform sampler2D uRelief;
uniform float uUseNight;
uniform float uNight2On;
uniform float uCloudOn;
uniform float uReliefOn;
uniform vec2 uReliefTexel;
uniform float uDensity;
uniform float uExposure;
uniform vec3 uSunW;
uniform vec3 uSunO;
varying vec2 vUv;
varying vec3 vWP;
varying vec3 vWN;
varying vec3 vON;
varying vec3 vEast;
varying vec3 vNorth;
${LOOK_COMMON}
${CLOUD_OPACITY}
${CLOUD_MAP}
${MEETS}
void main(){
  float cover = coverage(closest(vWP), 1.0);   /* past the true limb the sky draws it; on it, both share the pixel */
  if (cover <= 0.0) discard;
  vec3 N = normalize(vWN), L = normalize(uSunW), V = normalize(cameraPosition - vWP);
  float mu = dot(N, L), muv = max(dot(N, V), 0.0);
  vec3 day = dayColor(uDay, vUv);   /* the shipped map, or NASA's 500 m tiles where they have come (realism-detail.ts) */
  /* in low orbit a texel of those tiles spans a pixel or two, and they were shrunk soft: sharpened against the four neighbours (L112) */
  if (uNear > 0.0 && uDetailOn > 0.5) {
    vec2 e = 1.3 * uDetailWin.w / 512.0 / vec2(360.0, 180.0);
    vec3 round4 = dayColor(uDay, vUv + vec2(e.x, 0.0)) + dayColor(uDay, vUv - vec2(e.x, 0.0)) + dayColor(uDay, vUv + vec2(0.0, e.y)) + dayColor(uDay, vUv - vec2(0.0, e.y));
    day = clamp(day + uNear * (day - 0.25 * round4), 0.0, 1.0);
  }
  day = srgbToLinear(day);

  /* the relief: the slopes of the land's height (two texels apart each way, rise over run in Earth radii, steepened to be seen from
     orbit) tilt the normal the sunlight sees, so mountains are lit on one face and shaded on the other, most of all near the
     terminator. The terminator itself and the air's light stay on the sphere. */
  float lit = mu;
  if (uReliefOn > 0.5) {
    float hx = texture2D(uRelief, vUv + vec2(uReliefTexel.x, 0.0)).r - texture2D(uRelief, vUv - vec2(uReliefTexel.x, 0.0)).r;
    float hy = texture2D(uRelief, vUv + vec2(0.0, uReliefTexel.y)).r - texture2D(uRelief, vUv - vec2(0.0, uReliefTexel.y)).r;
    float cl = max(sqrt(max(1.0 - normalize(vON).y * normalize(vON).y, 0.0)), 0.05);
    float sx = hx * ${HMAX} / (4.0 * PI * cl * uReliefTexel.x), sy = hy * ${HMAX} / (2.0 * PI * uReliefTexel.y);
    lit = dot(normalize(N - ${RELIEF_K.toFixed(1)} * (sx * normalize(vEast) + sy * normalize(vNorth))), L);
  }

  /* the cloud overhead, and the one between this point and the Sun: its shadow lands a little way from under it */
  float cloudHere = 0.0, shade = 1.0;
  if (uCloudOn > 0.5) {
    cloudEye(max(length(fwidth(vWP)), 1e-7), vUv);
    cloudHere = cloudOpacity(cloudMap(vUv, 0.0)) * clearSky(vUv);
    vec3 O = normalize(vON), So = normalize(uSunO);
    vec3 Q = normalize(O + So * ${CLOUD_H} / max(dot(O, So), 0.1));
    vec2 duv = vec2(atan(-Q.z, Q.x) - atan(-O.z, O.x), asin(clamp(Q.y, -1.0, 1.0)) - asin(clamp(O.y, -1.0, 1.0)));
    duv.x = mod(duv.x + PI, 2.0 * PI) - PI;
    shade = 1.0 - 0.55 * cloudOpacity(cloudMap(vUv + duv / vec2(2.0 * PI, PI), 0.0)) * clearSky(vUv + duv / vec2(2.0 * PI, PI)) * step(0.0, mu);
  }

  vec3 E = SUN_E * sunTransmit(1.0, mu, uDensity);
  vec3 c = day * ${EARTH_DIFFUSE} * E * max(lit, 0.0) * step(0.0, mu + 0.02) / PI * shade;

  /* the Sun's glint off open water: GGX, roughness 0.3, water's 2 % at normal incidence */
  float ocean = texture2D(uMask, vUv).r;
  if (ocean > 0.01 && mu > 0.0 && muv > 0.0) {
    vec3 Hh = normalize(L + V);
    float NdH = max(dot(N, Hh), 0.0), VdH = max(dot(V, Hh), 0.0);
    float a2 = 0.0081, d = NdH * NdH * (a2 - 1.0) + 1.0, k = 0.045;
    float D = a2 / (PI * d * d);
    float G = (mu / (mu * (1.0 - k) + k)) * (muv / (muv * (1.0 - k) + k));
    float F = 0.02 + 0.98 * pow(1.0 - VdH, 5.0);
    c += ocean * (1.0 - cloudHere) * shade * E * D * G * F / max(4.0 * muv, 1e-3);
  }

  /* city lights, through twilight into the night, dimmed under cloud. The mosaic is the Black Marble, lights over a navy moonlit
     landscape; the lights are what is warm in it, so the red channel picks them out and the night side is left black. */
  if (uUseNight > 0.5) {
    vec3 n = uNight2On > 0.5 ? texture2D(uNight2, vUv).rgb : texture2D(uNight, vUv).rgb;
    c += srgbToLinear(n) * smoothstep(0.08, 0.4, n.r) * ${NIGHT_GAIN} / (1.0 + uNear) * (1.0 - smoothstep(-0.12, 0.02, mu)) * (1.0 - 0.6 * cloudHere);
  }

  vec3 T, S;
  aerial(1.0, muv, mu, -dot(V, L), uDensity * (1.0 - ${CLEAR} * uNear * smoothstep(0.05, 0.4, muv)), T, S);
  c = c * T + SUN_E * S;
  gl_FragColor = vec4(linearToSrgb(agx(c * uExposure, uNear)), cover);
}`;

const CLOUD_FRAG = `
uniform float uCloudOn;
uniform float uDensity;
uniform float uExposure;
uniform vec3 uSunW;
uniform vec3 uSunO;
uniform float uCloudNear;     /* 1 where the view is closer than the map: its texels span more than a pixel */
varying vec2 vUv;
varying vec3 vWP;
varying vec3 vWN;
varying vec3 vON;
${LOOK_COMMON}
${CLOUD_OPACITY}
${CLOUD_MAP}
${MEETS}
/* Gradient noise, about -0.5 to 0.5: a slope at each corner of its lattice, not a value, so no cell shows as a lighter or darker square */
vec3 slopeAt(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx) * 2.0 - 1.0; }
float corner(vec3 i, vec3 f, vec3 c){ return dot(slopeAt(i + c), f - c); }
float gnoise(vec3 x){
  vec3 i = floor(x), f = x - i, s = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(corner(i, f, vec3(0.0, 0.0, 0.0)), corner(i, f, vec3(1.0, 0.0, 0.0)), s.x), mix(corner(i, f, vec3(0.0, 1.0, 0.0)), corner(i, f, vec3(1.0, 1.0, 0.0)), s.x), s.y),
             mix(mix(corner(i, f, vec3(0.0, 0.0, 1.0)), corner(i, f, vec3(1.0, 0.0, 1.0)), s.x), mix(corner(i, f, vec3(0.0, 1.0, 1.0)), corner(i, f, vec3(1.0, 1.0, 1.0)), s.x), s.y), s.z);
}
/* The map's own value, read half a level sharper than the GPU would (L108): the deck is smooth against the ground's detail, and the level
   the GPU picks is the softer of two. Close up, where a texel spans more than a pixel (uCloudNear), through a Catmull-Rom filter, five
   reads in place of one, so the texels' squares do not show. */
float cover(vec2 uv){
  if (uCloudNear < 0.5) return cloudMap(uv, -0.5);
  vec2 st = uv / cloudTexel - 0.5, i = floor(st), f = st - i;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2, c0 = (i - 0.5) * cloudTexel, c12 = (i + 0.5 + w2 / w12) * cloudTexel, c3 = (i + 2.5) * cloudTexel;
  float k = w12.x * w12.y, l = w0.x * w12.y, m = w3.x * w12.y, n = w12.x * w0.y, o = w12.x * w3.y;
  float v = cloudMap(c12, 0.0) * k + cloudMap(vec2(c0.x, c12.y), 0.0) * l + cloudMap(vec2(c3.x, c12.y), 0.0) * m
          + cloudMap(vec2(c12.x, c0.y), 0.0) * n + cloudMap(vec2(c12.x, c3.y), 0.0) * o;
  return clamp(v / (k + l + m + n + o), 0.0, 1.0);
}
/* Close up, the map's texels would show: finer cloud is laid in with noise from 15 km down to 0.15 km, each octave
   turned against the last so that their lattices do not line up into a weave. Each comes in only once its features span several pixels here (foot,
   the footprint of a pixel on the shell; at the 2 to 4 pixels they came in at first, they read as grain), so a whole-globe view draws none
   of it and a grazing view does not alias, and only where they are finer than the map holds itself (from four of its texels down, whole at two).
   puff() is that cloud's own thickness; drift() is how far, in radians east and north, it carries the map's cloud aside, which draws the
   map's soft edges out into wisps in place of speckling them. */
const mat3 TURN = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
float puff(vec3 p, float foot){
  float f = 420.0, amp = 0.5, n = 0.0;
  for (int k = 0; k < 7; k++) {
    float w = smoothstep(4.0, 8.0, 1.0 / (f * foot));
    if (w <= 0.0) break;
    w *= 1.0 - smoothstep(2.0, 4.0, 1.0 / (f * 2.0 * PI * cloudTexel.x));
    if (w > 0.0) n += amp * w * gnoise(p * f + float(k) * 7.3);
    p = TURN * p;
    f *= 2.13; amp *= 0.65;
  }
  return n;
}
vec2 drift(vec3 p, float foot){
  float f = 420.0;
  vec2 d = vec2(0.0);
  for (int k = 0; k < 7; k++) {
    float w = smoothstep(3.5, 7.0, 1.0 / (f * foot));
    if (w <= 0.0) break;
    w *= 1.0 - smoothstep(3.0, 6.0, 1.0 / (f * 2.0 * PI * cloudTexel.x));
    if (w > 0.0) d += 0.75 * w / f * vec2(gnoise(p * f + 23.7), gnoise(p * f + 61.3));
    p = TURN * p;
    f *= 2.13;
  }
  return d;
}
void main(){
  float foot = max(length(fwidth(vWP)), 1e-7);
  cloudEye(foot, vUv);
  vec3 O = normalize(vON), So = normalize(uSunO);
  vec2 at = vUv, round = vec2(2.0 * PI * max(length(O.xz), 0.05), PI);   /* radians on the ground to the map's uv */
  if (uCloudNear > 0.5) at += drift(O, foot) / round;
  float v = cover(at), n = puff(O, foot);
  /* the noise moves the cloud's edge and thins its veils, and leaves clear sky clear */
  float partial = smoothstep(0.03, 0.3, v) * (1.0 - 0.6 * smoothstep(0.55, 1.0, v));
  float a = cloudOpacity(v + 0.95 * n * partial) * clearSky(vUv) * uCloudOn;
  vec3 N = normalize(vWN), L = normalize(uSunW), V = normalize(cameraPosition - vWP);
  /* seen aslant, a cloud deck is crossed over a longer path: thicker toward the limb, as the sky's own clouds are from orbit */
  a = 1.0 - pow(1.0 - a, 1.0 / max(dot(N, V), 0.12));
  a *= coverage(closest(vWP), 1.0 + ${CLOUD_H});   /* the clouds' own true limb */
  if (a < 0.004) discard;
  float mu = dot(N, L);
  /* Past the light, a cloud deck is black over black ground, and adds nothing to see but its edge: 11.5 km up, it stands above the night
     limb as a ragged dark band against the stars (L87). So it fades out as its light goes, gone by 7 degrees past the ground's terminator;
     the Earth's own shading still dims the city lights under it, from the map itself (cloudHere). */
  a *= smoothstep(-0.12, -0.04, mu);
  if (a < 0.004) discard;
  /* white cloud, lit by what is left of the Sun at its height: a deck 11.5 km up sees the Sun 3.4 degrees past the ground's terminator
     (mu -0.06), and no further. It was wrapped to 17 degrees (mu -0.3) for the light inside a cloud, which left a band of grey cloud lit
     over ground already in the dark (L87). */
  /* The deck's own relief (L108): a thicker cloud stands higher and throws back more light. Its opacity is whole from two thirds of the
     map's range up, so lit evenly a deck was one flat white, whatever the map held. The slope is the map's change along the ground
     towards the Sun, over two texels or two pixels, whichever is wider, and close up the finer cloud's; a face towards the Sun is
     brightened and one away shaded, the more the lower the Sun, as the land's relief is. */
  vec3 east = normalize(vec3(O.z, 0.0, -O.x) + vec3(1e-6, 0.0, 0.0)), north = cross(O, east);
  vec2 s = vec2(dot(So, east), dot(So, north));
  float low = length(s);                                     /* the sine of the Sun's distance from overhead */
  s /= max(low, 1e-3);
  float run = max(2.0 * PI * cloudTexel.x, foot) * 2.0;     /* Earth radii */
  vec2 duv = run * s / round;
  float slope = cloudMap(at - duv, -0.5) - cloudMap(at + duv, -0.5);
  if (uCloudNear > 0.5) {
    float e = max(3.0 * foot, 2e-4);
    slope += 1.6 * partial * (n - puff(normalize(O + (east * s.x + north * s.y) * e), foot));
  }
  float relief = clamp(1.0 + (${CLOUD_RELIEF.toFixed(1)} + uNear) * (0.35 + 0.65 * low) * slope, 0.45 - 0.1 * uNear, 1.35);
  float white = mix(0.44, 0.95, smoothstep(0.2, 0.95, v + 0.3 * n * partial));
  /* In low orbit (L112) a deck is seen as the towers and hollows it is: what stands out of the cloud round it (against the map some 15 km
     soft) is whiter and what lies under it greyer, and taller cloud 1.6 to 13 km towards the Sun throws its shadow on it. The map is no
     measured height: its whole range is taken as 16 km, about twice the true, so the shadows can be seen. */
  if (uNear > 0.0) {
    float climb = max(mu, 0.08) / max(low, 0.05), over = 0.0, d = 1.6 / 6378.0;
    for (int k = 0; k < 4; k++) {
      over = max(over, cloudMap(at + d * s / round, 0.0) - v - d * climb * 6378.0 / 16.0);
      d *= 2.0;
    }
    float soft = texture2D(uClouds, at, 1.5 + max(0.0, log2(2.0 * PI * uCloudTexel.x / foot))).r;
    float near = mix(0.24, 0.86, smoothstep(0.15, 1.0, v + 1.6 * (v - soft) + 0.3 * n)) * (1.0 - 0.6 * smoothstep(0.0, 0.3, over));
    white = mix(white, near, uNear);
  }
  vec3 col = white * relief * SUN_E * sunTransmit(1.0 + ${CLOUD_H}, mu, uDensity) * max((mu + 0.06) / 1.06, 0.0) / PI;
  vec3 T, S;
  aerial(1.0 + ${CLOUD_H}, max(dot(N, V), 0.0), mu, -dot(V, L), uDensity * (1.0 - ${CLEAR} * uNear * smoothstep(0.05, 0.4, dot(N, V))), T, S);
  col = col * T + SUN_E * S;
  gl_FragColor = vec4(linearToSrgb(agx(col * uExposure, uNear)), a);
}`;

const SKY_VERT = `
varying vec3 vWP;
void main(){
  vWP = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = `
uniform float uNear;
uniform vec3 uSunW;
uniform float uDensity;
uniform float uExposure;
uniform float uHalo;
uniform float uHaloK;
varying vec3 vWP;
${LOOK_COMMON}
void main(){
  vec3 C = cameraPosition, D = normalize(vWP - C), L = normalize(uSunW);
  float tca = dot(-C, D);
  /* A ray that meets the planet is drawn as the limb's own sky: behind the Earth that is hidden by the Earth's depth, and on the
     limb's edge, where the Earth covers only part of a pixel, it fills the rest (it was discarded, and the black of space showed) */
  float r0 = max(tca > 0.0 ? sqrt(max(dot(C, C) - tca * tca, 0.0)) : length(C), 1.0);
  float cosT = dot(D, L);
  vec3 sky = vec3(0.0);
  if (r0 < R_TOP) {
    /* Rayleigh, marched across the tangent point, where the air along the ray is a Gaussian of width sqrt(r0 H) */
    float span = 3.5 * sqrt(r0 * H_R), ds = 2.0 * span / float(STEPS);
    for (int i = 0; i < STEPS; i++) {
      float t = tca - span + (float(i) + 0.5) * ds;
      if (t < 0.0) continue;
      vec3 p = C + D * t;
      float r = length(p);
      vec3 up = p / r;
      float toEye = -dot(up, D);
      vec3 Tv = exp(-uDensity * (BETA_R * chapman(r, toEye, H_R) + BETA_M_EXT * chapman(r, toEye, H_M)));
      sky += BETA_R * (uDensity * exp(-(r - 1.0) / H_R)) * sunTransmit(r, dot(up, L), uDensity) * Tv * ds;
    }
    sky *= phaseR(cosT);
    /* the aerosol, at the tangent point: its column is narrower than the steps */
    vec3 pt = C + D * max(tca, 0.0);
    float rt = length(pt);
    float odM = uDensity * 2.0 * H_M * exp(-(rt - 1.0) / H_M) * sqrt(1.5707963 * rt / H_M);
    vec3 Tv = exp(-uDensity * (BETA_R * chapman(rt, 0.0, H_R) + BETA_M_EXT * chapman(rt, 0.0, H_M)));
    sky += BETA_M * odM * phaseM(cosT) * sunTransmit(rt, dot(pt / rt, L), uDensity) * Tv;
    sky *= SUN_E;
  }
  /* the compositor's glow: a blur of the lit disc, so it is as wide as 1 % of the frame at the limb's distance */
  float sigma = uHaloK * max(tca, 0.02);
  vec3 limb = normalize(C + D * max(tca, 0.0));
  float h = r0 - 1.0;
  sky += uHalo * vec3(0.316, 0.856, 1.0) * exp(-0.5 * h * h / (sigma * sigma)) * smoothstep(-0.2, 0.35, dot(limb, L));
  gl_FragColor = vec4(linearToSrgb(agx(sky * uExposure, uNear)), 0.0);
}`;

/** The land and ocean mask for the glint: 1 over open water, from the coastlines the flat map is drawn with. */
function oceanMask(world: LookHandles['world']): CanvasTexture {
  const W = 2048, H = 1024, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const px = (lon: number) => (lon + 180) / 360 * W, py = (lat: number) => (90 - lat) / 180 * H;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.beginPath();
  for (const f of world.features) {
    const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as number[][][][];
    for (const poly of polys) for (const ring of poly) {
      ring.forEach((p, i) => i ? g.lineTo(px(p[0]!), py(p[1]!)) : g.moveTo(px(p[0]!), py(p[1]!)));
      g.closePath();
    }
  }
  /* a hair of shore around the coasts: a glint on a beach reads as a misplaced coastline */
  g.fillStyle = '#000'; g.fill();
  g.strokeStyle = '#000'; g.lineWidth = 2.5; g.stroke();
  const t = new CanvasTexture(c);
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
  return t;
}

export function makeLook(h: LookHandles): Look {
  const sunW = new Vector3(1, 0, 0), sunO = new Vector3(1, 0, 0);
  const steps = h.lean ? 6 : 12;
  /* uniforms the three materials share: one object each, so one write reaches all of them */
  const u = {
    uSunW: { value: sunW }, uSunO: { value: sunO }, uDensity: { value: DENSITY }, uExposure: { value: 1 }, uNear: { value: 0 },
    uClouds: { value: null as Texture | null }, uCloudOn: { value: 0 }, uCloudTexel: { value: new Vector2(1 / 2048, 1 / 1024) },
    uHalo: { value: HALO }, uHaloK: { value: 0.0077 }
  };
  const mask = oceanMask(h.world);
  /* the limb is smoothed through the multisample buffer when there is one (see MEETS) */
  let a2c = false;
  try { const gl = h.renderer.getContext(); a2c = (gl.getParameter(gl.SAMPLES) || 0) > 0; } catch { /* no context to ask: drawn hard */ }
  /* until the cloud map arrives, the sampler is bound to the mask rather than to nothing (see applyPhoto: undefined on some drivers) */
  u.uClouds.value = mask;

  /* NASA's 500 m tiles for the ground in view close up (realism-detail.ts): not on a lean connection; a smaller window on a phone */
  let coarse = false;
  try { coarse = matchMedia('(pointer: coarse)').matches; } catch { /* no media queries: a desktop */ }
  const detail = h.lean ? null : makeDetail(h.renderer, { small: coarse, wake: h.wake });
  /* the sky beyond the Earth (realsky.ts): only when the page has handed in the scene, its clock and its catalogue */
  const sky = h.scene && h.now && h.stars
    ? makeSky({
        scene: h.scene, renderer: h.renderer, viz: h.viz ?? null, now: h.now, stars: h.stars, sunW, small: coarse, lean: h.lean, wake: h.wake, closeUp: h.closeUp,
        /* the Moon pages' own Moon (lib/core/moon: ELP-2000/82B, and the IAU's pole, prime meridian and libration) */
        moonAt: h.moonAt ?? ((d: Date) => { const m = moonState(d); return { eciKm: m.eci, pole: m.poleEci, prime: m.primeEci }; })
      })
    : null;
  /* the clouds' own tiles (L109), on the ground's grid, over whichever map this device has: also on a phone, whose map stops at 4096. Asked for
     by the 8192's texel whatever the map is, since the shader's fade shows them only from two of their own texels a pixel */
  const cloudTiles = h.lean ? null : makeDetail(h.renderer, { small: coarse, wake: h.wake },
    { url: CLOUD_TILE, levels: CLOUD_LEVELS, baseKm: 40075 / 8192, grey: true });
  const ct = cloudTiles?.uniforms;
  const cloudU = {
    uClouds: u.uClouds, uCloudTexel: u.uCloudTexel, uCloudTiles: ct?.uDetail ?? { value: mask }, uCloudTilesOk: ct?.uDetailOk ?? { value: mask },
    uCloudWin: ct?.uDetailWin ?? { value: new Vector4(0, 0, 8, 9) }, uCloudTilesOn: ct?.uDetailOn ?? { value: 0 }
  };
  const earthMat = new ShaderMaterial({
    uniforms: {
      uDay: { value: null }, uNight: { value: null }, uUseNight: { value: 0 }, uMask: { value: mask },
      uNight2: { value: mask }, uNight2On: { value: 0 }, uRelief: { value: mask }, uReliefOn: { value: 0 }, uReliefTexel: { value: new Vector2(1, 1) },
      ...cloudU, uCloudOn: u.uCloudOn, uSunW: u.uSunW, uSunO: u.uSunO, uDensity: u.uDensity, uExposure: u.uExposure, uNear: u.uNear,
      uInflate: { value: INFLATE }, uA2C: { value: a2c ? 1 : 0 },
      ...(detail ? detail.uniforms : { uDetail: { value: mask }, uDetailOk: { value: mask }, uDetailWin: { value: new Vector4(0, 0, 8, 9) }, uDetailOn: { value: 0 } })
    },
    vertexShader: VERT, fragmentShader: EARTH_FRAG, extensions: { derivatives: true },
    /* the limb's coverage to the multisample buffer, the colour as it is, and the canvas's alpha left opaque */
    alphaToCoverage: a2c, blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
  });
  const eu = earthMat.uniforms as Record<string, { value: unknown }>;
  const cloudGeo = new SphereGeometry(1 + CLOUD_H, 160, 96);
  const cloudMat = new ShaderMaterial({
    uniforms: { ...cloudU, uCloudOn: u.uCloudOn, uSunW: u.uSunW, uSunO: u.uSunO, uCloudNear: { value: 0 },
      uDensity: u.uDensity, uExposure: u.uExposure, uNear: u.uNear, uInflate: { value: INFLATE }, uA2C: { value: a2c ? 1 : 0 } },
    vertexShader: VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false,
    extensions: { derivatives: true }
  });
  const clouds = new Mesh(cloudGeo, cloudMat);
  clouds.name = 'realism-clouds';
  /* before the country borders (L114, scene/borders3d.ts), which lie on them, and the catalogue's dots, which are above them; after the sky,
     which is added to what is there and would wash out the clouds along the limb */
  clouds.renderOrder = -.5;
  h.atmo.renderOrder = -.6;
  h.earthGroup.add(clouds);

  const skyGeo = new SphereGeometry(1.12, 96, 64);
  const skyMat = new ShaderMaterial({
    uniforms: { uSunW: u.uSunW, uDensity: u.uDensity, uExposure: u.uExposure, uNear: u.uNear, uHalo: u.uHalo, uHaloK: u.uHaloK },
    defines: { STEPS: steps },
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: BackSide, transparent: true, depthWrite: false,
    /* added to the black of space, and the canvas's alpha left as it is */
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor
  });
  const atmoGeo0 = h.atmo.geometry as BufferGeometry, atmoMat0 = h.atmo.material as Material;
  h.atmo.geometry = skyGeo;
  h.atmo.material = skyMat;

  const clear0 = new Color(), alpha0 = h.renderer.getClearAlpha();
  h.renderer.getClearColor(clear0);
  h.renderer.setClearColor(0x000000, 1);

  /* The maps (L98: sized to the view, as the ground is): each map's rung is the narrowest whose width, with orbit3d's slack of 1.25,
     covers what the view needs, the texels round the equator that put one under a pixel at the nearest ground (need() below,
     orbit3d's texNeed from the camera the look is drawn with, so POV, the close-up and Onboard, near the ground or through a narrow
     lens, ask for the widest). A sharper rung is fetched once the need has stood still for 400 ms, and the map never steps down: one
     already on the GPU costs nothing more to keep, and the one it replaces is let go. Capped by the GPU, and at 4096 on a phone or a
     tablet (a coarse pointer), whose memory the full set (some 300 MB of textures at 8192) would crowd; on a lean link the narrowest
     rung, whatever the view. The relief and the sharp sea come only at 8192 and wait until the view needs more than a 4096 gives (the
     point the ground's own ladder steps to 8192): until then the coastlines' mask stands in for the sea and the ground is drawn
     without relief, which from that far is under a pixel; on a phone or a lean link they are not fetched at all. The two one-channel
     maps go to the GPU as one channel. Until a map arrives its sampler is bound to the mask rather than to nothing (see applyPhoto:
     undefined on some drivers), and the look does without it. A rung that fails to load is not asked for again. */
  let gone = false, cloudW = 0;
  const textures: Texture[] = [];
  let small = false;
  try { small = matchMedia('(pointer: coarse)').matches; } catch { /* no media queries: a desktop */ }
  const maxTex = Math.min(h.renderer.capabilities.maxTextureSize || 4096, small ? 4096 : 8192);
  const ladder = (rs: { w: number; url: string }[], cap: number, wrapS: number, done: (t: Texture, im: HTMLImageElement) => void,
                  grey = false, from = 0) => {
    const fit = rs.filter(r => r.w <= cap);
    let have: Texture | null = null, w = 0, busy = false;
    const dead = new Set<number>();
    /* true while a sharper rung waits for the view to stand still */
    return (need: number, steady: boolean): boolean => {
      if (busy || !fit.length || need <= from) return false;
      const r = h.lean ? fit[0]! : fit.find(x => x.w * SLACK >= need) ?? fit[fit.length - 1]!;
      if (r.w <= w || dead.has(r.w)) return false;
      if (w && !steady) return true;
      busy = true;
      const im = new Image();
      im.decoding = 'async';
      im.onerror = () => { busy = false; dead.add(r.w); };
      im.onload = () => {
        busy = false;
        if (gone) return;
        const t = new Texture(im);
        if (grey) t.format = LuminanceFormat;
        t.wrapS = wrapS as typeof t.wrapS; t.wrapT = ClampToEdgeWrapping;
        t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
        t.anisotropy = h.renderer.capabilities.getMaxAnisotropy();
        t.needsUpdate = true;
        textures.push(t);
        done(t, im);
        if (have) { textures.splice(textures.indexOf(have), 1); have.dispose(); }
        have = t; w = r.w;
        h.wake?.();
      };
      im.src = r.url;
      return false;
    };
  };
  const BEYOND_2048 = 2048 * SLACK, BEYOND_4096 = 4096 * SLACK;
  /* L101: the Black Marble's narrowest rung is a 4096, so it waits until the view needs more than a 2048 of the night: until then the
     ground's own city lights (citylights-2048, which the globe fetches anyway and the shader reads while uNight2On is 0) are as sharp as
     the view can show, and the opening view is spared 0.57 MB */
  const maps = [
    /* one channel: the shaders read .r. Off a lean link the first is the 4096 (L108): as WebP it weighs about what the 2048 does */
    ladder(h.lean ? CLOUD_RUNGS : CLOUD_RUNGS.filter(r => r.w > 2048), maxTex, RepeatWrapping, (t, im) => {
      u.uClouds.value = t; u.uCloudOn.value = 1; cloudW = im.naturalWidth;
      u.uCloudTexel.value.set(1 / im.naturalWidth, 1 / im.naturalHeight);
    }, true),
    ladder(NIGHT_RUNGS, maxTex, ClampToEdgeWrapping, t => { eu.uNight2!.value = t; eu.uNight2On!.value = 1; }, false, BEYOND_2048)
  ];
  if (!h.lean) maps.push(
    ladder(RELIEF_RUNGS, maxTex, RepeatWrapping, (t, im) => {
      eu.uRelief!.value = t; (eu.uReliefTexel!.value as Vector2).set(1 / im.naturalWidth, 1 / im.naturalHeight); eu.uReliefOn!.value = 1;
    }, true, BEYOND_4096),
    ladder(OCEAN_RUNGS, maxTex, ClampToEdgeWrapping, t => { eu.uMask!.value = t; }, true, BEYOND_4096));
  let needWas = -1, stillAt = 0, skySharp = false;
  /** texels round the equator the view needs (orbit3d's texNeed): the pixels a radian makes at the middle of the view, round the
   *  circle, over the camera's height above the ground in Earth radii; in steps of a sixteenth of an octave, so a camera that drifts
   *  (POV's, riding the craft) is still once its need has */
  const need = (cam: PerspectiveCamera): number => {
    const hPx = h.renderer.domElement.height || 0, d = cam.position.length();
    if (!(hPx > 0) || !(d >= 1)) return 0;                 /* no buffer yet, or a camera not yet placed */
    const f = hPx / 2 / Math.tan(cam.fov * Math.PI / 360);
    return 2 ** (Math.round(Math.log2(2 * Math.PI * f / Math.max(d - 1, 1e-3)) * 16) / 16);
  };
  const size = (cam: PerspectiveCamera) => {
    const n = need(cam), ts = performance.now();
    cloudMat.uniforms.uCloudNear!.value = cloudW && n > cloudW ? 1 : 0;
    if (n !== needWas) { needWas = n; stillAt = ts; }
    const steady = ts - stillAt >= 400;
    let waiting = false;
    for (const m of maps) waiting = m(n, steady) || waiting;
    /* L101: the sky's sharp Milky Way comes with the relief and the sharp sea, once the view needs more than a 4096 and has stood still */
    if (sky && !skySharp && n > BEYOND_4096) { if (steady) skySharp = sky.sharpen(); else waiting = true; }
    /* a sharper map waits for the view to stand still: a frame later, to see whether it has */
    if (waiting) h.wake?.();
  };

  return {
    surface(photo) {
      earthMat.uniforms.uDay!.value = photo.uniforms.dayMap!.value;
      earthMat.uniforms.uNight!.value = photo.uniforms.nightMap!.value;
      earthMat.uniforms.uUseNight!.value = photo.uniforms.useNight!.value;
      return earthMat;
    },
    frame(cam) {
      sunW.copy(h.photoMat.uniforms.sunDir!.value as Vector3).normalize();
      /* the Sun in the Earth's own frame: undo the group's turn by GMST about the spin axis */
      const a = -h.earthGroup.rotation.y, ca = Math.cos(a), sa = Math.sin(a);
      sunO.set(ca * sunW.x + sa * sunW.z, sunW.y, -sa * sunW.x + ca * sunW.z);
      clouds.visible = h.earth.visible;
      if (h.earth.visible) size(cam);
      /* the 500 m tiles are for the ground in view: none is asked for while the planet is switched off */
      for (const d of [detail, cloudTiles]) {
        if (h.earth.visible) d?.frame(cam, h.earthGroup.rotation.y, h.renderer.domElement.height || 800);
        else if (d) d.uniforms.uDetailOn.value = 0;
      }
      sky?.frame(cam);
      /* orbit3d hides its thin rim from a camera under 1.03 R in POV or the close-up; this sky is the air itself, seen from inside */
      h.atmo.visible = h.earth.visible;
      u.uHaloK.value = 2 * HALO_SHARE * Math.tan(cam.fov * Math.PI / 360);
      /* The compositor's glow stands for air too thin to resolve: once the Rayleigh layer's height spans a few pixels at the limb (close
         up, in POV and the close-up) the march draws it itself, and the glow, a fixed share of the frame, would be a stripe beside it */
      const d2 = cam.position.lengthSq();
      u.uNear.value = nearness(Math.sqrt(d2));
      if (d2 > 1.0001) {
        const px = h.renderer.domElement.height || 800;
        const hPx = (H_R_RADII / Math.sqrt(d2 - 1)) / ((cam.fov * Math.PI / 180) / px);
        u.uHalo.value = HALO * (1 - smoothstep(1.5, 4.0, hPx));
      }
    },
    remove() {
      gone = true;
      if (h.earth.material === earthMat) h.earth.material = h.photoMat;
      h.atmo.renderOrder = 0;
      h.atmo.geometry = atmoGeo0;
      h.atmo.material = atmoMat0;
      h.earthGroup.remove(clouds);
      h.renderer.setClearColor(clear0, alpha0);
      detail?.dispose();
      cloudTiles?.dispose();
      sky?.remove();
      for (const x of [earthMat, cloudMat, skyMat, cloudGeo, skyGeo, mask, ...textures]) x.dispose();
    }
  };
}
