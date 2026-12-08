/* The plan's manoeuvre nodes in the map view, and the handles of the one selected, as KSP draws them: prograde and retrograde in
   yellow-green, normal and anti-normal in violet, radial out and in in cyan, the handle of the positive direction a disc and of
   the negative one a ring, each on a stalk from the node.

   They are the same size on screen however far the camera is, and they are picked on screen, by distance from the pointer, so a
   handle is as easy to catch close up as far away, and with a finger as with a mouse. A drag that starts on a handle or a node is
   the gizmo's own: OrbitControls is switched off until the pointer is let go. Holding a handle out changes its component every
   frame at the rate the pull gives (src/lib/mission/nodes.ts, handleRate), as KSP's handles do; a node dragged slides along its
   arc. A click (the pointer moved less than CLICK_PX since it went down, measured from where it went down, never summed: hand
   jitter is not a drag) on a node selects it, on the drawn path puts a node there, and elsewhere selects none. */
import * as T from './three';
import type { Vec3 } from '../../lib/types';
import type { Segment, Trajectory } from '../../lib/mission/patched';
import { nodeFrame, type Dv } from '../../lib/mission/node';
import { HANDLES, dragStep, nuAt, timeAtAnomaly, timeOnPatch, type Handle } from '../../lib/mission/nodes';
import type { Labels } from './labels';

export interface NodeMark { id: number; index: number; label: string }

/** what the page does with what the pointer does */
export interface NodeEvents {
  select(id: number | null): void;
  add(t: number): void;
  dv(id: number): Dv | null;
  setDv(id: number, dv: Dv): void;
  setTime(id: number, t: number): void;
  /** the arc a node slides on (the plan flown without it) */
  patch(id: number): Segment | null;
  fine(): boolean;
}

/** what the gizmo needs of the scene */
export interface GizmoHost {
  readonly camera: T.PerspectiveCamera;
  readonly canvas: HTMLCanvasElement;
  readonly controls: { enabled: boolean };
  readonly scene: T.Scene;
  readonly labels: Labels;
  trajectory(): Trajectory | null;
  /** where a point of an arc (km, centred on the arc's body) at an instant is drawn, as that arc's line is */
  scenePos(g: Segment, r: Vec3, t: number): T.Vector3;
  /** the drawn path's point nearest a canvas point, within px, or null */
  pathAt(x: number, y: number, px: number): { g: Segment; nu: number } | null;
  /** the instant on screen */
  now(): number;
  request(): void;
}

export interface GizmoColors { node: string; p: string; n: string; r: string }

/** a handle's stalk on screen, and how near the pointer must come, px (a finger is coarser) */
const HANDLE_PX = 46, PICK_PX = 16, PICK_PX_TOUCH = 26, CLICK_PX = 5;

interface SelectedNode { id: number; at: T.Vector3; axes: Record<'p' | 'n' | 'r', T.Vector3> }

type Drag =
  | { kind: 'handle'; id: number; h: Handle; dir: { x: number; y: number }; px: number; dv: Dv; last: number; shift: boolean }
  | { kind: 'node'; id: number; patch: Segment | null; slid: boolean };

/** a disc (or a ring) of white with a dark rim, for a Points marker the material's colour tints */
function spot(filled: boolean): T.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,0.75)'; g.fill();
  g.beginPath(); g.arc(32, 32, filled ? 22 : 19, 0, Math.PI * 2);
  if (filled) { g.fillStyle = '#fff'; g.fill(); } else { g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); }
  return new T.CanvasTexture(c);
}

const dirOf = (v: Vec3): T.Vector3 => new T.Vector3(v.x, v.z, -v.y).normalize();    // the scene draws (x, y, z) at (x, z, −y)

export class NodeGizmo {
  #host: GizmoHost;
  #events: NodeEvents | null = null;
  #marks: NodeMark[] = [];
  #selected: number | null = null;
  #group = new T.Group();
  #disc = spot(true);
  #ring = spot(false);
  #nodeMat: T.PointsMaterial;
  #nodeSel: T.PointsMaterial;
  #nodes: T.Points[] = [];
  #handles: { h: Handle; pt: T.Points; at: T.Vector3 }[] = [];
  #stalks: T.LineSegments;
  #drag: Drag | null = null;
  #downAt: { x: number; y: number } | null = null;
  #touch = false;
  /** where the selected node is drawn, and its frame's directions, for this frame */
  #sel: SelectedNode | null = null;

  constructor(host: GizmoHost, c: GizmoColors) {
    this.#host = host;
    const pm = (map: T.CanvasTexture, color: string, size: number) =>
      new T.PointsMaterial({ map, color: new T.Color(color), size, sizeAttenuation: false, transparent: true, alphaTest: 0.2, depthTest: false });
    this.#nodeMat = pm(this.#ring, c.node, 15);
    this.#nodeSel = pm(this.#ring, c.node, 21);
    for (const h of HANDLES) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
      const pt = new T.Points(g, pm(h.sign > 0 ? this.#disc : this.#ring, c[h.axis], 15));
      pt.renderOrder = 12; pt.frustumCulled = false; pt.visible = false;
      this.#group.add(pt);
      this.#handles.push({ h, pt, at: new T.Vector3() });
    }
    const sg = new T.BufferGeometry();
    sg.setAttribute('position', new T.BufferAttribute(new Float32Array(6 * 2 * 3), 3));
    sg.setAttribute('color', new T.BufferAttribute(new Float32Array(6 * 2 * 3), 3));
    this.#stalks = new T.LineSegments(sg, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.85 }));
    this.#stalks.renderOrder = 11; this.#stalks.frustumCulled = false; this.#stalks.visible = false;
    this.#group.add(this.#stalks);
    this.setColors(c);
    host.scene.add(this.#group);
    const cv = host.canvas;
    cv.addEventListener('pointerdown', this.#onDown, { capture: true });
    cv.addEventListener('pointermove', this.#onMove);
    cv.addEventListener('pointerup', this.#onUp);
    cv.addEventListener('pointercancel', this.#onCancel);
  }

  setEvents(e: NodeEvents | null): void { this.#events = e; }
  /** the axes whose handles are drawn and picked: all three, or Simple mode's two in the plane */
  setAxes(axes: readonly (keyof Dv)[]): void { this.#axes = new Set(axes); this.#host.request(); }
  #axes: ReadonlySet<keyof Dv> = new Set(['p', 'n', 'r']);

  setColors(c: GizmoColors): void {
    this.#nodeMat.color.set(c.node);
    this.#nodeSel.color.set(c.node);
    for (const x of this.#handles) (x.pt.material as T.PointsMaterial).color.set(c[x.h.axis]);
    const col = this.#stalks.geometry.getAttribute('color') as T.BufferAttribute;
    this.#handles.forEach((x, k) => {
      const cc = new T.Color(c[x.h.axis]);
      col.setXYZ(2 * k, cc.r, cc.g, cc.b); col.setXYZ(2 * k + 1, cc.r, cc.g, cc.b);
    });
    col.needsUpdate = true;
  }

  /** the nodes to draw (as the plan keeps them: index into its nodes) and the one selected */
  setNodes(marks: NodeMark[], selected: number | null): void {
    const was = this.#marks.map(m => m.id).join(), now = marks.map(m => m.id).join();
    this.#marks = marks;
    this.#selected = selected;
    if (was !== now) {
      for (const p of this.#nodes) { this.#group.remove(p); p.geometry.dispose(); }
      this.#nodes = marks.map(() => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
        const p = new T.Points(g, this.#nodeMat);
        p.renderOrder = 10; p.frustumCulled = false;
        this.#group.add(p);
        return p;
      });
      this.#host.labels.clear('node');
    }
    this.#host.request();
  }

  /** for this frame: where the nodes are, and the selected one's handles (a stalk HANDLE_PX long on screen) */
  update(): void {
    const tr = this.#host.trajectory();
    let sel: SelectedNode | null = null;
    for (let k = 0; k < this.#marks.length; k++) {
      const m = this.#marks[k]!, p = this.#nodes[k];
      if (!p) continue;
      const lid = 'node-' + m.id;
      /* a node is drawn where the plan burns it: the end of the arc it closes. One the plan never reaches is not drawn */
      const g = tr?.segments.find(x => x.end === 'node' && x.node === m.index) ?? null;
      p.visible = !!g;
      if (!g) { this.#host.labels.drop(lid); continue; }
      const at = this.#host.scenePos(g, g.s1.r, g.t1);
      /* placed in double precision, its one point at its origin: among the planets a node can be an AU from the view's root, where a
         single float is good to 13 km */
      p.position.copy(at);
      p.material = m.id === this.#selected ? this.#nodeSel : this.#nodeMat;
      this.#host.labels.set(lid, m.label, at, 'node');
      if (m.id === this.#selected) {
        const f = nodeFrame(g.s1);
        sel = { id: m.id, at, axes: { p: dirOf(f.P), n: dirOf(f.N), r: dirOf(f.R) } };
      }
    }
    this.#sel = sel;
    for (const x of this.#handles) x.pt.visible = !!sel && this.#axes.has(x.h.axis);
    this.#stalks.visible = !!sel;
    if (!sel) return;
    const cam = this.#host.camera, h = this.#host.canvas.clientHeight || 1;
    const perPx = 2 * cam.position.distanceTo(sel.at) * Math.tan(cam.fov * Math.PI / 360) / h;
    const pos = this.#stalks.geometry.getAttribute('position') as T.BufferAttribute;
    this.#handles.forEach((x, k) => {
      const d = this.#drag;
      const pull = d?.kind === 'handle' && d.h.id === x.h.id ? Math.max(-HANDLE_PX + 8, Math.min(3 * HANDLE_PX, d.px)) : 0;
      x.at.copy(sel.axes[x.h.axis]).multiplyScalar(x.h.sign * (HANDLE_PX + pull) * perPx).add(sel.at);
      x.pt.position.copy(x.at);
      /* the stalks about the node, as the node is placed (none for a handle not drawn) */
      pos.setXYZ(2 * k, 0, 0, 0);
      if (x.pt.visible) pos.setXYZ(2 * k + 1, x.at.x - sel.at.x, x.at.y - sel.at.y, x.at.z - sel.at.z);
      else pos.setXYZ(2 * k + 1, 0, 0, 0);
    });
    this.#stalks.position.copy(sel.at);
    pos.needsUpdate = true;
  }

  /** where the drawn nodes and the selected node's handles are on screen (CSS px), for the browser tests */
  screenPoints(): { nodes: { id: number; x: number; y: number }[]; handles: { id: string; x: number; y: number }[] } {
    const nodes: { id: number; x: number; y: number }[] = [];
    this.#marks.forEach((m, k) => {
      const p = this.#nodes[k];
      if (!p?.visible) return;
      const s = this.#screen(p.position);
      if (s) nodes.push({ id: m.id, ...s });
    });
    const handles = this.#sel ? this.#handles.flatMap(x => { const s = x.pt.visible ? this.#screen(x.at) : null; return s ? [{ id: x.h.id as string, ...s }] : []; }) : [];
    return { nodes, handles };
  }

  /** one frame of a held handle: the burn moves on at the pull's rate; true while a handle is held */
  tick(nowMs: number): boolean {
    const d = this.#drag;
    if (d?.kind !== 'handle') return false;
    const dt = Math.min(0.1, Math.max(0, (nowMs - d.last) / 1000));
    d.last = nowMs;
    const next = dragStep(d.dv, d.h, d.px, dt, d.shift || !!this.#events?.fine());
    if (next[d.h.axis] !== d.dv[d.h.axis]) { d.dv = next; this.#events?.setDv(d.id, next); }
    return true;
  }

  dispose(): void {
    const cv = this.#host.canvas;
    cv.removeEventListener('pointerdown', this.#onDown, { capture: true });
    cv.removeEventListener('pointermove', this.#onMove);
    cv.removeEventListener('pointerup', this.#onUp);
    cv.removeEventListener('pointercancel', this.#onCancel);
    this.#host.scene.remove(this.#group);
    this.#group.traverse(o => { const m = o as T.Points; m.geometry?.dispose(); (m.material as { dispose?: () => void } | undefined)?.dispose?.(); });
    this.#nodeMat.dispose(); this.#nodeSel.dispose(); this.#disc.dispose(); this.#ring.dispose();
  }

  /* ---- the pointer ------------------------------------------------------------------------------------------------------ */

  #local(e: PointerEvent): { x: number; y: number } {
    const b = this.#host.canvas.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }
  #screen(p: T.Vector3): { x: number; y: number } | null {
    const v = p.clone().project(this.#host.camera);
    if (v.z > 1) return null;
    const c = this.#host.canvas;
    return { x: (v.x + 1) / 2 * c.clientWidth, y: (1 - v.y) / 2 * c.clientHeight };
  }
  #pickPx(): number { return this.#touch ? PICK_PX_TOUCH : PICK_PX; }

  /** what is under a canvas point: the selected node's handles first (they sit on top), then the nodes */
  #pick(x: number, y: number): { kind: 'handle'; h: Handle; dir: { x: number; y: number } } | { kind: 'node'; id: number } | null {
    const r = this.#pickPx();
    const sel = this.#sel;
    if (sel) {
      const o = this.#screen(sel.at);
      let best: { kind: 'handle'; h: Handle; dir: { x: number; y: number } } | null = null, bd = r;
      for (const hd of this.#handles) {
        if (!this.#axes.has(hd.h.axis)) continue;
        const s = this.#screen(hd.at);
        if (!s || !o) continue;
        const len = Math.hypot(s.x - o.x, s.y - o.y);
        if (len < 6) continue;                                   // pointing at the camera: it lies on the node, not pickable
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < bd) { bd = d; best = { kind: 'handle', h: hd.h, dir: { x: (s.x - o.x) / len, y: (s.y - o.y) / len } }; }
      }
      if (best) return best;
    }
    let node: number | null = null, bd = r;
    for (let k = 0; k < this.#marks.length; k++) {
      const p = this.#nodes[k];
      if (!p || !p.visible) continue;
      const s = this.#screen(p.position);
      if (!s) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bd) { bd = d; node = this.#marks[k]!.id; }
    }
    return node === null ? null : { kind: 'node', id: node };
  }

  #onDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    this.#touch = e.pointerType === 'touch';
    const p = this.#local(e);
    this.#downAt = p;
    const hit = this.#pick(p.x, p.y);
    if (!hit) return;
    if (hit.kind === 'handle') {
      const id = this.#sel!.id, dv = this.#events?.dv(id);
      if (!dv) return;
      this.#drag = { kind: 'handle', id, h: hit.h, dir: hit.dir, px: 0, dv: { ...dv }, last: performance.now(), shift: e.shiftKey };
    } else {
      this.#drag = { kind: 'node', id: hit.id, patch: this.#events?.patch(hit.id) ?? null, slid: false };
    }
    this.#host.controls.enabled = false;
    try { this.#host.canvas.setPointerCapture(e.pointerId); } catch { /* a synthetic event has no capture */ }
    e.preventDefault();
    this.#host.request();
  };

  #onMove = (e: PointerEvent): void => {
    const p = this.#local(e), d = this.#drag, down = this.#downAt;
    if (d?.kind === 'handle' && down) {
      d.px = (p.x - down.x) * d.dir.x + (p.y - down.y) * d.dir.y;
      d.shift = e.shiftKey;
      this.#host.request();
      return;
    }
    if (d?.kind === 'node' && down) {
      if (!d.slid && Math.hypot(p.x - down.x, p.y - down.y) <= CLICK_PX) return;
      d.slid = true;
      const t = this.#slide(d, p.x, p.y);
      if (t !== null) this.#events?.setTime(d.id, t);
      return;
    }
    if (!d) {
      const hit = this.#pick(p.x, p.y);
      this.#host.canvas.style.cursor = hit?.kind === 'handle' ? 'grab' : hit || this.#host.pathAt(p.x, p.y, this.#pickPx()) ? 'pointer' : '';
    }
  };

  /** the instant on the dragged node's arc nearest the pointer on screen, taken the way the node is going (timeOnPatch) */
  #slide(d: Extract<Drag, { kind: 'node' }>, x: number, y: number): number | null {
    const g = d.patch;
    const m = this.#marks.find(k => k.id === d.id);
    const tr = this.#host.trajectory();
    if (!g || !m || !tr) return null;
    const cur = tr.segments.find(s => s.end === 'node' && s.node === m.index)?.t1;
    if (cur === undefined) return null;
    const el = g.el;
    const nu0 = el.e < 1 ? 0 : nuAt(g, g.t0), nu1 = el.e < 1 ? 2 * Math.PI : nuAt(g, g.t1);
    let best = Infinity, bestNu = NaN;
    const N = 240;
    for (let k = 0; k <= N; k++) {
      const nu = nu0 + (nu1 - nu0) * k / N;
      const c = Math.cos(nu), s = Math.sin(nu), r = el.p / (1 + el.e * c);
      const pr = { x: r * (c * el.P.x + s * el.Q.x), y: r * (c * el.P.y + s * el.Q.y), z: r * (c * el.P.z + s * el.Q.z) };
      const sp = this.#screen(this.#host.scenePos(g, pr, timeOnPatch(g, nu, cur)));
      if (!sp) continue;
      const dd = Math.hypot(sp.x - x, sp.y - y);
      if (dd < best) { best = dd; bestNu = nu; }
    }
    return Number.isFinite(bestNu) ? timeOnPatch(g, bestNu, cur) : null;
  }

  #end(e: PointerEvent): void {
    try { this.#host.canvas.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
    this.#host.controls.enabled = true;
    this.#drag = null;
    this.#host.request();
  }

  #onUp = (e: PointerEvent): void => {
    const p = this.#local(e), d = this.#drag, down = this.#downAt;
    this.#downAt = null;
    const click = !!down && Math.hypot(p.x - down.x, p.y - down.y) <= CLICK_PX;
    if (d) {
      this.#end(e);
      if (d.kind === 'node' && !d.slid) this.#events?.select(d.id);
      return;
    }
    if (!click || e.button !== 0) return;
    const hit = this.#host.pathAt(p.x, p.y, this.#pickPx());
    if (!hit) { this.#events?.select(null); return; }
    const t = timeAtAnomaly(hit.g, hit.nu, this.#host.now()) ?? timeAtAnomaly(hit.g, hit.nu, hit.g.t0);
    if (t !== null) this.#events?.add(t);
  };

  #onCancel = (e: PointerEvent): void => {
    this.#downAt = null;
    if (this.#drag) this.#end(e);
  };
}
