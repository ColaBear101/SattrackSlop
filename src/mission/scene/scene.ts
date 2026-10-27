/* The map view: the Earth, the Moon, the trajectory and the craft, in three.js. Imperative, as the console's globe is; the page
   hands it data (setTrajectory, setTime) and it draws.

   Units and axes are the console's: one Earth radius (6378.137 km) is one unit, and an inertial vector (x, y, z) is drawn at
   (x, z, −y), so +y is the north pole and the Earth turns about it by GMST. The frame is the planner's (mean equator and equinox
   of date), which GMST is measured in.

   Frames are drawn on demand: when the camera moves, the clock moves, or the data change. An idle view draws nothing. */
import * as T from './three';
import type { Vec3 } from '../../lib/types';
import type { Segment, Trajectory } from '../../lib/mission/patched';
import { craftAt } from '../../lib/mission/patched';
import { R_EARTH, R_MOON, SOI_MOON, GM_EARTH, GM_MOON } from '../../lib/mission/bodies';
import { elements, sample, timeFromPeri, type Elements } from '../../lib/mission/conic';
import { lunar, moonAt, moonPos, moonBody } from '../../lib/mission/ephem';
import { j2000ToModMatrix } from '../../lib/mission/frames';
import { Labels } from './labels';
import { gstime } from 'satellite.js';
import marbleUrl from '../../assets/globe/bluemarble-2048.jpg?url';

const U = 1 / R_EARTH;
const toScene = (v: Vec3): T.Vector3 => new T.Vector3(v.x * U, v.z * U, -v.y * U);
const TWO_PI = 2 * Math.PI;

export interface SceneColors { earthArc: string; moonArc: string; planned: string; marker: string; soi: string; moonOrbit: string }

export class MissionScene {
  readonly renderer: T.WebGLRenderer;
  readonly scene = new T.Scene();
  readonly camera: T.PerspectiveCamera;
  readonly controls: InstanceType<typeof T.OrbitControls>;
  readonly labels: Labels;
  #earth: T.Mesh;
  #moon: T.Mesh;
  #soi: T.Mesh;
  #sun = new T.DirectionalLight(0xffffff, 1.15);
  #paths = new T.Group();
  #moonOrbit: T.Line | null = null;
  #craft: T.Points;
  #dirty = true;
  #raf = 0;
  #trajectory: Trajectory | null = null;
  #seg = -2;
  #time = 0;
  #moonOrbitFor = NaN;
  #focus: 'earth' | 'moon' | 'craft' = 'earth';
  #focusAt = new T.Vector3();
  /** where the Moon is drawn this frame */
  #moonScene = new T.Vector3();
  #tmp = new T.Vector3();
  #colors: SceneColors;
  #getTime: () => number;
  #onFrame: (() => void) | null = null;
  #ro: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, overlay: HTMLElement, getTime: () => number, colors: SceneColors) {
    this.#getTime = getTime;
    this.#colors = colors;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setClearColor(0x05090c, 1);
    this.renderer.outputEncoding = T.sRGBEncoding;
    this.camera = new T.PerspectiveCamera(45, 1, 1e-4, 2e4);
    this.camera.position.set(2.2, 1.6, 3.4);
    this.controls = new T.OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 1.08;
    this.controls.maxDistance = 600;
    this.controls.addEventListener('change', () => this.request());

    this.scene.add(new T.AmbientLight(0xffffff, 0.16));
    this.scene.add(this.#sun);

    const tex = new T.TextureLoader().load(marbleUrl, () => this.request());
    tex.encoding = T.sRGBEncoding;
    this.#earth = new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.MeshPhongMaterial({ map: tex, shininess: 6 }));
    this.scene.add(this.#earth);

    this.#moon = new T.Mesh(new T.SphereGeometry(R_MOON * U, 64, 48), new T.MeshPhongMaterial({ map: proceduralMoon(), shininess: 2 }));
    this.#moon.matrixAutoUpdate = false;
    this.scene.add(this.#moon);
    this.#soi = new T.Mesh(new T.SphereGeometry(SOI_MOON * U, 48, 32),
      new T.MeshBasicMaterial({ color: new T.Color(colors.soi), transparent: true, opacity: 0.06, depthWrite: false, side: T.BackSide }));
    this.scene.add(this.#soi);

    const cg = new T.BufferGeometry();
    cg.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
    this.#craft = new T.Points(cg, new T.PointsMaterial({ color: new T.Color(colors.marker), size: 9, sizeAttenuation: false, depthTest: false }));
    this.#craft.renderOrder = 10;
    this.scene.add(this.#craft);
    this.scene.add(this.#paths);

    this.labels = new Labels(overlay);
    this.#ro = new ResizeObserver(() => this.#resize());
    this.#ro.observe(canvas);
    this.#resize();
  }

  /** ask for a frame */
  request(): void {
    this.#dirty = true;
    if (!this.#raf) this.#raf = requestAnimationFrame(this.#loop);
  }
  onFrame(f: () => void): void { this.#onFrame = f; }

  setColors(c: SceneColors): void {
    this.#colors = c;
    (this.#craft.material as T.PointsMaterial).color.set(c.marker);
    (this.#soi.material as T.MeshBasicMaterial).color.set(c.soi);
    this.#rebuildPaths();
    this.#moonOrbitFor = NaN;
    this.request();
  }

  setFocus(f: 'earth' | 'moon' | 'craft'): void {
    this.#focus = f;
    const at = this.#focusPoint();
    const d = this.camera.position.clone().sub(this.controls.target);
    /* a body seen from a sensible distance: the Earth whole, the Moon whole, the craft close */
    const want = f === 'earth' ? 3.6 : f === 'moon' ? 1.4 : 0.25;
    d.setLength(Math.max(want, Math.min(d.length(), want * 4)));
    this.controls.target.copy(at);
    this.camera.position.copy(at).add(d);
    this.#focusAt.copy(at);
    this.controls.minDistance = f === 'earth' ? 1.08 : f === 'moon' ? R_MOON * U * 1.08 : 0.01;
    this.request();
  }

  setTrajectory(tr: Trajectory | null): void {
    this.#trajectory = tr;
    this.#rebuildPaths();
    this.request();
  }

  dispose(): void {
    cancelAnimationFrame(this.#raf);
    this.#ro.disconnect();
    this.controls.dispose();
    this.labels.dispose();
    this.scene.traverse(o => {
      const m = o as T.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as T.MeshPhongMaterial | T.MeshPhongMaterial[] | undefined;
      for (const x of Array.isArray(mat) ? mat : mat ? [mat] : []) { x.map?.dispose(); x.dispose(); }
    });
    this.renderer.dispose();
  }

  /* ---- the frame ------------------------------------------------------------------------------------------------------ */

  /* A frame is drawn when one was asked for, while the camera still glides (OrbitControls' damping), and while the clock moves;
     with none of them the loop stops, and an idle view costs nothing until the next request. */
  #loop = (): void => {
    this.#raf = 0;
    const t = this.#getTime();
    const moved = t !== this.#time;
    if (moved) { this.#time = t; this.#dirty = true; }
    const damping = this.controls.update();
    if (this.#dirty || damping) {
      this.#dirty = false;
      this.#place(t);
      this.renderer.render(this.scene, this.camera);
      this.labels.place(this.camera, this.renderer.domElement, this.#moonScene, R_MOON * U);
      this.#onFrame?.();
    }
    if (damping || moved) this.#raf = requestAnimationFrame(this.#loop);
  };

  #resize(): void {
    const c = this.renderer.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.request();
  }

  #focusPoint(): T.Vector3 {
    if (this.#focus === 'moon') return toScene(moonPos(this.#time || this.#getTime()));
    if (this.#focus === 'craft' && this.#trajectory) {
      const c = craftAt(this.#trajectory, this.#time || this.#getTime(), moonAt);
      if (c) return toScene(c.geo.r);
    }
    return new T.Vector3();
  }

  /** move what moves to the instant t, and keep the camera with a moving focus */
  #place(t: number): void {
    const date = new Date(t);
    this.#earth.rotation.y = gmst(t);
    const sun = lunar.sun(date);
    const sd = toScene(sun).normalize().multiplyScalar(50);
    this.#sun.position.copy(sd);
    const m = moonPos(t), ms = toScene(m);
    this.#moonScene.copy(ms);
    this.#placeMoon(t, ms);
    this.#soi.position.copy(ms);
    if (!(Math.abs(t - this.#moonOrbitFor) < 6 * 3600e3)) this.#buildMoonOrbit(t);
    /* the craft */
    const pos = this.#craft.geometry.getAttribute('position') as T.BufferAttribute;
    const c = this.#trajectory ? craftAt(this.#trajectory, t, moonAt) : null;
    /* the arc the craft is on decides how a lunar arc is drawn (about the Moon now, or as flown): redraw when it changes */
    const seg = this.#trajectory ? this.#trajectory.segments.findIndex(g => t >= g.t0 && t <= g.t1) : -1;
    if (seg !== this.#seg) { this.#seg = seg; this.#rebuildPaths(); }
    this.#craft.visible = !!c;
    if (c) { const p = toScene(c.geo.r); pos.setXYZ(0, p.x, p.y, p.z); pos.needsUpdate = true; this.#craft.geometry.computeBoundingSphere(); }
    /* a moving focus carries the camera with it */
    if (this.#focus !== 'earth') {
      const at = this.#focusPoint();
      const d = at.clone().sub(this.#focusAt);
      if (d.lengthSq() > 0) { this.camera.position.add(d); this.controls.target.add(d); this.#focusAt.copy(at); }
    }
    /* lunar arcs the craft is on are drawn about the Moon where it is now: a closed lunar orbit stays round */
    this.#placeMoonRelative(ms);
    this.labels.set('moon', 'Moon', ms, 'body');
  }

  /** The Moon's face: the IAU orientation (body.js), which is referred to ICRF, precessed to the mean frame of date and
   *  turned into the scene's axes. The sphere's own x axis is the prime meridian (the middle of the near side) and its y
   *  axis the north pole, which is the body-fixed frame drawn with the scene's (x, z, −y). */
  #placeMoon(t: number, at: T.Vector3): void {
    const o = moonBody().orientation(new Date(t));
    /* body-fixed → ICRF: the transpose of Rz(W)·Rx(90° − dec)·Rz(90° + ra) */
    const rz = (a: number) => new T.Matrix4().makeRotationZ(a), rx = (a: number) => new T.Matrix4().makeRotationX(a);
    const toFixed = rz(-o.W).multiply(rx(-(Math.PI / 2 - o.dec))).multiply(rz(-(Math.PI / 2 + o.ra)));
    const toIcrf = toFixed.clone().transpose();
    const p = j2000ToModMatrix(t);
    const P = new T.Matrix4().set(p[0], p[1], p[2], 0, p[3], p[4], p[5], 0, p[6], p[7], p[8], 0, 0, 0, 0, 1);
    const S = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
    const R = S.clone().multiply(P).multiply(toIcrf).multiply(S.clone().transpose());
    this.#moon.matrix.copy(R).setPosition(at);
    this.#moon.matrixWorldNeedsUpdate = true;
  }

  #buildMoonOrbit(t: number): void {
    this.#moonOrbitFor = t;
    if (this.#moonOrbit) { this.scene.remove(this.#moonOrbit); this.#moonOrbit.geometry.dispose(); (this.#moonOrbit.material as T.LineBasicMaterial).dispose(); }
    const pts: T.Vector3[] = [];
    for (let k = 0; k <= 240; k++) pts.push(toScene(moonPos(t + (k - 120) * 3 * 3600e3)));
    const g = new T.BufferGeometry().setFromPoints(pts);
    this.#moonOrbit = new T.Line(g, new T.LineBasicMaterial({ color: new T.Color(this.#colors.moonOrbit), transparent: true, opacity: 0.45 }));
    this.scene.add(this.#moonOrbit);
  }

  /* ---- the trajectory ------------------------------------------------------------------------------------------------- */

  /** lines per arc; an arc about the Moon is kept as selenocentric points and placed each frame */
  #moonRel: { line: T.Line; rel: Float32Array }[] = [];
  /** the labels of those arcs (their Pe and Ap), kept as offsets from the Moon and placed with them */
  #moonRelLabels: { id: string; off: T.Vector3 }[] = [];

  #rebuildPaths(): void {
    for (const ch of [...this.#paths.children]) {
      this.#paths.remove(ch);
      const l = ch as T.Line;
      l.geometry.dispose();
      (l.material as T.LineBasicMaterial).dispose();
    }
    this.#moonRel = [];
    this.#moonRelLabels = [];
    this.labels.clear('apsis');
    const tr = this.#trajectory;
    if (!tr) return;
    const nowT = this.#time || this.#getTime();
    tr.segments.forEach((g, i) => {
      const pts = arcPoints(g);
      if (pts.length < 2) return;
      const color = g.body === 'earth' ? this.#colors.earthArc : this.#colors.moonArc;
      const aboutNow = g.body === 'moon' && g.el.e < 1 && nowT >= g.t0 && nowT <= g.t1;
      if (aboutNow) {
        /* the arc the craft is on, about the Moon: drawn about the Moon where it is now */
        const rel = new Float32Array(pts.length * 3);
        pts.forEach((p, k) => { rel[3 * k] = p.rel.x * U; rel[3 * k + 1] = p.rel.z * U; rel[3 * k + 2] = -p.rel.y * U; });
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(new Float32Array(rel), 3));
        const line = new T.Line(geo, new T.LineBasicMaterial({ color: new T.Color(color) }));
        line.frustumCulled = false;
        this.#paths.add(line);
        this.#moonRel.push({ line, rel });
      } else {
        const geo = new T.BufferGeometry().setFromPoints(pts.map(p => toScene(p.geo)));
        const line = new T.Line(geo, new T.LineBasicMaterial({ color: new T.Color(color) }));
        line.frustumCulled = false;
        this.#paths.add(line);
      }
      this.#apsides(g, i, aboutNow ? toScene(moonPos(nowT)) : null);
    });
  }

  #placeMoonRelative(moonScene: T.Vector3): void {
    for (const { line, rel } of this.#moonRel) {
      const a = line.geometry.getAttribute('position') as T.BufferAttribute;
      for (let k = 0; k < a.count; k++) a.setXYZ(k, rel[3 * k]! + moonScene.x, rel[3 * k + 1]! + moonScene.y, rel[3 * k + 2]! + moonScene.z);
      a.needsUpdate = true;
    }
    for (const { id, off } of this.#moonRelLabels) this.labels.move(id, this.#tmp.copy(off).add(moonScene));
  }

  /** Pe and Ap of an arc. One drawn about the Moon where it is now (`about`, the Moon's scene place) labels them there too, and
   *  they move with it; any other arc labels them where the craft passes them, as its line is drawn. */
  #apsides(g: Segment, i: number, about: T.Vector3 | null): void {
    const el = g.el;
    const B = g.body === 'earth' ? R_EARTH : R_MOON;
    const at = (nu: number) => {
      const dt = timeAlong(el, el.nu, nu);
      return dt !== null && g.t0 + dt * 1000 <= g.t1 ? g.t0 + dt * 1000 : null;
    };
    const place = (nu: number, kind: 'Pe' | 'Ap') => {
      const t = at(nu);
      if (t === null) return;
      const r = el.p / (1 + el.e * Math.cos(nu));
      const c = Math.cos(nu), s = Math.sin(nu);
      const rel = { x: r * (c * el.P.x + s * el.Q.x), y: r * (c * el.P.y + s * el.Q.y), z: r * (c * el.P.z + s * el.Q.z) };
      const id = `apsis-${i}-${kind}`, text = `${kind} ${Math.round(r - B).toLocaleString('en-US')} km`;
      if (about) {
        const off = toScene(rel);
        this.#moonRelLabels.push({ id, off });
        this.labels.set(id, text, off.clone().add(about), 'apsis');
      } else {
        this.labels.set(id, text, toScene(g.body === 'earth' ? rel : add(rel, moonPos(t))), 'apsis');
      }
    };
    if (el.e > 1e-6) {
      place(0, 'Pe');
      if (el.e < 1) place(Math.PI, 'Ap');
    }
  }
}

const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });

/** seconds from true anomaly nu0 forward to nu on the conic, or null if it is not reached */
function timeAlong(el: Elements, nu0: number, nu: number): number | null {
  if (el.e < 1) { let d = timeFromPeri(el, nu) - timeFromPeri(el, nu0); if (d < 0) d += el.period; return d; }
  if (Math.abs(nu) >= Math.acos(-1 / el.e)) return null;
  const d = timeFromPeri(el, nu) - timeFromPeri(el, nu0);
  return d >= 0 ? d : null;
}

/** points along an arc: its own conic from where it starts to where it ends (a whole ellipse when it goes round), geocentric,
 *  and, for an arc about the Moon, selenocentric too (the Moon's place taken at each point's own instant) */
function arcPoints(g: Segment): { geo: Vec3; rel: Vec3 }[] {
  const el = g.el;
  const mu = g.body === 'earth' ? GM_EARTH : GM_MOON;
  const e1 = elements(g.s1, mu);
  let nu0 = el.nu, nu1 = e1.nu;
  const dur = (g.t1 - g.t0) / 1000;
  if (el.e < 1) {
    if (dur >= el.period * 0.999) nu1 = nu0 + TWO_PI;
    else { while (nu1 < nu0) nu1 += TWO_PI; }
  }
  const n = Math.max(24, Math.min(720, Math.ceil(Math.abs(nu1 - nu0) / TWO_PI * 360)));
  const rel = sample(el, nu0, nu1, n);
  if (g.body === 'earth') return rel.map(p => ({ geo: p, rel: p }));
  return rel.map((p, k) => {
    const nu = nu0 + (nu1 - nu0) * k / (n - 1);
    const dt = timeAlong(el, el.nu, ((nu % TWO_PI) + TWO_PI) % TWO_PI) ?? 0;
    return { geo: add(p, moonPos(g.t0 + Math.min(dur, dt) * 1000)), rel: p };
  });
}

/** Greenwich mean sidereal time, radians: satellite.js's own (IAU 1982), as the console's globe turns by */
const gmst = (ms: number): number => gstime(new Date(ms));

/** a grey Moon with maria and craters painted in, until a real map is baked (the Moon pages' fallback did the same) */
function proceduralMoon(): T.CanvasTexture {
  const w = 512, h = 256, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  x.fillStyle = '#9a9a96';
  x.fillRect(0, 0, w, h);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  /* the near side's maria, roughly where they are (longitude 0 is the middle of the image) */
  const maria: [number, number, number][] = [[-15, 33, 22], [17, 28, 13], [31, 8, 12], [-57, 18, 26], [59, 17, 8], [-38, -21, 9], [-5, -8, 8], [24, 0, 8]];
  x.fillStyle = 'rgba(70,70,72,0.75)';
  for (const [lon, lat, r] of maria) {
    x.beginPath();
    x.ellipse((lon + 180) / 360 * w, (90 - lat) / 180 * h, r / 360 * w, r / 180 * h * 0.9, 0, 0, TWO_PI);
    x.fill();
  }
  for (let k = 0; k < 420; k++) {
    const px = rnd() * w, py = rnd() * h, r = 0.6 + rnd() * rnd() * 7;
    x.fillStyle = `rgba(${rnd() < 0.5 ? '60,60,62' : '190,190,186'},${0.15 + rnd() * 0.25})`;
    x.beginPath(); x.arc(px, py, r, 0, TWO_PI); x.fill();
  }
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  return t;
}
