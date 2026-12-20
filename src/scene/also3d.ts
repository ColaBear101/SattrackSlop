/* The spacecraft shown with the one on screen, on the globe (CHANGES-FROM-LEGACY.md, L104): for each, a dot and a ring that faces the
 * camera, in its own colour (the ring turns the in-view orange while it is 5 degrees or more above the observer's horizon, as the
 * map's marker does), its orbit about the present instant, and its name beside the dot, which a press puts on screen.
 *
 * A module of the rebuild's own, fetched only when there is one to draw (components/stage/AlsoGlobe.svelte): the scene (orbit3d, a
 * verbatim port) calls it once a frame through the one hook it has for it (setOverlay, CHANGED L104), after its camera has moved, so a
 * dot is drawn where its spacecraft is at the frame's instant. With none to draw it is never fetched and the scene is the old file's. The
 * dots are a little smaller than the spacecraft on screen's, and lie in the same scene, so the globe hides those behind it; a name is
 * hidden behind the globe as orbit3d hides its own. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const DEG = 180 / Math.PI;
/** the dot's radius and the ring's, against the spacecraft on screen's 0.016 and 0.030-0.037 (scene units: one Earth radius) */
const DOT_R = 0.013, RING_IN = 0.024, RING_OUT = 0.030;
const RING_N = 180;

export interface AlsoSat {
  satnum: string;
  name: string;
  colour: string;
  /** what the label says under the pointer */
  title: string;
  /** a propagator: at(ms) gives r (km, the inertial frame) or null */
  track: { at(ms: number): { r: { x: number; y: number; z: number } } | null; raw: unknown };
}

export interface AlsoHost {
  /** three.js, as the scene has it (scene/index.ts): this module imports none of the scene's, so the scene's chunk is cut as before */
  THREE: Any;
  /** the scene itself (orbit3d's own object, not the woken one): scene, camera, renderer, earth, setOverlay */
  orbit3d: Any;
  /** the central body: Re, toFixed, lookAngles */
  body: Any;
  /** the observer, read afresh each frame */
  obs: () => Any;
  /** the elevation mask, degrees */
  mask: number;
  /** the in-view colour (the token --contact) */
  inView: string;
  /** what a press on a name does (puts it on screen); null where there is nothing to press for (the embed): the names are then a picture */
  onPress: ((satnum: string) => void) | null;
}

interface Item {
  sat: AlsoSat;
  dot: Any; halo: Any; ring: Any; label: HTMLSpanElement;
  colour: Any; periodMs: number; ringMs: number | null; up: boolean | null;
}

/** a colour toward white by k (0..1), for a name that reads on the dark sky */
function lighter(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v + (255 - v) * k));
  return 'rgb(' + c.join(',') + ')';
}

export function makeAlso3D(h: AlsoHost) {
  const THREE = h.THREE, o = h.orbit3d, U = 1 / h.body.Re;
  const group = new THREE.Group();
  o.scene.add(group);
  const dotGeo = new THREE.SphereGeometry(DOT_R, 12, 10);
  const ringGeo = new THREE.RingGeometry(RING_IN, RING_OUT, 24);
  const hot = new THREE.Color(h.inView);
  /* the names: over the canvas, under the scene's own labels (its name, the pointer's), the key and the controls, in the DOM order */
  const canvas: HTMLCanvasElement = o.renderer.domElement;
  const box = document.createElement('div');
  box.className = 'o3-also-layer';
  box.setAttribute('aria-hidden', 'true');            // a picture's names: the dialog lists them, and its buttons do what a press does
  Object.assign(box.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden' });
  canvas.after(box);

  let items: Item[] = [];
  let ringWall = 0;
  const p = new THREE.Vector3(), v = new THREE.Vector3(), ray = new THREE.Vector3();

  function make(sat: AlsoSat): Item {
    const colour = new THREE.Color(sat.colour);
    const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: colour }));
    const halo = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }));
    const ring = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: .55 }));
    dot.visible = halo.visible = ring.visible = false;
    group.add(ring, dot, halo);
    const label = document.createElement('span');
    label.className = 'o3-also';
    label.dataset.satnum = sat.satnum;
    Object.assign(label.style, {
      position: 'absolute', display: 'none', transform: 'translate(10px, -50%)', pointerEvents: h.onPress ? 'auto' : 'none', cursor: 'pointer',
      fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-0)', fontWeight: '600', letterSpacing: '.06em', whiteSpace: 'nowrap',
      textShadow: '0 0 4px #05090C, 0 0 4px #05090C, 0 0 9px #05090C', padding: '2px 0'
    });
    /* a press is the label's: the globe under it does not start a drag */
    const press = h.onPress;
    if (press) {
      label.addEventListener('pointerdown', e => e.stopPropagation());
      label.addEventListener('click', () => press(sat.satnum));
    }
    box.appendChild(label);
    const no = (sat.track.raw as { no?: number } | undefined)?.no;
    const periodMs = no && no > 0 ? 2 * Math.PI / no * 60000 : 5400000;     // satrec.no is radians a minute
    const it: Item = { sat, dot, halo, ring, label, colour, periodMs, ringMs: null, up: null };
    paint(it);
    return it;
  }
  function paint(it: Item): void {
    it.label.textContent = it.sat.name;
    it.label.title = it.sat.title;
    it.label.style.color = lighter(it.sat.colour, .45);
  }
  function drop(it: Item): void {
    group.remove(it.ring, it.dot, it.halo);
    it.ring.geometry.dispose(); it.ring.material.dispose(); it.dot.material.dispose(); it.halo.material.dispose();
    it.label.remove();
  }

  /* the orbit about `ms`: one period, centred on it, as the scene draws the one on screen's */
  function buildRing(it: Item, ms: number): void {
    const pts: Any[] = [], half = it.periodMs / 2;
    for (let k = 0; k <= RING_N; k++) {
      const st = it.sat.track.at(ms - half + k * it.periodMs / RING_N);
      if (st) pts.push(new THREE.Vector3(st.r.x * U, st.r.z * U, -st.r.y * U));
    }
    it.ring.geometry.dispose();
    it.ring.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    it.ringMs = ms;
  }

  /* is a point behind the globe from the eye (orbit3d's behindEarth: only while the Earth is drawn) */
  function behind(cam: Any, q: Any): boolean {
    if (!o.earth) return false;
    const c = cam.position;
    ray.subVectors(q, c);
    const L = ray.length();
    if (!(L > 0)) return false;
    ray.divideScalar(L);
    const b = c.dot(ray), disc = b * b - (c.lengthSq() - 1);
    if (disc <= 0) return false;
    const t = -b - Math.sqrt(disc);
    return t > 0 && t < L;
  }

  function frame(cam: Any, simTime: Date, gmst: number): void {
    if (!items.length) return;
    const ms = simTime.getTime(), mk = Math.max(0.30, Math.min(2.4, cam.position.length() / 4.2));
    const w = canvas.clientWidth, hgt = canvas.clientHeight, obs = h.obs(), wall = performance.now();
    let rebuilt = false;
    for (const it of items) {
      const st = it.sat.track.at(ms);
      if (!st) { it.dot.visible = it.halo.visible = it.ring.visible = false; it.label.style.display = 'none'; continue; }
      p.set(st.r.x * U, st.r.z * U, -st.r.y * U);
      it.dot.position.copy(p); it.halo.position.copy(p); it.halo.lookAt(cam.position);
      it.dot.scale.setScalar(mk); it.halo.scale.setScalar(mk);
      it.dot.visible = it.halo.visible = true;
      /* one orbit rebuilt a frame at most, and only once the clock is two minutes from the one drawn (at 3600x, every 33 ms) */
      if (!rebuilt && (it.ringMs === null || (Math.abs(ms - it.ringMs) > 120000 && wall - ringWall > 120))) { buildRing(it, ms); ringWall = wall; rebuilt = true; }
      it.ring.visible = it.ringMs !== null;
      const look = h.body.lookAngles(obs, h.body.toFixed(st.r, gmst));
      const up = look.elevation * DEG >= h.mask;
      if (up !== it.up) { it.up = up; it.halo.material.color.copy(up ? hot : it.colour); }
      v.copy(p).project(cam);
      if (v.z > 1 || behind(cam, p)) { it.label.style.display = 'none'; continue; }
      it.label.style.display = 'block';
      it.label.style.left = ((v.x * .5 + .5) * w) + 'px';
      it.label.style.top = ((-v.y * .5 + .5) * hgt) + 'px';
    }
  }
  o.setOverlay(frame);

  return {
    /** Draw these, in place of what was drawn: one kept as it was when its number and its propagator are the same. */
    set(list: AlsoSat[]): void {
      const next: Item[] = [];
      for (const sat of list) {
        const old = items.find(it => it.sat.satnum === sat.satnum && it.sat.track === sat.track);
        if (old) {
          if (old.sat.colour !== sat.colour) { old.colour.set(sat.colour); old.dot.material.color.set(sat.colour); old.ring.material.color.set(sat.colour); old.up = null; }
          old.sat = sat; paint(old); next.push(old);
        } else next.push(make(sat));
      }
      for (const it of items) if (!next.includes(it)) drop(it);
      items = next;
    },
    /** how many are drawn, and where each is on the canvas (a test reads it) */
    get shown(): { satnum: string; label: boolean }[] { return items.map(it => ({ satnum: it.sat.satnum, label: it.label.style.display === 'block' })); }
  };
}

export type Also3D = ReturnType<typeof makeAlso3D>;
