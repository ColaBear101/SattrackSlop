/* The map view: the Earth, the Moon, the trajectory and the craft, in three.js. Imperative, as the console's globe is; the page
   hands it data (setTrajectory, setTime) and it draws.

   Units and axes are the console's: one Earth radius (6378.137 km) is one unit, and an inertial vector (x, y, z) is drawn at
   (x, z, −y), so +y is the north pole and the Earth turns about it by GMST. The frame is the planner's (mean equator and equinox
   of date), which GMST is measured in.

   Frames are drawn on demand: when the camera moves, the clock moves, or the data change. An idle view draws nothing. */
import * as T from './three';
import type { Vec3 } from '../../lib/types';
import type { Segment, Trajectory } from '../../lib/mission/patched';
import { craftAt, encounters } from '../../lib/mission/patched';
import { R_EARTH, R_MOON, SOI_MOON, GM_EARTH, GM_MOON } from '../../lib/mission/bodies';
import { elements, sample, timeFromPeri, type Elements } from '../../lib/mission/conic';
import { lunar, moonAt, moonPos, moonBody } from '../../lib/mission/ephem';
import { bodyFixedToModMatrix } from '../../lib/mission/frames';
import { Labels } from './labels';
import { chunked, dropChunks, SolarLayer, type Chunk } from './solar';
import { earthMoonSky, type Sky } from '../../lib/mission/sky';
import { craftIn, type Trajectory as AnyTrajectory } from '../../lib/mission/patched';
import { placeOf } from '../../lib/mission/drawn';
import { lagrangeOf, pairKey, pairState, turningPath, L_NAMES, type LName, type LPoints, type Pair } from '../../lib/mission/lpoints';
import { j2000ToModMatrix, type M3 } from '../../lib/mission/frames';
import { LPointsLayer, type LPointsAt } from './lpoints';
import { NodeGizmo, type NodeEvents, type NodeMark } from './gizmo';
import { mark, TargetGizmo, type TargetEvents, type TargetShow } from './targetgizmo';
import { gstime } from 'satellite.js';
import marbleUrl from '../../assets/globe/bluemarble-2048.jpg?url';
/* the LROC WAC global mosaic, baked once from NASA Moon Trek by verification/tools/fetch-moon-map.js (its record:
   verification/fixtures/moon-map.json); equirectangular, longitude 0 in the middle, the layout the sphere's UVs have */
import moonMapUrl from '../../assets/mission/moon-lroc-wac-2048.jpg?url';

const U = 1 / R_EARTH;
const toScene = (v: Vec3): T.Vector3 => new T.Vector3(v.x * U, v.z * U, -v.y * U);
/** a direction of the planner's frame as the scene draws it, unit */
const dirOf = (v: Vec3): T.Vector3 => new T.Vector3(v.x, v.z, -v.y).normalize();
const TWO_PI = 2 * Math.PI;
/** the Moon on arrival's ring, as its label's ink (MapView's .mlabel-ghost); and the size on screen, px across, below which the Moon
 *  drawn there gets the ring */
const GHOST_INK = '#C5D2D9';
const GHOST_RING_BELOW = 7;
/** the share of each half of the view the Lagrange points are framed in when they are shown: room for their names beside them */
const FIT = 0.8;

export interface SceneColors {
  earthArc: string; moonArc: string; planned: string; marker: string; soi: string; moonOrbit: string;
  /** the nodes, and the handles: prograde and retrograde, normal and anti-normal, radial */
  node: string; handleP: string; handleN: string; handleR: string;
  /** mode B's orbit wanted, its handles and the transfer to it */
  target: string;
}

/** a drawn arc's points, for finding the one under the pointer: its anomalies, and its scene points (or, for a lunar orbit drawn
 *  about the Moon, its points about the Moon, placed each frame) */
interface PathPick { g: Segment; nus: number[]; pts: T.Vector3[] | null; rel: Float32Array | null }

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
  /** the Earth and what is drawn about it: the scene's origin in the Earth and Moon's own view; placed about the view's root by the
   *  planets' layer when the plan is flown in the Sun's sky */
  #earthGroup = new T.Group();
  /** the planets' layer, while the plan is flown in the Sun's sky */
  #solar: SolarLayer | null = null;
  #bodyWords: (name: string, t: number, impact: boolean) => string = (name, t) => `${name} · ${new Date(t).toISOString().slice(0, 16)}`;
  #moonOrbit: T.Line | null = null;
  #craft: T.Points;
  #dirty = true;
  #raf = 0;
  #trajectory: Trajectory | null = null;
  /** the plan as the page last handed it in (#sync) */
  #plan: Trajectory | null = null;
  #seg = -2;
  #time = 0;
  #moonOrbitFor = NaN;
  #focus = 'earth';
  #focusAt = new T.Vector3();
  /** where the Moon is drawn this frame */
  #moonScene = new T.Vector3();
  #tmp = new T.Vector3();
  #colors: SceneColors;
  #getTime: () => number;
  #onFrame: (() => void) | null = null;
  #ro: ResizeObserver;
  #gizmo: NodeGizmo;
  #target: TargetGizmo;
  #picks: PathPick[] = [];
  /** the Moon drawn again, faint, where it will be as the craft gets there: one for each visit to come (#placeGhosts), with a ring
   *  that keeps its size on screen, shown while the Moon drawn there is too small to see */
  #ghosts: { mesh: T.Mesh; ring: T.Points; t: number; impact: boolean; text: string; base: T.Matrix4; spin: M3 | null }[] = [];
  #ghostPool: { mesh: T.Mesh; ring: T.Points }[] = [];
  #ghostMat: T.MeshPhongMaterial;
  #ghostRingMat = new T.PointsMaterial({ map: mark('ring'), color: new T.Color(GHOST_INK), size: 13, sizeAttenuation: false, transparent: true, alphaTest: 0.2, depthTest: false });
  #ghostWords: (t: number, impact: boolean) => string = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ');
  /** the pair whose Lagrange points are drawn (show) and whose turning frame the view may be in (turn) (setPair) */
  #pair: { pair: Pair; show: boolean; turn: boolean } | null = null;
  #lp: LPointsLayer;
  /** the Earth and Moon's own sky, where the pair's places come from in the Earth's own view */
  #emSky = earthMoonSky(moonAt) as unknown as Sky<string>;
  /** the frame turning with the pair at the instant drawn, in the primary's axes (null: the view is in the fixed frame) */
  #spin: M3 | null = null;
  /** the plan as that frame sees it (lpoints.ts, turningPath), drawn in place of its arcs: its points (km, the frame's axes, about
   *  the primary) and the chunks of line that draw them */
  #turnLine: { chunks: Chunk[]; pts: { t: number; r: Vec3; arc: number }[] } | null = null;
  /** where the Moon and the craft are drawn this frame, in the scene (the Moon's place about the Earth is #moonScene, inside the
   *  Earth's group, which turns with a pair) */
  #moonWorld = new T.Vector3();
  #craftWorld: T.Vector3 | null = null;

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
    this.#earthGroup.matrixAutoUpdate = false;
    this.scene.add(this.#earthGroup);
    this.#earth = new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.MeshPhongMaterial({ map: tex, shininess: 6 }));
    this.#earthGroup.add(this.#earth);

    const moonTex = new T.TextureLoader().load(moonMapUrl, () => this.request());
    moonTex.encoding = T.sRGBEncoding;
    moonTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    /* the mosaic is the Moon's own reflectance, about 0.12, as dark as worn asphalt: it is lifted as a photograph's exposure
       would lift it (a factor in linear light, the map itself untouched), so its maria and craters read in the view */
    this.#moon = new T.Mesh(new T.SphereGeometry(R_MOON * U, 64, 48),
      new T.MeshPhongMaterial({ map: moonTex, color: new T.Color(2.2, 2.2, 2.2), shininess: 2 }));
    this.#moon.matrixAutoUpdate = false;
    this.#earthGroup.add(this.#moon);
    this.#ghostMat = new T.MeshPhongMaterial({ map: moonTex, color: new T.Color(2.2, 2.2, 2.2), shininess: 2, transparent: true, opacity: 0.42, depthWrite: false });
    this.#soi = new T.Mesh(new T.SphereGeometry(SOI_MOON * U, 48, 32),
      new T.MeshBasicMaterial({ color: new T.Color(colors.soi), transparent: true, opacity: 0.06, depthWrite: false, side: T.BackSide }));
    this.#earthGroup.add(this.#soi);

    const cg = new T.BufferGeometry();
    cg.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
    this.#craft = new T.Points(cg, new T.PointsMaterial({ color: new T.Color(colors.marker), size: 9, sizeAttenuation: false, depthTest: false }));
    this.#craft.renderOrder = 10;
    this.scene.add(this.#craft);
    this.#earthGroup.add(this.#paths);

    this.labels = new Labels(overlay);
    this.#lp = new LPointsLayer(this.scene, this.labels);
    /* the orbit wanted's handles first: its press listener must run before the nodes' gizmo's, which it can then stop */
    this.#target = new TargetGizmo({
      camera: this.camera, canvas, controls: this.controls, scene: this.scene, labels: this.labels,
      centre: body => this.#solar ? this.#solar.bodyScene(body) : body === 'earth' ? new T.Vector3() : this.#moonScene.clone(),
      request: () => this.request()
    }, colors.target);
    this.#gizmo = new NodeGizmo({
      camera: this.camera, canvas, controls: this.controls, scene: this.scene, labels: this.labels,
      trajectory: () => this.#trajectory,
      scenePos: (g, r, t) => this.#scenePos(g, r, t),
      pathAt: (x, y, px) => this.#pathAt(x, y, px),
      now: () => this.#time || this.#getTime(),
      request: () => this.request()
    }, gizmoColors(colors));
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

  /** the plan's nodes (by their index in the plan's list) and the one whose handles are shown */
  setNodes(marks: NodeMark[], selected: number | null): void { this.#gizmo.setNodes(marks, selected); }
  /** what the page does when a node is clicked, dragged or added */
  setNodeEvents(e: NodeEvents | null): void { this.#gizmo.setEvents(e); }
  /** the selected node's handles drawn: every axis, or Simple mode's two in the plane (prograde and radial) */
  setNodeAxes(axes: readonly ('p' | 'n' | 'r')[]): void { this.#gizmo.setAxes(axes); }

  /** Simple mode's flat map: the camera straight above the plane of unit normal n (the planner's frame), looking down it with the
   *  plane's up at the top of the view, as far from what it looks at as it was; a drag then pans and the wheel or a pinch zooms, and
   *  nothing turns it. setFocus, frame and a moving focus move the camera along its own line of sight, so it stays above the plane.
   *  null: the 3D view, turned by a drag again, from 35° off the plane's normal. */
  setFlat(f: { n: Vec3; up: Vec3 } | null): void {
    const was = this.#flat, c = this.controls, cam = this.camera;
    this.#flat = f;
    if (!f && !was) return;
    /* a glide still under way from a turn is spent first, so it does not carry on once the view is set */
    c.enableDamping = false; c.update(); c.enableDamping = true;
    const len = cam.position.distanceTo(c.target) || 3.6;
    if (f) {
      cam.up.copy(dirOf(f.up));
      cam.position.copy(c.target).addScaledVector(dirOf(f.n), len);
      c.enableRotate = false;
      c.mouseButtons.LEFT = T.MOUSE.PAN;
      c.touches.ONE = T.TOUCH.PAN;
    } else if (was) {
      const tilt = 35 * Math.PI / 180, d = dirOf(was.n).multiplyScalar(Math.cos(tilt)).addScaledVector(dirOf(was.up), -Math.sin(tilt));
      cam.up.set(0, 1, 0);
      cam.position.copy(c.target).addScaledVector(d.normalize(), len);
      c.enableRotate = true;
      c.mouseButtons.LEFT = T.MOUSE.ROTATE;
      c.touches.ONE = T.TOUCH.ROTATE;
    }
    cam.lookAt(c.target);
    this.request();
  }
  #flat: { n: Vec3; up: Vec3 } | null = null;
  /** the flat map's plane, or null in 3D: for the browser tests */
  get flat(): { n: Vec3; up: Vec3 } | null { return this.#flat; }
  /** mode B's orbit wanted to draw, with its handles and the chosen transfer (null: none) */
  setTarget(show: TargetShow | null): void { this.#target.setTarget(show); }
  /** Pull the camera back along its own direction until a sphere of rKm about a body fits the view, with a margin; never in, and
   *  only while the view looks at that body (a geostationary ghost is six and a half Earth radii across, past the view's edges). */
  frame(body: string, rKm: number): void {
    if (this.#focus !== body) return;
    const half = Math.tan(this.camera.fov * Math.PI / 360) * Math.min(1, this.camera.aspect);
    const need = Math.min(this.controls.maxDistance, rKm * U * 1.3 / half);
    const d = this.camera.position.clone().sub(this.controls.target);
    if (d.length() >= need) return;
    this.camera.position.copy(this.controls.target).add(d.setLength(need));
    this.request();
  }
  /** what the page does when one of its handles is dragged */
  setTargetEvents(e: TargetEvents | null): void { this.#target.setEvents(e); }
  /** the words under the Moon drawn where it will be as the craft gets there: from its instant (UTC ms), and whether the craft
   *  hits it there */
  setEncounterWords(f: (t: number, impact: boolean) => string): void { this.#ghostWords = f; this.#rebuildPaths(); this.request(); }
  /** the same for any body, in the Sun's sky: from its name, the instant and whether the craft hits it */
  setBodyWords(f: (name: string, t: number, impact: boolean) => string): void { this.#bodyWords = f; }
  /** the words an arc's periapsis and apoapsis are labelled with on the view: Pe and Ap, or Simple mode's plain ones */
  setApsisWords(w: { pe: string; ap: string }): void {
    if (w.pe === this.#apsisWords.Pe && w.ap === this.#apsisWords.Ap) return;
    this.#apsisWords = { Pe: w.pe, Ap: w.ap };
    this.#sync();
  }
  #apsisWords: Record<'Pe' | 'Ap', string> = { Pe: 'Pe', Ap: 'Ap' };

  /** The Moon drawn or not: its check mark (the plan is then flown about the Earth alone, or among the planets without it). */
  setMoonShown(shown: boolean): void {
    this.#moonShown = shown;
    this.#moon.visible = shown;
    this.#soi.visible = shown;
    if (this.#moonOrbit) this.#moonOrbit.visible = shown;
    if (!shown) this.labels.drop('moon');
    this.#rebuildPaths();
    this.#buildTurning();
    this.request();
  }
  #moonShown = true;

  /** The pair whose Lagrange points are drawn (show), and whether the view turns with it (turn): the frame those points stand still
   *  in, the Moon's L1 on a line from the Earth through the Moon. Turning, the plan is drawn as that frame sees it (lpoints.ts,
   *  turningPath: each point turned at its own instant), and what belongs to the fixed frame is not: the plan's arcs, the orbits of
   *  the bodies, the nodes and the orbit wanted. bary: the barycentre's name. null: neither. */
  setPair(pair: Pair | null, show: boolean, turn: boolean, bary: string): void {
    const key = (x: { pair: Pair; turn: boolean } | null) => x ? pairKey(x.pair) + (x.turn ? ' turning' : '') : '';
    const was = key(this.#pair), shown = this.#pair?.show ? pairKey(this.#pair.pair) : '';
    this.#pair = pair ? { pair, show, turn } : null;
    this.#lp.setWords(bary);
    /* the points shown afresh (or another pair's): the view pulls back until all five are in sight, once they are placed */
    if (pair && show && shown !== pairKey(pair)) this.#frameLp = true;
    if (was !== key(this.#pair)) {
      if (!this.#turning()) { this.#solar?.setSpin(null); this.#spin = null; }
      this.#rebuildPaths();
      this.#buildTurning();
    }
    this.request();
  }

  /** the sky the pair's places come from, while it holds both of the pair's bodies */
  #pairSky(): Sky<string> | null {
    const p = this.#pair?.pair, sky = this.#solar ? this.#solar.sky : this.#moonShown ? this.#emSky : null;
    return p && sky && p.primary in sky.bodies && p.secondary in sky.bodies ? sky : null;
  }
  #turning(): boolean { return !!this.#pair?.turn && this.#pairSky() !== null; }
  #frameLp = false;

  /** Pull the camera back along its own direction until every point drawn is in sight about the focus, with a margin; never in. */
  #frameLagrange(): void {
    const ms = this.#lp.markers();
    if (!ms.length) return;
    /* the camera's own axes: it is moved along the line it looks down, so each point's offset across the view stays as it is and
       only its depth changes. A point a distance D back keeps inside the view's middle FIT of each half-width when D is at least
       its depth toward the camera plus its offset over the half-width's slope; the nearer side's points project wider, so a fit
       by distance from the centre alone left L2 at the edge of a phone's view */
    this.camera.updateMatrixWorld();
    const e = this.camera.matrixWorld.elements;
    const right = new T.Vector3(e[0], e[1], e[2]), up = new T.Vector3(e[4], e[5], e[6]), back = new T.Vector3(e[8], e[9], e[10]);
    const tanV = Math.tan(this.camera.fov * Math.PI / 360) * FIT, tanH = tanV * this.camera.aspect;
    let need = 0;
    for (const m of ms) {
      const p = m.at.clone().sub(this.controls.target);
      need = Math.max(need, p.dot(back) + Math.max(Math.abs(p.dot(right)) / tanH, Math.abs(p.dot(up)) / tanV));
    }
    need = Math.min(this.controls.maxDistance, need);
    const d = this.camera.position.clone().sub(this.controls.target);
    if (d.length() >= need) return;
    this.camera.position.copy(this.controls.target).add(d.setLength(need));
  }

  /** the pair at an instant: its points, and its frame's axes as rows, in the primary's axes and in ICRF */
  #pairAt(t: number): { lp: LPoints; frame: M3; icrf: M3 } | null {
    const sky = this.#pairSky(), p = this.#pair?.pair;
    if (!sky || !p) return null;
    if (sky.span) t = Math.min(Math.max(t, sky.span.from), sky.span.to);
    const ps = pairState(sky, p, t), lp = lagrangeOf(ps.s, ps.gm1, ps.gm2);
    const frame: M3 = [lp.er.x, lp.er.y, lp.er.z, lp.et.x, lp.et.y, lp.et.z, lp.h.x, lp.h.y, lp.h.z];
    /* a primary reckoned in the mean equator of date (the Earth): its axes out of it into ICRF */
    return { lp, frame, icrf: sky.bodies[p.primary]!.frame === 'mod' ? mul3(frame, j2000ToModMatrix(t)) : frame };
  }

  /** The plan as the frame turning with the pair sees it: a line for each arc's run of points, in its colour, each chunk placed at its
   *  first point (about the primary, scene units) and moved each frame to keep the view's own origin where it is (#placeTurning). */
  #buildTurning(): void {
    if (this.#turnLine) { dropChunks(this.scene, this.#turnLine.chunks); this.#turnLine = null; }
    const tr = this.#trajectory as unknown as AnyTrajectory<string> | null, p = this.#pair?.pair;
    if (!tr || !p || !this.#turning()) return;
    const pts = turningPath(tr, p), chunks: Chunk[] = [];
    for (let k = 0; k < pts.length;) {
      let j = k;
      while (j + 1 < pts.length && pts[j + 1]!.arc === pts[k]!.arc) j++;
      /* each run starts where the one before ends, so the line is unbroken */
      const run = pts.slice(k > 0 ? k - 1 : k, j + 1).map(q => toScene(q.r));
      if (run.length >= 2) chunks.push(...chunked(this.scene, run, this.#arcColor(tr, pts[k]!.arc)));
      k = j + 1;
    }
    for (const c of chunks) c.group.userData.off = c.group.position.clone();
    this.#turnLine = { chunks, pts };
  }
  #arcColor(tr: AnyTrajectory<string>, i: number): string {
    const g = tr.segments[i]!, firstBurn = tr.segments.findIndex(x => x.end === 'node');
    return g.body === 'earth' ? (firstBurn >= 0 && i > firstBurn ? this.#colors.planned : this.#colors.earthArc)
      : g.body === 'moon' ? this.#colors.moonArc : g.body === 'sun' ? this.#colors.planned : this.#colors.marker;
  }

  /** The turning frame's line where it is drawn now: about the view's origin, which is the primary in the Earth's own view and the
   *  view's root among the planets (rho: the root's place about the primary, in the frame's axes, km); and the craft on it. */
  #placeTurning(t: number, P: { frame: M3 }, rho: Vec3): void {
    const off = toScene(rho);
    for (const c of this.#turnLine?.chunks ?? []) c.group.position.copy(c.group.userData.off as T.Vector3).sub(off);
    const tr = this.#trajectory as unknown as AnyTrajectory<string> | null, p = this.#pair!.pair;
    const c = tr ? craftIn(tr, t, tr.sky, p.primary) : null;
    this.#craftWorld = c ? toScene(sub(mul(P.frame, c.at.r), rho)) : null;
  }

  /** the pair's points where the view draws them: `at` takes a place about the primary (km, the primary's axes) into the scene */
  #placePoints(lp: LPoints, at: (v: Vec3) => T.Vector3): void {
    if (!this.#pair?.show) { this.#lp.place(null); return; }
    const points = {} as Record<LName, T.Vector3>;
    for (const k of L_NAMES) points[k] = at(lp.at[k]);
    const place: LPointsAt = { points, primary: at(ZERO), secondary: at(lp.second), bary: at(lp.bary) };
    const c = this.renderer.domElement, R = this.#pairSky()!.bodies[this.#pair.pair.primary]!.R;
    this.camera.updateMatrixWorld();
    this.#lp.place(place, this.camera, c.clientWidth || 1, c.clientHeight || 1, Math.hypot(lp.bary.x, lp.bary.y, lp.bary.z) < R);
  }

  /** Fly the view among the planets (a sky about the Sun: its layer draws them, and places the Earth's own group), or, with null,
   *  about the Earth and its Moon alone, as it always has. */
  setSky(sky: Sky<string> | null): void {
    if ((this.#solar?.sky ?? null) === sky) return;
    /* the planets on other decades (a longer horizon, a start moved): the same view, kept where it is */
    if (this.#solar && sky) { this.#solar.setSky(sky); this.#sync(); return; }
    this.#solar?.dispose();
    this.#solar = null;
    if (sky) {
      this.#solar = new SolarLayer({
        root: this.scene, camera: this.camera, canvas: this.renderer.domElement, labels: this.labels, ring: this.#ghostRingMat.map!,
        then: (name, t, impact) => this.#bodyWords(name, t, impact), apsis: kind => this.#apsisWords[kind]
      }, sky, { earthArc: this.#colors.earthArc, moonArc: this.#colors.moonArc, planned: this.#colors.planned, other: this.#colors.marker });
    } else {
      this.#earthGroup.matrix.identity();
      this.#earthGroup.matrixWorldNeedsUpdate = true;
      this.#craft.position.set(0, 0, 0);
    }
    this.#sun.visible = !sky;
    /* out past Pluto, ten million Earth radii, among the planets; a few hundred about the Earth */
    this.camera.far = sky ? 1e7 : 2e4;
    this.camera.updateProjectionMatrix();
    this.labels.drop('moon');
    this.#sync();
    this.setFocus(this.#focus);
  }

  /** where the nodes, the selected node's handles and every tenth point of the drawn path are on screen (CSS px), as the last
   *  frame drew them: for the browser tests, which press and drag them */
  testPoints(): {
    nodes: { id: number; x: number; y: number }[]; handles: { id: string; x: number; y: number }[]; path: { x: number; y: number }[];
    target: { id: string; x: number; y: number }[];
    /** the Moon drawn where it will be as the craft gets there: its instant, its centre in the scene and on screen, whether shown */
    ghosts: { t: number; at: number[]; x: number; y: number; shown: boolean; ring: boolean; body?: string }[];
    /** among the planets: the view's root, each body's place on screen and whether it is drawn as a ring, and the craft's */
    root?: string; bodies?: { id: string; x: number; y: number; front: boolean; ring: boolean }[]; craft?: { x: number; y: number; front: boolean } | null;
    /** the Lagrange points drawn (each L and the barycentre, on screen), and, turning with their pair, the plan as that frame sees
     *  it (its points, and each on screen), the Moon and the craft on screen */
    lp: { id: string; x: number; y: number; front: boolean }[];
    turning: { points: number; path: { x: number; y: number }[]; moon: { x: number; y: number; front: boolean }; craft: { x: number; y: number; front: boolean } | null } | null;
  } {
    const c = this.renderer.domElement, w = c.clientWidth, h = c.clientHeight, v = new T.Vector3(), path: { x: number; y: number }[] = [];
    const seen = (at: T.Vector3) => { const q = at.clone().project(this.camera); return { x: (q.x + 1) / 2 * w, y: (1 - q.y) / 2 * h, front: q.z <= 1 }; };
    const lp = this.#lp.markers().map(m => ({ id: m.id, ...seen(m.at) }));
    let turning = null as ReturnType<MissionScene['testPoints']>['turning'];
    if (this.#turning()) {
      const tp: { x: number; y: number }[] = [];
      for (const ch of this.#turnLine?.chunks ?? []) {
        const pos = ch.line.geometry.getAttribute('position') as T.BufferAttribute;
        for (let k = ch.k0 === 0 ? 0 : 1; k < pos.count; k++) { const q = seen(new T.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)).add(ch.group.position)); if (q.front) tp.push({ x: q.x, y: q.y }); }
      }
      const moon = this.#solar ? this.#moonScene.clone().applyMatrix4(this.#earthGroup.matrix) : this.#moonWorld;
      turning = { points: this.#turnLine?.pts.length ?? 0, path: tp, moon: seen(moon), craft: this.#craftWorld ? seen(this.#craftWorld) : null };
    }
    for (const p of this.#picks) for (let k = 0; k < p.nus.length; k += 10) {
      if (p.pts) v.copy(p.pts[k]!); else v.set(p.rel![3 * k]!, p.rel![3 * k + 1]!, p.rel![3 * k + 2]!).add(this.#anchorScene(p.g));
      v.project(this.camera);
      if (v.z <= 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) path.push({ x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h });
    }
    if (this.#solar) {
      /* the planets' view: every drawn point of the path (not every tenth), the bodies and the craft */
      const onScreen = (at: T.Vector3) => { const q = at.clone().project(this.camera); return { x: (q.x + 1) / 2 * w, y: (1 - q.y) / 2 * h, front: q.z <= 1 }; };
      const craft = this.#solar.craftScene();
      return {
        ...this.#gizmo.screenPoints(), target: this.#target.screenPoints(),
        path: this.#solar.pathPoints().map(p => ({ arc: p.arc, at: p.at.toArray(), ...onScreen(p.at) })),
        ghosts: this.#solar.ghosts().map(g => ({ t: g.t, at: g.at.toArray(), ...onScreen(g.at), shown: g.shown, ring: g.ring, body: g.id })),
        root: this.#solar.root, bodies: this.#solar.bodies().map(b => ({ id: b.id, ...onScreen(b.at), ring: b.ring })), craft: craft ? onScreen(craft) : null,
        lp, turning
      };
    }
    const ghosts = this.#ghosts.map(g => {
      const at = new T.Vector3().setFromMatrixPosition(g.mesh.matrix).applyMatrix4(this.#earthGroup.matrix);
      v.copy(at).project(this.camera);
      return { t: g.t, at: at.toArray(), x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, shown: g.mesh.visible, ring: g.ring.visible };
    });
    return { ...this.#gizmo.screenPoints(), path, target: this.#target.screenPoints(), ghosts, lp, turning };
  }

  setColors(c: SceneColors): void {
    this.#colors = c;
    this.#gizmo.setColors(gizmoColors(c));
    this.#target.setColor(c.target);
    (this.#craft.material as T.PointsMaterial).color.set(c.marker);
    (this.#soi.material as T.MeshBasicMaterial).color.set(c.soi);
    this.#rebuildPaths();
    this.#moonOrbitFor = NaN;
    this.request();
  }

  setFocus(f: string): void {
    this.#focus = f;
    const at = this.#focusPoint();
    const d = this.camera.position.clone().sub(this.controls.target);
    /* a body seen from a sensible distance: the Earth whole, the Moon whole, the craft close; among the planets, a planet whole and
       the Sun with the inner planets about it */
    const B = this.#solar && f !== 'craft' ? this.#solar.sky.bodies[f] : undefined;
    const want = B ? (f === 'sun' ? 2.5 * 149597870.7 * U : B.R * U * 3.6) : f === 'earth' ? 3.6 : f === 'moon' ? 1.4 : 0.25;
    d.setLength(Math.max(want, Math.min(d.length(), want * 4)));
    this.controls.target.copy(at);
    this.camera.position.copy(at).add(d);
    this.#focusAt.copy(at);
    this.controls.minDistance = B ? B.R * U * 1.08 : f === 'earth' ? 1.08 : f === 'moon' ? R_MOON * U * 1.08 : 0.01;
    this.controls.maxDistance = this.#solar ? 1e7 : 600;
    this.request();
  }

  setTrajectory(tr: Trajectory | null): void {
    this.#plan = tr;
    this.#sync();
  }
  /** The plan the scene draws: the one handed in, once it is flown in the sky the view is in. The page hands the scene a plan flown
   *  among the planets a moment before it turns the view to them, and one flown about the Earth a moment before it turns back; in
   *  between, nothing is drawn. */
  #sync(): void {
    const tr = this.#plan, sky = this.#solar?.sky;
    this.#trajectory = tr && (sky ? (tr.sky as unknown) === sky : tr.sky.root === 'earth') ? tr : null;
    this.#solar?.setTrajectory(this.#trajectory as unknown as Trajectory<string> | null);
    this.#rebuildPaths();
    this.#buildTurning();
    this.request();
  }

  dispose(): void {
    cancelAnimationFrame(this.#raf);
    this.#ro.disconnect();
    this.#solar?.dispose();
    if (this.#turnLine) dropChunks(this.scene, this.#turnLine.chunks);
    this.#lp.dispose();
    this.#gizmo.dispose();
    this.#target.dispose();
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

  /* A frame is drawn when one was asked for, while the camera still glides (OrbitControls' damping), while the clock moves, and
     while a node's handle is held (its burn grows each frame); with none of them the loop stops, and an idle view costs nothing
     until the next request. */
  #loop = (): void => {
    this.#raf = 0;
    const t = this.#getTime();
    const moved = t !== this.#time;
    if (moved) { this.#time = t; this.#dirty = true; }
    const holding = this.#gizmo.tick(performance.now());
    const damping = this.controls.update();
    if (this.#dirty || damping || holding) {
      this.#dirty = false;
      this.#place(t);
      /* pulled back for the points: everything that hangs on the camera (the points beside a body, the rings, the names) placed again */
      if (this.#frameLp) { this.#frameLp = false; this.#frameLagrange(); this.camera.updateMatrixWorld(); this.#place(t); }
      this.renderer.render(this.scene, this.camera);
      if (this.#solar) {
        const m = this.#earthGroup.matrix;
        this.labels.place(this.camera, this.renderer.domElement, this.#moonScene.clone().applyMatrix4(m), R_MOON * U, new T.Vector3().setFromMatrixPosition(m));
      } else this.labels.place(this.camera, this.renderer.domElement, this.#moonWorld, R_MOON * U);
      this.#onFrame?.();
    }
    if (damping || moved || holding) this.#raf = requestAnimationFrame(this.#loop);
  };

  #resize(): void {
    const c = this.renderer.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.request();
  }

  #focusPoint(): T.Vector3 {
    const turning = this.#turning();
    if (this.#focus === 'craft' && turning) return this.#craftWorld?.clone() ?? new T.Vector3();
    if (this.#solar) return this.#focus === 'craft' ? (this.#solar.craftScene()?.clone() ?? new T.Vector3()) : this.#solar.bodyScene(this.#focus);
    if (this.#focus === 'moon') return turning ? this.#moonWorld.clone() : toScene(moonPos(this.#time || this.#getTime()));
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
    const P = this.#pair ? this.#pairAt(t) : null;
    this.#spin = P && this.#turning() ? P.frame : null;
    if (this.#solar) { this.#placeSolar(t, P); return; }
    /* turning with the pair, the Earth's group (the Earth, the Moon, its sphere) is turned into the pair's frame now, about the Earth */
    const spin = this.#spin;
    if (spin) setTurn(this.#earthGroup.matrix, spin);
    else this.#earthGroup.matrix.identity();
    this.#earthGroup.matrixWorldNeedsUpdate = true;
    const world = (v: Vec3) => toScene(spin ? mul(spin, v) : v);
    this.#moonWorld.copy(spin ? world(m) : ms);
    if (P) this.#placePoints(P.lp, world);
    else this.#lp.place(null);
    /* the craft */
    const pos = this.#craft.geometry.getAttribute('position') as T.BufferAttribute;
    const c = this.#trajectory ? craftAt(this.#trajectory, t, moonAt) : null;
    /* the arc the craft is on decides which lunar orbit moves with the Moon now (#anchor): redraw when it changes */
    const seg = this.#trajectory ? this.#trajectory.segments.findIndex(g => t >= g.t0 && t <= g.t1) : -1;
    if (seg !== this.#seg) { this.#seg = seg; this.#rebuildPaths(); }
    this.#craft.visible = !!c;
    this.#craftWorld = c ? world(c.geo.r) : null;
    if (c) { const p = this.#craftWorld!; pos.setXYZ(0, p.x, p.y, p.z); pos.needsUpdate = true; this.#craft.geometry.computeBoundingSphere(); }
    /* a moving focus carries the camera with it */
    if (this.#focus !== 'earth') {
      const at = this.#focusPoint();
      const d = at.clone().sub(this.#focusAt);
      if (d.lengthSq() > 0) { this.camera.position.add(d); this.controls.target.add(d); this.#focusAt.copy(at); }
    }
    /* lunar orbits are drawn about the Moon (#anchor), so they stay round */
    this.#placeMoonRelative();
    if (this.#moonShown) this.labels.set('moon', 'Moon', this.#moonWorld, 'body');
    /* the Moon on arrival, until the clock reaches its instant, when the Moon itself is there; its ring while it is a dot. Turning
       with the pair, it is where that frame has it then: turned by the frame at its own instant, not now's */
    const h = this.renderer.domElement.clientHeight || 1, tanHalf = Math.tan(this.camera.fov * Math.PI / 360);
    this.#ghosts.forEach((g, k) => {
      g.mesh.visible = t < g.t;
      if (spin && g.spin) {
        const K = setTurn(new T.Matrix4(), mul3T(spin, g.spin));
        g.mesh.matrix.multiplyMatrices(K, g.base);
        g.ring.matrix.copy(K);
      } else { g.mesh.matrix.copy(g.base); g.ring.matrix.identity(); }
      g.mesh.matrixWorldNeedsUpdate = true;
      g.ring.matrixWorldNeedsUpdate = true;
      const at = this.#tmp.setFromMatrixPosition(g.mesh.matrix).applyMatrix4(this.#earthGroup.matrix);
      g.ring.visible = g.mesh.visible && 2 * R_MOON * U / (at.distanceTo(this.camera.position) * tanHalf) * h / 2 < GHOST_RING_BELOW;
      if (g.mesh.visible) this.labels.set('ghost-' + k, g.text, at, 'ghost');
      else this.labels.drop('ghost-' + k);
    });
    /* the nodes sit on the arcs as drawn, and the handles keep their size on screen as the camera moves */
    this.#gizmo.update();
    this.#target.update();
  }

  /** The frame among the planets: the layer places the bodies, their orbits and the plan's arcs about the root (the focus's
   *  planet-level body), and the Earth's own group with them; the craft is where its arc is drawn; a focus that moves (or a root
   *  that changes, which moves everything) carries the camera with it. */
  #placeSolar(t: number, P: { lp: LPoints; frame: M3; icrf: M3 } | null): void {
    const solar = this.#solar!;
    solar.setSpin(this.#spin && P ? P.icrf : null);
    solar.place(t, solar.rootOf(this.#focus, t));
    solar.earthMatrix(this.#earthGroup.matrix);
    this.#earthGroup.matrixWorldNeedsUpdate = true;
    if (P) {
      /* the points about the primary: through the Earth's group about the Earth (the mean equator of date), else about the body */
      const p = this.#pair!.pair, mod = solar.sky.bodies[p.primary]!.frame === 'mod';
      this.#placePoints(P.lp, v => mod ? toScene(v).applyMatrix4(this.#earthGroup.matrix) : solar.offsetScene(p.primary, v));
      if (this.#spin) {
        /* the view's root about the primary, turned into the pair's frame: the turning line is drawn about it */
        const root = solar.root, rho = root === p.primary ? ZERO : mul(P.icrf, placeOf(solar.sky, root, p.primary, t, t));
        this.#placeTurning(t, P, rho);
      }
    } else this.#lp.place(null);
    /* the craft placed in double precision, its one point at its origin: it can be an AU from the root */
    const c = this.#spin ? this.#craftWorld : solar.craftScene(), pos = this.#craft.geometry.getAttribute('position') as T.BufferAttribute;
    this.#craft.visible = !!c;
    if (c) {
      this.#craft.position.copy(c);
      if (pos.getX(0) !== 0 || pos.getY(0) !== 0 || pos.getZ(0) !== 0) { pos.setXYZ(0, 0, 0, 0); pos.needsUpdate = true; this.#craft.geometry.computeBoundingSphere(); }
    }
    const at = this.#focusPoint(), d = at.clone().sub(this.#focusAt);
    if (d.lengthSq() > 0) { this.camera.position.add(d); this.controls.target.add(d); this.#focusAt.copy(at); }
    this.#gizmo.update();
    this.#target.update();
  }

  /** a lunar orbit: a closed arc about the Moon that the craft does not leave for the Earth's side */
  #orbitsMoon(g: Segment): boolean { return g.body === 'moon' && g.el.e < 1 && g.end !== 'soi-out'; }

  /** each drawn lunar orbit's run: the consecutive lunar orbits (joined by nodes) it is one of, which are drawn about one Moon */
  #runs = new Map<Segment, { t0: number; t1: number }>();
  #buildRuns(): void {
    this.#runs.clear();
    const segs = this.#trajectory?.segments ?? [];
    for (let i = 0; i < segs.length;) {
      if (!this.#orbitsMoon(segs[i]!)) { i++; continue; }
      let j = i;
      while (j + 1 < segs.length && this.#orbitsMoon(segs[j + 1]!)) j++;
      const span = { t0: segs[i]!.t0, t1: segs[j]!.t1 };
      for (let k = i; k <= j; k++) this.#runs.set(segs[k]!, span);
      i = j + 1;
    }
  }

  /** The instant whose Moon a lunar arc is drawn about, or null for an arc drawn as flown (each point with the Moon where it is
   *  when the craft passes). A lunar orbit is a loop about the Moon; drawn as flown, the Moon's own motion, 7,000 km in a low
   *  orbit's two hours, smears it into a coil beside the Moon. So a run of them is drawn about one Moon, at the instant nearest the
   *  one on screen within the run: where the Moon is now while the craft is in the run, where it is at the run's start before (so
   *  the run meets the arc that brought the craft in), at its end after (so it meets the arc that takes it away); and the run
   *  moves with the Moon. An arc that comes in from the Earth's side or leaves for it (a flyby, an escape) is drawn as flown, so
   *  it meets the Earth arcs it joins. An arc not drawn (a dragged node's patch) takes the run of the drawn arc it starts on. */
  #anchor(g: Segment): number | null {
    if (!this.#orbitsMoon(g)) return null;
    let span = this.#runs.get(g);
    if (!span) {
      const d = this.#trajectory?.segments.find(s => s.t0 === g.t0 && s.body === g.body);
      span = (d && this.#runs.get(d)) || { t0: g.t0, t1: g.t1 };
    }
    const now = this.#time || this.#getTime();
    return Math.min(span.t1, Math.max(span.t0, now));
  }
  /** where the Moon an anchored lunar arc is drawn about is in the scene */
  #anchorScene(g: Segment): T.Vector3 {
    const a = this.#anchor(g)!, now = this.#time || this.#getTime();
    return a === now ? this.#moonScene.clone() : toScene(moonPos(a));
  }

  /** where a point of an arc (km, centred on its body) at an instant is drawn, as the arc's own line draws it */
  #scenePos(g: Segment, r: Vec3, t: number): T.Vector3 {
    if (this.#solar) return this.#solar.scenePos(g as unknown as Segment<string>, r, t);
    if (g.body === 'earth') return toScene(r);
    if (this.#anchor(g) !== null) return toScene(r).add(this.#anchorScene(g));
    return toScene(add(r, moonPos(t)));
  }

  /** the drawn path's point nearest a canvas point (CSS px), within px: its arc and true anomaly */
  #pathAt(x: number, y: number, px: number): { g: Segment; nu: number } | null {
    if (this.#solar) return this.#solar.pathAt(x, y, px) as unknown as { g: Segment; nu: number } | null;
    const c = this.renderer.domElement, w = c.clientWidth, h = c.clientHeight;
    let best: { g: Segment; nu: number } | null = null, bd = px;
    const v = new T.Vector3();
    for (const p of this.#picks) {
      const n = p.nus.length, about = p.pts ? null : this.#anchorScene(p.g);
      for (let k = 0; k < n; k++) {
        if (p.pts) v.copy(p.pts[k]!);
        else v.set(p.rel![3 * k]!, p.rel![3 * k + 1]!, p.rel![3 * k + 2]!).add(about!);
        v.project(this.camera);
        if (v.z > 1) continue;
        const d = Math.hypot((v.x + 1) / 2 * w - x, (1 - v.y) / 2 * h - y);
        if (d < bd) { bd = d; best = { g: p.g, nu: p.nus[k]! }; }
      }
    }
    return best;
  }

  /** The Moon's face: its IAU orientation (moon-body.ts, after body.js) turned into the planner's frame by frames.ts's
   *  bodyFixedToModMatrix (held to the classic toFixed and to the librations by tests/mission/pieces.test.ts), then into the
   *  scene's axes. The sphere's own x axis is the prime meridian (the middle of the near side, and of the map) and its y axis
   *  the north pole, which is the body-fixed frame drawn with the scene's (x, z, −y): S·M·Sᵀ. */
  #placeMoon(t: number, at: T.Vector3): void { this.#orientMoon(this.#moon, t, at); }
  #orientMoon(mesh: T.Mesh, t: number, at: T.Vector3): void {
    const m = bodyFixedToModMatrix(moonBody().orientation(new Date(t)), t);
    const M = new T.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
    const S = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), St = S.clone().transpose();
    mesh.matrix.copy(S.multiply(M).multiply(St)).setPosition(at);
    mesh.matrixWorldNeedsUpdate = true;
  }

  /** The Moon drawn again, faint, where it will be as the craft gets there: at each visit's closest approach on the way in
   *  (patched.ts, encounters), where a flyby drawn as flown passes it at its periselene height; or, when that approach is on a
   *  lunar orbit drawn about one Moon (#anchor), at that Moon, which before the craft arrives is the Moon at the run's start, so
   *  the orbit is drawn round it. Shown until the clock reaches its instant (#place). */
  #placeGhosts(tr: Trajectory | null): void {
    const list = tr ? encounters(tr).filter(e => e.body === 'moon').map(e => {
      const g = tr.segments[e.arc]!, run = this.#orbitsMoon(g) ? this.#runs.get(g) : undefined;
      return { t: run ? run.t0 : e.t, impact: e.impact };
    }) : [];
    for (let k = list.length; k < this.#ghosts.length; k++) this.labels.drop('ghost-' + k);
    this.#ghosts = list.map((x, k) => {
      let p = this.#ghostPool[k];
      if (!p) {
        const mesh = new T.Mesh(this.#moon.geometry, this.#ghostMat);
        mesh.matrixAutoUpdate = false;
        mesh.renderOrder = 1;
        const rg = new T.BufferGeometry();
        rg.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
        const ring = new T.Points(rg, this.#ghostRingMat);
        ring.renderOrder = 9;
        ring.frustumCulled = false;
        ring.matrixAutoUpdate = false;
        p = { mesh, ring };
        this.#ghostPool.push(p);
        this.#earthGroup.add(mesh, ring);
      }
      const at = toScene(moonPos(x.t));
      this.#orientMoon(p.mesh, x.t, at);
      (p.ring.geometry.getAttribute('position') as T.BufferAttribute).setXYZ(0, at.x, at.y, at.z).needsUpdate = true;
      const spin = this.#turning() ? this.#pairAt(x.t)?.frame ?? null : null;
      return { ...p, t: x.t, impact: x.impact, text: this.#ghostWords(x.t, x.impact), base: p.mesh.matrix.clone(), spin };
    });
    for (let k = list.length; k < this.#ghostPool.length; k++) { this.#ghostPool[k]!.mesh.visible = false; this.#ghostPool[k]!.ring.visible = false; }
  }

  #buildMoonOrbit(t: number): void {
    this.#moonOrbitFor = t;
    if (this.#moonOrbit) { this.#earthGroup.remove(this.#moonOrbit); this.#moonOrbit.geometry.dispose(); (this.#moonOrbit.material as T.LineBasicMaterial).dispose(); }
    const pts: T.Vector3[] = [];
    for (let k = 0; k <= 240; k++) pts.push(toScene(moonPos(t + (k - 120) * 3 * 3600e3)));
    const g = new T.BufferGeometry().setFromPoints(pts);
    this.#moonOrbit = new T.Line(g, new T.LineBasicMaterial({ color: new T.Color(this.#colors.moonOrbit), transparent: true, opacity: 0.45 }));
    this.#moonOrbit.visible = this.#moonShown && !this.#turning();
    this.#earthGroup.add(this.#moonOrbit);
  }

  /* ---- the trajectory ------------------------------------------------------------------------------------------------- */

  /** lines per arc; a lunar orbit is kept as selenocentric points and placed about its Moon each frame (#anchor) */
  #moonRel: { line: T.Line; rel: Float32Array; g: Segment }[] = [];
  /** the labels of those arcs (their Pe and Ap), kept as offsets from the Moon and placed with them */
  #moonRelLabels: { id: string; off: T.Vector3; g: Segment }[] = [];

  #rebuildPaths(): void {
    for (const ch of [...this.#paths.children]) {
      this.#paths.remove(ch);
      const l = ch as T.Line;
      l.geometry.dispose();
      (l.material as T.LineBasicMaterial).dispose();
    }
    this.#moonRel = [];
    this.#moonRelLabels = [];
    this.#picks = [];
    this.labels.clear('apsis');
    this.#buildRuns();
    const tr = this.#solar ? null : this.#trajectory;
    this.#placeGhosts(tr);
    /* turning with the pair, the plan is drawn as that frame sees it (#buildTurning), and so is the Moon's own orbit: not at all */
    const turning = this.#turning();
    this.#paths.visible = !turning;
    if (this.#moonOrbit) this.#moonOrbit.visible = this.#moonShown && !turning;
    if (!tr || turning) return;
    /* what comes after the first burn is the plan, not the orbit the craft is on: about the Earth it takes the planned colour,
       as KSP draws a manoeuvre's result apart from the current orbit */
    const firstBurn = tr.segments.findIndex(g => g.end === 'node');
    tr.segments.forEach((g, i) => {
      const pts = arcPoints(g);
      if (pts.length < 2) return;
      const planned = firstBurn >= 0 && i > firstBurn;
      const color = g.body === 'earth' ? (planned ? this.#colors.planned : this.#colors.earthArc) : this.#colors.moonArc;
      const anchored = this.#anchor(g) !== null;
      if (anchored) {
        /* a lunar orbit: drawn about its Moon (#anchor), placed each frame */
        const rel = new Float32Array(pts.length * 3);
        pts.forEach((p, k) => { rel[3 * k] = p.rel.x * U; rel[3 * k + 1] = p.rel.z * U; rel[3 * k + 2] = -p.rel.y * U; });
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(new Float32Array(rel), 3));
        const line = new T.Line(geo, new T.LineBasicMaterial({ color: new T.Color(color) }));
        line.frustumCulled = false;
        this.#paths.add(line);
        this.#moonRel.push({ line, rel, g });
        this.#picks.push({ g, nus: pts.map(p => p.nu), pts: null, rel });
      } else {
        const sp = pts.map(p => toScene(p.geo));
        const geo = new T.BufferGeometry().setFromPoints(sp);
        const line = new T.Line(geo, new T.LineBasicMaterial({ color: new T.Color(color) }));
        line.frustumCulled = false;
        this.#paths.add(line);
        this.#picks.push({ g, nus: pts.map(p => p.nu), pts: sp, rel: null });
      }
      this.#apsides(g, i, anchored ? this.#anchorScene(g) : null);
    });
  }

  #placeMoonRelative(): void {
    for (const { line, rel, g } of this.#moonRel) {
      const m = this.#anchorScene(g);
      const a = line.geometry.getAttribute('position') as T.BufferAttribute;
      for (let k = 0; k < a.count; k++) a.setXYZ(k, rel[3 * k]! + m.x, rel[3 * k + 1]! + m.y, rel[3 * k + 2]! + m.z);
      a.needsUpdate = true;
    }
    for (const { id, off, g } of this.#moonRelLabels) this.labels.move(id, this.#tmp.copy(off).add(this.#anchorScene(g)));
  }

  /** Pe and Ap of an arc. A lunar orbit drawn about its Moon (`about`, that Moon's scene place) labels them there too, and they
   *  move with it; any other arc labels them where the craft passes them, as its line is drawn. */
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
      const id = `apsis-${i}-${kind}`, text = `${this.#apsisWords[kind]} ${Math.round(r - B).toLocaleString('en-US')} km`;
      if (about) {
        const off = toScene(rel);
        this.#moonRelLabels.push({ id, off, g });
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
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const ZERO: Vec3 = Object.freeze({ x: 0, y: 0, z: 0 });
const mul = (m: M3, v: Vec3): Vec3 => ({ x: m[0] * v.x + m[1] * v.y + m[2] * v.z, y: m[3] * v.x + m[4] * v.y + m[5] * v.z, z: m[6] * v.x + m[7] * v.y + m[8] * v.z });
const mul3 = (a: M3, b: M3): M3 => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => a[3 * i]! * b[j]! + a[3 * i + 1]! * b[3 + j]! + a[3 * i + 2]! * b[6 + j]!)) as unknown as M3;
/** aᵀ·b */
const mul3T = (a: M3, b: M3): M3 => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => a[i]! * b[j]! + a[3 + i]! * b[3 + j]! + a[6 + i]! * b[6 + j]!)) as unknown as M3;
/** a turn of the planner's axes (rows of m) as the scene draws them, (x, z, −y): S·m·Sᵀ, into `out` */
function setTurn(out: T.Matrix4, m: M3): T.Matrix4 {
  const M = new T.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
  const S = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), St = S.clone().transpose();
  return out.copy(S.multiply(M).multiply(St));
}

/** seconds from true anomaly nu0 forward to nu on the conic, or null if it is not reached */
function timeAlong(el: Elements, nu0: number, nu: number): number | null {
  if (el.e < 1) { let d = timeFromPeri(el, nu) - timeFromPeri(el, nu0); if (d < 0) d += el.period; return d; }
  if (Math.abs(nu) >= Math.acos(-1 / el.e)) return null;
  const d = timeFromPeri(el, nu) - timeFromPeri(el, nu0);
  return d >= 0 ? d : null;
}

/** points along an arc: its own conic from where it starts to where it ends (a whole ellipse when it goes round), geocentric,
 *  and, for an arc about the Moon, selenocentric too (the Moon's place taken at each point's own instant) */
function arcPoints(g: Segment): { geo: Vec3; rel: Vec3; nu: number }[] {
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
  const nuOf = (k: number) => nu0 + (nu1 - nu0) * k / (n - 1);
  if (g.body === 'earth') return rel.map((p, k) => ({ geo: p, rel: p, nu: nuOf(k) }));
  return rel.map((p, k) => {
    const nu = nuOf(k);
    /* the instant the point is passed, for the Moon's place then. On a hyperbola the anomaly is taken in (−π, π], where its
       time is: wrapped to [0, 2π) the incoming leg of a flyby read as past the asymptote, and was drawn with the Moon held where
       it was at the sphere's edge */
    const w = el.e < 1 ? ((nu % TWO_PI) + TWO_PI) % TWO_PI : Math.atan2(Math.sin(nu), Math.cos(nu));
    const dt = timeAlong(el, el.nu, w) ?? 0;
    return { geo: add(p, moonPos(g.t0 + Math.min(dur, dt) * 1000)), rel: p, nu };
  });
}

const gizmoColors = (c: SceneColors) => ({ node: c.node, p: c.handleP, n: c.handleN, r: c.handleR });

/** Greenwich mean sidereal time, radians: satellite.js's own (IAU 1982), as the console's globe turns by */
const gmst = (ms: number): number => gstime(new Date(ms));
