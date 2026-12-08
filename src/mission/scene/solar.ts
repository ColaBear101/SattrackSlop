/* The map view at the planets' scale: the Sun, the planets, their orbits and a plan's arcs about any of them, with the view centred on
   one body (its root; src/lib/mission/drawn.ts says where each arc is drawn about it). MissionScene hands over to it when the plan
   is flown in the Sun's sky, and keeps the Earth, the Moon and their meshes, placed by the matrix this gives.

   Precision: a single float holds 7 digits, and a vertex at Mars's distance from the Sun (35,000 Earth radii, the scene's unit)
   would be good to 13 km, a jitter on screen once the view is close. So nothing is drawn far from its own origin: each body is a
   group placed in double precision, and each line is cut into chunks, each a group placed at its first point, its vertices about
   it. three.js forms each object's model-view matrix on the CPU in doubles, so what reaches the GPU is small near the camera.

   Axes: ICRF, the scene's (x, z, −y), so +y is the pole of the Earth's equator of J2000; about the Earth or the Moon, the Earth's
   mean equator at the plan's epoch instead, as the Earth and Moon's own view is drawn, so the two views of the Earth agree and the
   orbit wanted's handles are where its maths puts them. */
import * as T from './three';
import type { State, Vec3 } from '../../lib/types';
import type { Segment, Trajectory } from '../../lib/mission/patched';
import { encounters } from '../../lib/mission/patched';
import type { Sky } from '../../lib/mission/sky';
import { R_EARTH } from '../../lib/mission/bodies';
import { drawnAt, lineOf, placeOf, placings, type Placing } from '../../lib/mission/drawn';
import { elements, sample, stateAt, timeFromPeri, type Elements } from '../../lib/mission/conic';
import { propagate } from '../../lib/mission/uv';
import { j2000ToModMatrix, type M3 } from '../../lib/mission/frames';
import type { Labels } from './labels';

const U = 1 / R_EARTH;
const TWO_PI = 2 * Math.PI;
/** the planets as the view colours them (the Earth and the Moon are their own maps) */
const COLORS: Record<string, string> = {
  sun: '#FFF1C2', mercury: '#9C9187', venus: '#E3CB91', mars: '#C2552F', jupiter: '#D9B48C', saturn: '#E3D29A',
  uranus: '#A5DCE6', neptune: '#5B7BD5', pluto: '#C9B9A3', earth: '#5FA8D3', moon: '#B9B9B9',
  io: '#E3CF73', europa: '#D8CDBA', ganymede: '#A89C8B', callisto: '#7F7568', titan: '#D6A24C', triton: '#C8B8AF', charon: '#9A938D'
};
/** a moon with no colour of its own */
const MOON_GREY = '#B4B4B4';
/** below this many px across, a body is drawn as a ring that keeps its size (as the Moon on arrival is) */
const RING_BELOW = 7;
/** points a chunk of a line holds: long lines are cut so no vertex is far from its chunk's origin */
const CHUNK = 24;
/** px on screen within which a body is drawn as the dot of the one it goes round */
const CLOSE = 12;

/** km in ICRF (or the view's axes) into the scene's axes */
const scene = (v: Vec3, out = new T.Vector3()): T.Vector3 => out.set(v.x * U, v.z * U, -v.y * U);
const mul = (m: M3, v: Vec3): Vec3 => ({ x: m[0] * v.x + m[1] * v.y + m[2] * v.z, y: m[3] * v.x + m[4] * v.y + m[5] * v.z, z: m[6] * v.x + m[7] * v.y + m[8] * v.z });
const mul3 = (a: M3, b: M3): M3 => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => a[3 * i]! * b[j]! + a[3 * i + 1]! * b[3 + j]! + a[3 * i + 2]! * b[6 + j]!)) as unknown as M3;

export interface SolarHost {
  root: T.Object3D;
  camera: T.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  labels: Labels;
  ring: T.Texture;
  /** the words under a body drawn where it will be as the craft gets there */
  then(name: string, t: number, impact: boolean): string;
  /** an apsis's word on the view: Pe and Ap, or Simple mode's plain ones */
  apsis(kind: 'Pe' | 'Ap'): string;
}

export interface Chunk { group: T.Group; line: T.Line; k0: number }
interface ArcDraw {
  g: Segment<string>;
  i: number;
  nus: number[];
  /** each point about its body (its own axes, km) and when it is passed */
  rel: Vec3[];
  ts: number[];
  chunks: Chunk[];
}
interface BodyDraw { id: string; group: T.Group; mesh: T.Mesh | null; ring: T.Points; R: number; name: string }

/** seconds from true anomaly nu0 forward to nu on the conic, or null if it is not reached */
function timeAlong(el: Elements, nu0: number, nu: number): number | null {
  if (el.e < 1) { let d = timeFromPeri(el, nu) - timeFromPeri(el, nu0); if (d < 0) d += el.period; return d; }
  if (Math.abs(nu) >= Math.acos(-1 / el.e)) return null;
  const d = timeFromPeri(el, nu) - timeFromPeri(el, nu0);
  return d >= 0 ? d : null;
}

/** points along an arc about its body, from its start to its end (a whole ellipse when it goes round), and each one's instant; with
 *  `around` (the craft's true anomaly on it), points closing in on the craft by halves of the even step as well, so the line drawn
 *  passes through the craft and is the curve itself where the view is close to it (a chord a degree long, 1.5 AU from the Sun,
 *  passes 8,600 km off the curve) */
function arcSamples(g: Segment<string>, around?: number): { rel: Vec3[]; nus: number[]; ts: number[] } {
  const el = g.el, e1 = elements(g.s1, el.mu), dur = (g.t1 - g.t0) / 1000;
  let nu0 = el.nu, nu1 = e1.nu;
  if (el.e < 1) {
    if (dur >= el.period * 0.999) nu1 = nu0 + TWO_PI;
    else { while (nu1 < nu0) nu1 += TWO_PI; }
  }
  const n = Math.max(24, Math.min(720, Math.ceil(Math.abs(nu1 - nu0) / TWO_PI * 360))), step = (nu1 - nu0) / (n - 1);
  let list = Array.from({ length: n }, (_, k) => nu0 + (nu1 - nu0) * k / (n - 1));
  if (around !== undefined) {
    const c = el.e < 1 ? nu0 + (((around - nu0) % TWO_PI) + TWO_PI) % TWO_PI : around, near = [c];
    for (let j = 1; j <= 24; j++) near.push(c - step * 2 ** -j, c + step * 2 ** -j);
    list = list.concat(near.filter(nu => nu > nu0 && nu < nu1)).sort((a, b) => a - b);
  }
  const rel: Vec3[] = [], ts: number[] = [];
  for (const nu of list) {
    const w = el.e < 1 ? ((nu % TWO_PI) + TWO_PI) % TWO_PI : Math.atan2(Math.sin(nu), Math.cos(nu));
    rel.push(stateAt(el, nu).r);
    ts.push(g.t0 + Math.min(dur, timeAlong(el, el.nu, w) ?? 0) * 1000);
  }
  return { rel, nus: list, ts };
}

/** a line of points (scene units, about `base`), cut into chunks placed in double precision */
export function chunked(parent: T.Object3D, pts: T.Vector3[], color: string, opacity = 1): Chunk[] {
  const out: Chunk[] = [];
  for (let k0 = 0; k0 < pts.length - 1; k0 += CHUNK) {
    const part = pts.slice(k0, Math.min(pts.length, k0 + CHUNK + 1));
    const o = part[0]!;
    const geo = new T.BufferGeometry().setFromPoints(part.map(p => p.clone().sub(o)));
    const line = new T.Line(geo, new T.LineBasicMaterial({ color: new T.Color(color), transparent: opacity < 1, opacity }));
    line.frustumCulled = false;
    const group = new T.Group();
    group.position.copy(o);
    group.add(line);
    parent.add(group);
    out.push({ group, line, k0 });
  }
  return out;
}
export function dropChunks(parent: T.Object3D, cs: Chunk[]): void {
  for (const c of cs) { parent.remove(c.group); c.line.geometry.dispose(); (c.line.material as T.Material).dispose(); }
}

export class SolarLayer {
  #host: SolarHost;
  #sky: Sky<string>;
  #group = new T.Group();
  #bodies = new Map<string, BodyDraw>();
  #orbits: { id: string; chunks: Chunk[]; at: number; own: boolean }[] = [];
  #arcs: ArcDraw[] = [];
  #ghosts: BodyDraw[] = [];
  #ghostAt: { id: string; arc: number; t: number; text: string }[] = [];
  #placings: Placing[] = [];
  #tr: Trajectory<string> | null = null;
  #root = 'earth';
  #now = 0;
  /** the plan's epoch: the mean equator the Earth and the Moon are drawn in */
  #epoch = 0;
  /** ICRF into the view's axes (null: the view is in ICRF) */
  #turn: M3 | null = null;
  /** ICRF into the frame turning with a pair, at the instant drawn, while the view turns with it (MissionScene.setPair): the bodies
   *  are drawn in it, and what is drawn in the fixed frame (the orbits, the plan's arcs, the bodies met on the way) is not */
  #spin: M3 | null = null;
  #colors: { earthArc: string; moonArc: string; planned: string; other: string };
  #craftAt: T.Vector3 | null = null;
  readonly light = new T.PointLight(0xffffff, 1.15, 0, 0);
  #sphere = new T.SphereGeometry(1, 48, 32);

  constructor(host: SolarHost, sky: Sky<string>, colors: { earthArc: string; moonArc: string; planned: string; other: string }) {
    this.#host = host;
    this.#sky = sky;
    this.#colors = colors;
    /* the instant drawn, until the first frame says: inside the sky's span, since a plan drawn before it (one that starts about the
       Sun, a probe's, never in the Earth's tree) places the Earth at it */
    this.#now = sky.span ? sky.span.from : 0;
    host.root.add(this.#group);
    this.#group.add(this.light);
    for (const id of Object.keys(sky.bodies)) this.#addBody(id);
  }

  #addBody(id: string): void {
    const b = this.#sky.bodies[id]!;
    const group = new T.Group();
    let mesh: T.Mesh | null = null;
    /* the Earth and the Moon are MissionScene's own, with their maps; every other body a sphere in its colour (the Sun lit by itself) */
    if (id !== 'earth' && id !== 'moon') {
      const mat = id === 'sun' ? new T.MeshBasicMaterial({ color: new T.Color(COLORS.sun) })
        : new T.MeshPhongMaterial({ color: new T.Color(COLORS[id] ?? MOON_GREY), shininess: 4 });
      mesh = new T.Mesh(this.#sphere, mat);
      mesh.scale.setScalar(b.R * U);
      group.add(mesh);
    }
    const ring = this.#ringOf(COLORS[id] ?? MOON_GREY);
    group.add(ring);
    this.#group.add(group);
    this.#bodies.set(id, { id, group, mesh, ring, R: b.R, name: b.name });
  }
  #dropBody(b: BodyDraw): void {
    this.#group.remove(b.group);
    (b.ring.material as T.Material).dispose(); b.ring.geometry.dispose();
    if (b.mesh) (b.mesh.material as T.Material).dispose();
    this.#host.labels.drop('body-' + b.id);
    this.#bodies.delete(b.id);
  }

  #ringOf(color: string): T.Points {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
    const ring = new T.Points(g, new T.PointsMaterial({ map: this.#host.ring, color: new T.Color(color), size: 13, sizeAttenuation: false, transparent: true, alphaTest: 0.2, depthTest: false }));
    ring.renderOrder = 9;
    ring.frustumCulled = false;
    return ring;
  }

  get root(): string { return this.#root; }
  get sky(): Sky<string> { return this.#sky; }

  /** the planet-level body a focus is about (the Moon's view is the Earth's; the craft's, its arc's body's) */
  rootOf(focus: string, t: number): string {
    let b = focus;
    if (focus === 'craft') {
      const g = this.#tr?.segments.find(s => t >= s.t0 && t <= s.t1) ?? this.#tr?.segments[this.#tr.segments.length - 1];
      b = g?.body ?? 'earth';
    }
    if (!(b in this.#sky.bodies)) return 'earth';
    const line = lineOf(this.#sky, b);
    return line.length >= 2 ? line[line.length - 2]! : line[0]!;
  }

  /** a body's place about the root now, in the view's axes, scene units (a body no longer in the sky, the root's) */
  bodyScene(id: string, out = new T.Vector3()): T.Vector3 {
    if (!(id in this.#sky.bodies)) return out.set(0, 0, 0);
    return scene(this.#view(placeOf(this.#sky, id, this.#root, this.#now, this.#epoch)), out);
  }
  #view(v: Vec3): Vec3 { return this.#spin ? mul(this.#spin, v) : this.#turn ? mul(this.#turn, v) : v; }

  /** A point about a body (km, ICRF) as the view draws it now: the body's place, and the point turned as the view's axes are. */
  offsetScene(about: string, v: Vec3, out = new T.Vector3()): T.Vector3 {
    const p = this.bodyScene(about, out), q = scene(this.#view(v));
    return p.add(q);
  }

  /** The view turned with a pair (m: ICRF into its frame now), or back in its own axes (null). Turned, the orbits, the plan's arcs
   *  and the bodies met on the way are not drawn: they belong to the fixed frame (MissionScene draws the plan as the turning frame
   *  sees it). Turned back, they are drawn afresh. */
  setSpin(m: M3 | null): void {
    const was = this.#spin !== null;
    this.#spin = m;
    if (was === (m !== null)) return;
    for (const o of [...this.#orbits, ...this.#moonOrbits]) dropChunks(this.#group, o.chunks);
    this.#orbits = [];
    this.#moonOrbits = [];
    this.#rebuildArcs();
    if (m) { this.#placeGhosts(); this.#craftAt = null; }
  }
  get spinning(): boolean { return this.#spin !== null; }

  /** the matrix that places the Earth's own group (the Earth, the Moon, its sphere and orbit, all about the Earth in its mean equator
   *  at the plan's epoch) about the root, in the view's axes */
  earthMatrix(out: T.Matrix4): T.Matrix4 {
    const p = this.bodyScene('earth');
    /* the Earth's axes into the view's: none when the view is in them, else the precession at the epoch, mean of date into ICRF;
       turning with a pair, that and then ICRF into the pair's frame */
    if (this.#turn && !this.#spin) return out.makeTranslation(p.x, p.y, p.z);
    const P = j2000ToModMatrix(this.#epoch), Pt: M3 = [P[0], P[3], P[6], P[1], P[4], P[7], P[2], P[5], P[8]];
    const m = this.#spin ? mul3(this.#spin, Pt) : Pt;
    /* m in the scene's axes (x, z, −y): S·m·Sᵀ */
    const R = new T.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
    const S = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), St = S.clone().transpose();
    return out.copy(S.multiply(R).multiply(St)).setPosition(p);
  }

  setTrajectory(tr: Trajectory<string> | null): void {
    this.#tr = tr;
    this.#epoch = tr ? tr.segments.find(g => g.epoch !== null)?.epoch ?? tr.segments[0]?.t0 ?? this.#now : this.#now;
    this.#setTurn();
    this.#rebuildArcs();
  }

  /** about the Earth or the Moon the view keeps the Earth's mean equator at the plan's epoch; elsewhere it is ICRF */
  #setTurn(): void {
    this.#turn = this.#root === 'earth' || this.#root === 'moon' ? j2000ToModMatrix(this.#epoch) : null;
    for (const o of this.#orbits) dropChunks(this.#group, o.chunks);
    this.#orbits = [];
  }

  /** the same bodies on more (or other) decades of the ephemeris, as the plan asks for them, or with another small body picked: what
   *  was drawn at instants the new span may not hold is drawn again */
  setSky(sky: Sky<string>): void {
    this.#sky = sky;
    if (sky.span) this.#now = Math.min(Math.max(this.#now, sky.span.from), sky.span.to);
    /* a small body picked joins the sky, and the one picked before leaves it: a view about that one is about the Earth until the
       page's focus moves on (the next place()) */
    for (const b of [...this.#bodies.values()]) if (!sky.bodies[b.id]) this.#dropBody(b);
    for (const id of Object.keys(sky.bodies)) if (!this.#bodies.has(id)) this.#addBody(id);
    if (!(this.#root in sky.bodies)) { this.#root = 'earth'; this.#setTurn(); }
    for (const o of this.#orbits) dropChunks(this.#group, o.chunks);
    this.#orbits = [];
    for (const o of this.#moonOrbits) dropChunks(this.#group, o.chunks);
    this.#moonOrbits = [];
  }

  /** move everything to the instant t about the root (rebuilt when the root changes); outside the decades loaded (a start moved to
   *  another decade, while it is fetched), the planets wait at the span's edge */
  place(t: number, root: string): void {
    const rootChanged = root !== this.#root, span = this.#sky.span;
    if (span) t = Math.min(Math.max(t, span.from), span.to);
    this.#now = t;
    if (rootChanged) {
      this.#root = root;
      this.#setTurn();
      this.#rebuildArcs();
    }
    /* the bodies, their rings and names */
    const cam = this.#host.camera, h = this.#host.canvas.clientHeight || 1, w = this.#host.canvas.clientWidth || 1, tanHalf = Math.tan(cam.fov * Math.PI / 360);
    for (const b of this.#bodies.values()) this.bodyScene(b.id, b.group.position);
    cam.updateMatrixWorld();
    const v = new T.Vector3(), u = new T.Vector3();
    for (const b of this.#bodies.values()) {
      const across = 2 * b.R * U / (b.group.position.distanceTo(cam.position) * tanHalf) * h / 2;
      /* a body a few px from the one it goes round, on screen, is drawn as that one's dot: no ring or name over it (the Moon seen
         from the Sun, Mercury from Neptune) */
      const parent = this.#sky.bodies[b.id]!.parent, p = parent ? this.#bodies.get(parent) : undefined;
      let close = false;
      if (p) {
        v.copy(b.group.position).project(cam);
        u.copy(p.group.position).project(cam);
        close = v.z < 1 && Math.hypot((v.x - u.x) * w / 2, (v.y - u.y) * h / 2) < CLOSE;
      }
      b.ring.visible = across < RING_BELOW && !close;
      if (close) this.#host.labels.drop('body-' + b.id);
      else this.#host.labels.set('body-' + b.id, b.name, b.group.position, 'body');
    }
    const sun = this.#bodies.get('sun')!;
    this.light.position.copy(sun.group.position);
    if (this.#spin) return;
    this.#placeOrbits(t);
    this.#placeArcs();
    this.#placeGhosts();
  }

  /* ---- the planets' orbits: each the conic of its place about the Sun now, redrawn as the day changes; and about a planet the view
     is on, its moons', redrawn each hour (the Earth's Moon's is MissionScene's own) ---- */
  #placeOrbits(t: number): void {
    this.#placeMoonOrbits(t);
    const sun = this.#bodies.get('sun')!.group.position;
    const near = this.#host.camera.position.length();
    for (const b of this.#sky.children.sun ?? []) {
      let o = this.#orbits.find(x => x.id === b.id);
      /* the root's own orbit passes through it, as the view is close to it: sampled from its place now, closely near it (a chord
         between even samples a degree and a half apart passes 59,000 km, most of a Jupiter radius, off Jupiter), and drawn afresh once it has moved
         a twentieth of the camera's distance along it; every other orbit is seen from afar, and is redrawn as the day changes */
      const own = b.id === this.#root;
      const stale = !o || o.own !== own || (own ? this.#movedOn(o, t) > near / 20 : Math.abs(t - o.at) > 86400e3);
      if (stale) {
        if (o) dropChunks(this.#group, o.chunks);
        const s = this.#sky.stateOf(b.id, t), el = elements(s, this.#sky.bodies.sun!.mu);
        let chunks: Chunk[] = [];
        if (el.e < 1) {
          const color = COLORS[b.id] ?? '#8096A1';
          if (own) {
            /* both ways from the body, half an orbit each, the steps growing as the cube: each half's first chunk is about the body */
            const K = 128, half = (dir: number) => Array.from({ length: K + 1 }, (_, k) => dir * Math.PI * (k / K) ** 3);
            chunks = [1, -1].flatMap(dir => chunked(this.#group, half(dir).map(d => scene(this.#view(stateAt(el, el.nu + d).r))), color, 0.38));
          } else chunks = chunked(this.#group, sample(el, 0, TWO_PI, 257).map(p => scene(this.#view(p))), color, 0.38);
        }
        if (o) { o.chunks = chunks; o.at = t; o.own = own; } else { o = { id: b.id, chunks, at: t, own }; this.#orbits.push(o); }
        o.chunks.forEach(c => { c.group.userData.off = c.group.position.clone(); });
      }
      for (const c of o!.chunks) c.group.position.copy(c.group.userData.off as T.Vector3).add(sun);
    }
  }
  #moonOrbits: { id: string; chunks: Chunk[]; at: number }[] = [];
  #placeMoonOrbits(t: number): void {
    const root = this.#root, about = this.#sky.bodies[root]!;
    const moons = root === 'sun' || root === 'earth' ? [] : Object.values(this.#sky.bodies).filter(b => b.parent === root);
    for (const o of this.#moonOrbits) if (!moons.some(m => m.id === o.id) || Math.abs(t - o.at) > 3600e3) { dropChunks(this.#group, o.chunks); o.chunks = []; }
    this.#moonOrbits = this.#moonOrbits.filter(o => o.chunks.length);
    for (const m of moons) {
      if (this.#moonOrbits.some(o => o.id === m.id)) continue;
      const el = elements(this.#sky.stateOf(m.id, t), about.mu + m.mu);
      if (!(el.e < 1)) continue;
      this.#moonOrbits.push({ id: m.id, at: t, chunks: chunked(this.#group, sample(el, el.nu, el.nu + TWO_PI, 181).map(p => scene(this.#view(p))), COLORS[m.id] ?? MOON_GREY, 0.38) });
    }
  }

  /** how far (scene units) a body has gone along its orbit since its own orbit was drawn */
  #movedOn(o: { id: string; at: number }, t: number): number {
    const a = this.#sky.stateOf(o.id, o.at).r, b = this.#sky.stateOf(o.id, t).r;
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * U;
  }

  /* ---- the plan's arcs ---- */
  #rebuildArcs(): void {
    for (const a of this.#arcs) dropChunks(this.#group, a.chunks);
    this.#arcs = [];
    this.#apses = [];
    this.#host.labels.clear('apsis');
    const tr = this.#tr;
    if (!tr || this.#spin) { this.#ghostAt = []; return; }
    this.#placings = placings(tr, this.#root, this.#now);
    this.#close = null;
    tr.segments.forEach((g, i) => {
      const a = this.#drawArc(i);
      if (!a) return;
      this.#arcs.push(a);
      this.#apsides(g as Segment<string>, i);
    });
    this.#ghostAt = encounters(tr).map(e => {
      const name = tr.sky.bodies[e.body]!.name;
      return { id: e.body, arc: e.arc, t: e.t, text: this.#host.then(name, e.t, e.impact) };
    });
  }

  /** one arc's line, where it is drawn now (closing in on the craft's true anomaly `around`, if given) */
  #drawArc(i: number, around?: number): ArcDraw | null {
    const tr = this.#tr!, g = tr.segments[i]! as Segment<string>;
    const { rel, nus, ts } = arcSamples(g, around);
    if (rel.length < 2) return null;
    const P = this.#placings[i]!;
    const pts = rel.map((r, k) => scene(this.#view(drawnAt(P, r, ts[k]!))));
    const firstBurn = tr.segments.findIndex(s => s.end === 'node');
    const color = g.body === 'earth' ? (firstBurn >= 0 && i > firstBurn ? this.#colors.planned : this.#colors.earthArc)
      : g.body === 'moon' ? this.#colors.moonArc : g.body === 'sun' ? this.#colors.planned : this.#colors.other;
    return { g, i, nus, rel, ts, chunks: chunked(this.#group, pts, color) };
  }
  /** the arc drawn closing in on the craft, and where the craft was (km about its body) when it was drawn so */
  #close: { i: number; r: Vec3 } | null = null;
  /** draw arc i afresh (closing in on `around`), and the arc that did before it evenly again */
  #closeIn(i: number, s: State): void {
    const was = this.#close?.i;
    this.#close = { i, r: s.r };
    this.#redraw(i, elements(s, this.#tr!.segments[i]!.el.mu).nu);
    if (was !== undefined && was !== i) this.#redraw(was);
  }
  #redraw(i: number, around?: number): void {
    const at = this.#arcs.findIndex(a => a.i === i);
    if (at < 0) return;
    dropChunks(this.#group, this.#arcs[at]!.chunks);
    const a = this.#drawArc(i, around);
    if (a) this.#arcs[at] = a; else this.#arcs.splice(at, 1);
  }

  /** Pe and Ap of an arc, where the craft passes them on it: heights above a planet or the Moon, km; distances from the Sun, AU */
  #apsides(g: Segment<string>, i: number): void {
    const el = g.el, B = this.#sky.bodies[g.body]!;
    if (!(el.e > 1e-6)) return;
    for (const [nu, kind] of (el.e < 1 ? [[0, 'Pe'], [Math.PI, 'Ap']] : [[0, 'Pe']]) as [number, 'Pe' | 'Ap'][]) {
      const dt = timeAlong(el, el.nu, nu);
      if (dt === null || g.t0 + dt * 1000 > g.t1) continue;
      const r = el.p / (1 + el.e * Math.cos(nu)), c = Math.cos(nu), sn = Math.sin(nu);
      const rel = { x: r * (c * el.P.x + sn * el.Q.x), y: r * (c * el.P.y + sn * el.Q.y), z: r * (c * el.P.z + sn * el.Q.z) };
      const say = g.body === 'sun' ? (r / 149597870.7).toFixed(3) + ' AU' : Math.round(r - B.R).toLocaleString('en-US') + ' km';
      this.#apses.push({ id: `apsis-${i}-${kind}`, arc: i, rel, t: g.t0 + dt * 1000, text: `${this.#host.apsis(kind)} ${say}` });
    }
  }
  #apses: { id: string; arc: number; rel: Vec3; t: number; text: string }[] = [];

  /** each chunk where its first point is drawn now: the whole arc moves when its body is drawn at now (a run of closed orbits, or a
   *  trip that never comes near the root) */
  #placeArcs(): void {
    const tr = this.#tr;
    if (!tr) { this.#craftAt = null; return; }
    this.#placings = placings(tr, this.#root, this.#now);
    for (const a of this.#arcs) {
      const P = this.#placings[a.i]!;
      for (const c of a.chunks) scene(this.#view(drawnAt(P, a.rel[c.k0]!, a.ts[c.k0]!)), c.group.position);
    }
    for (const x of this.#apses) this.#host.labels.set(x.id, x.text, scene(this.#view(drawnAt(this.#placings[x.arc]!, x.rel, x.t))), 'apsis');
    /* the craft, where its own arc is drawn */
    const t = this.#now, k = tr.segments.findIndex(g => t >= g.t0 && t <= g.t1);
    if (k < 0) { this.#craftAt = null; return; }
    const g = tr.segments[k]!, s: State | null = t === g.t0 ? g.s0 : propagate(g.s0, (t - g.t0) / 1000, g.el.mu);
    this.#craftAt = s ? scene(this.#view(drawnAt(this.#placings[k]!, s.r, t))) : null;
    /* the line the craft is on passes through it: drawn afresh, closing in on it, once it has gone a twentieth of the camera's
       distance from where it was when last drawn so (halving steps keep the line within a hair of the curve that far along) */
    if (!s || !this.#craftAt) return;
    const c = this.#close, d = this.#craftAt.distanceTo(this.#host.camera.position);
    if (!c || c.i !== k || Math.hypot(s.r.x - c.r.x, s.r.y - c.r.y, s.r.z - c.r.z) * U > d / 20) this.#closeIn(k, s);
  }

  /* ---- a body met on the way, drawn faint where it will be then ---- */
  #placeGhosts(): void {
    const list = this.#ghostAt.filter(x => this.#now < x.t);
    for (let k = list.length; k < this.#ghosts.length; k++) {
      this.#ghosts[k]!.group.visible = false;
      this.#host.labels.drop('ghost-' + k);
    }
    const cam = this.#host.camera, h = this.#host.canvas.clientHeight || 1, tanHalf = Math.tan(cam.fov * Math.PI / 360);
    list.forEach((x, k) => {
      let d = this.#ghosts[k];
      if (!d) {
        const group = new T.Group(), mesh = new T.Mesh(this.#sphere, new T.MeshPhongMaterial({ color: new T.Color('#C5D2D9'), transparent: true, opacity: 0.42, depthWrite: false }));
        group.add(mesh);
        const ring = this.#ringOf('#C5D2D9');
        group.add(ring);
        this.#group.add(group);
        d = { id: x.id, group, mesh, ring, R: 0, name: '' };
        this.#ghosts[k] = d;
      }
      const R = this.#sky.bodies[x.id]!.R;
      d.mesh!.scale.setScalar(R * U);
      d.group.visible = true;
      scene(this.#view(this.#placings[x.arc]!.at(x.t)), d.group.position);
      d.ring.visible = 2 * R * U / (d.group.position.distanceTo(cam.position) * tanHalf) * h / 2 < RING_BELOW;
      this.#host.labels.set('ghost-' + k, x.text, d.group.position, 'ghost');
    });
  }

  /* ---- for the scene's gizmo, focus and tests ---- */
  /** where a point of an arc (km about its body, its own axes) at an instant is drawn, scene units */
  scenePos(g: Segment<string>, r: Vec3, t: number): T.Vector3 {
    /* an arc not drawn (a dragged node's patch) takes the placing of the drawn arc it starts on */
    const segs = this.#tr?.segments ?? [];
    let i = segs.indexOf(g);
    if (i < 0) i = segs.findIndex(s => s.t0 === g.t0 && s.body === g.body);
    const P = this.#placings[i];
    if (!P) return scene(this.#view(r));
    return scene(this.#view(drawnAt(P, r, t)));
  }
  /** the drawn path's point nearest a canvas point (CSS px), within px: its arc and true anomaly */
  pathAt(x: number, y: number, px: number): { g: Segment<string>; nu: number } | null {
    const c = this.#host.canvas, w = c.clientWidth, hh = c.clientHeight, v = new T.Vector3();
    let best: { g: Segment<string>; nu: number } | null = null, bd = px;
    for (const a of this.#arcs) for (const ch of a.chunks) {
      const pos = ch.line.geometry.getAttribute('position') as T.BufferAttribute;
      for (let k = 0; k < pos.count; k++) {
        v.set(pos.getX(k), pos.getY(k), pos.getZ(k)).add(ch.group.position).project(this.#host.camera);
        if (v.z > 1) continue;
        const d = Math.hypot((v.x + 1) / 2 * w - x, (1 - v.y) / 2 * hh - y);
        if (d < bd) { bd = d; best = { g: a.g, nu: a.nus[ch.k0 + k]! }; }
      }
    }
    return best;
  }
  craftScene(): T.Vector3 | null { return this.#craftAt; }
  /** every drawn point of the path, scene units, in order: for the tests, which hold the path unbroken on screen */
  pathPoints(): { arc: number; at: T.Vector3 }[] {
    const out: { arc: number; at: T.Vector3 }[] = [];
    for (const a of this.#arcs) for (const ch of a.chunks) {
      const pos = ch.line.geometry.getAttribute('position') as T.BufferAttribute;
      for (let k = ch.k0 === 0 ? 0 : 1; k < pos.count; k++) out.push({ arc: a.i, at: new T.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)).add(ch.group.position) });
    }
    return out;
  }
  bodies(): { id: string; at: T.Vector3; ring: boolean }[] {
    return [...this.#bodies.values()].map(b => ({ id: b.id, at: b.group.position.clone(), ring: b.ring.visible }));
  }
  ghosts(): { id: string; t: number; at: T.Vector3; shown: boolean; ring: boolean }[] {
    return this.#ghostAt.filter(x => this.#now < x.t).map((x, k) => ({ id: x.id, t: x.t, at: this.#ghosts[k]!.group.position.clone(), shown: this.#ghosts[k]!.group.visible, ring: this.#ghosts[k]!.ring.visible }));
  }

  dispose(): void {
    for (const a of this.#arcs) dropChunks(this.#group, a.chunks);
    for (const o of [...this.#orbits, ...this.#moonOrbits]) dropChunks(this.#group, o.chunks);
    for (const b of [...this.#bodies.values(), ...this.#ghosts]) {
      (b.ring.material as T.Material).dispose(); b.ring.geometry.dispose();
      if (b.mesh) (b.mesh.material as T.Material).dispose();
      this.#host.labels.drop('body-' + b.id);
    }
    for (let k = 0; k < this.#ghosts.length; k++) this.#host.labels.drop('ghost-' + k);
    this.#host.labels.clear('apsis');
    this.#sphere.dispose();
    this.#host.root.remove(this.#group);
  }
}
