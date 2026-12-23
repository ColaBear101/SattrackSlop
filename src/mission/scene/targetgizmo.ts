/* Mode B's ghost in the map view: the orbit wanted, dashed, about its body, with its four handles (Pe and Ap as discs, the
   ascending node as a ring, the tilt point as a square) and their labels; and the chosen transfer's own path, its legs from the
   first burn to the last and a ring where each burn is given.

   A handle is picked on screen, as the nodes are. Dragged, the pointer's ray is met with the handle's own plane (the orbit's for Pe
   and Ap, the body's equator for the node, the plane round the node line for the tilt), and the point, in the planner's frame and
   km from the body's centre, is handed to the page once a frame; the page works out the orbit (src/lib/mission/wanted.ts, dragTo)
   and the transfers to it. Its pointer listener is registered before the nodes' gizmo's, and a press on one of its handles goes
   no further. */
import * as T from './three';
import type { Vec3 } from '../../lib/types';
import { R_EARTH } from '../../lib/mission/bodies';
import type { TargetGeometry, TargetHandle } from '../../lib/mission/wanted';
import type { Labels } from './labels';

export interface TargetEvents { drag(h: TargetHandle, q: Vec3, snap: boolean): void; dragging(on: boolean): void }

export interface TargetHost {
  readonly camera: T.PerspectiveCamera;
  readonly canvas: HTMLCanvasElement;
  readonly controls: { enabled: boolean };
  readonly scene: T.Scene;
  readonly labels: Labels;
  /** where the body the orbit wanted is about is drawn now: the Earth at the origin, the Moon where it is, any other in the Sun's sky */
  centre(body: string): T.Vector3;
  request(): void;
}

export interface TargetShow {
  body: string;
  geometry: TargetGeometry;
  labels: Record<TargetHandle, string>;
  /** the chosen transfer's legs and burns (km from the body's centre), or none */
  path: { legs: Vec3[][]; burns: Vec3[] } | null;
}

const U = 1 / R_EARTH;
/** km about the body's centre (planner frame) into the scene's axes, and back */
const local = (v: Vec3): T.Vector3 => new T.Vector3(v.x * U, v.z * U, -v.y * U);
const back = (v: T.Vector3): Vec3 => ({ x: v.x / U, y: -v.z / U, z: v.y / U });
const HANDLES: readonly TargetHandle[] = ['pe', 'ap', 'an', 'tilt'];
const PICK_PX = 16, PICK_PX_TOUCH = 26;

/** a white mark with a dark rim, for a Points marker the material's colour tints: a disc, a ring, a square or a diamond */
export function mark(kind: 'disc' | 'ring' | 'square' | 'diamond'): T.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(0,0,0,0.75)';
  const diamond = (d: number) => { g.beginPath(); g.moveTo(32, d); g.lineTo(64 - d, 32); g.lineTo(32, 64 - d); g.lineTo(d, 32); g.closePath(); g.fill(); };
  if (kind === 'square') { g.fillRect(6, 6, 52, 52); g.fillStyle = '#fff'; g.fillRect(13, 13, 38, 38); }
  else if (kind === 'diamond') { diamond(2); g.fillStyle = '#fff'; diamond(12); }
  else {
    g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(32, 32, kind === 'disc' ? 22 : 19, 0, Math.PI * 2);
    if (kind === 'disc') { g.fillStyle = '#fff'; g.fill(); } else { g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); }
  }
  return new T.CanvasTexture(c);
}

export class TargetGizmo {
  #host: TargetHost;
  #events: TargetEvents | null = null;
  #show: TargetShow | null = null;
  #color: string;
  /** everything drawn about the body's centre: the group is put there each frame */
  #group = new T.Group();
  #ghost: T.LineLoop | null = null;
  #legs: T.Line[] = [];
  #burns: T.Points | null = null;
  #tex = { disc: mark('disc'), ring: mark('ring'), square: mark('square') };
  #handles: Record<TargetHandle, T.Points>;
  #drag: TargetHandle | null = null;
  #pending: { h: TargetHandle; q: Vec3; snap: boolean } | null = null;
  #raf = 0;
  #touch = false;
  #ray = new T.Raycaster();

  constructor(host: TargetHost, color: string) {
    this.#host = host;
    this.#color = color;
    const pm = (map: T.CanvasTexture, size: number) =>
      new T.PointsMaterial({ map, color: new T.Color(color), size, sizeAttenuation: false, transparent: true, alphaTest: 0.2, depthTest: false });
    const pt = (map: T.CanvasTexture) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
      const p = new T.Points(g, pm(map, 15));
      p.renderOrder = 13; p.frustumCulled = false;
      this.#group.add(p);
      return p;
    };
    this.#handles = { pe: pt(this.#tex.disc), ap: pt(this.#tex.disc), an: pt(this.#tex.ring), tilt: pt(this.#tex.square) };
    this.#group.visible = false;
    host.scene.add(this.#group);
    const cv = host.canvas;
    cv.addEventListener('pointerdown', this.#onDown, { capture: true });
    cv.addEventListener('pointermove', this.#onMove);
    cv.addEventListener('pointerup', this.#onUp);
    cv.addEventListener('pointercancel', this.#onUp);
  }

  setEvents(e: TargetEvents | null): void { this.#events = e; }

  /** the orbit wanted to draw (null: none) */
  setTarget(show: TargetShow | null): void {
    this.#show = show;
    for (const l of this.#legs) { this.#group.remove(l); l.geometry.dispose(); (l.material as T.LineBasicMaterial).dispose(); }
    this.#legs = [];
    if (this.#ghost) { this.#group.remove(this.#ghost); this.#ghost.geometry.dispose(); (this.#ghost.material as T.LineDashedMaterial).dispose(); this.#ghost = null; }
    if (this.#burns) { this.#group.remove(this.#burns); this.#burns.geometry.dispose(); (this.#burns.material as T.PointsMaterial).dispose(); this.#burns = null; }
    this.#group.visible = !!show;
    if (!show) { for (const h of HANDLES) this.#host.labels.drop('target-' + h); this.#host.request(); return; }
    const pts = show.geometry.points.map(local);
    let len = 0;
    for (let k = 0; k < pts.length; k++) len += pts[k]!.distanceTo(pts[(k + 1) % pts.length]!);
    const dash = len / 180;
    const ghost = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),
      new T.LineDashedMaterial({ color: new T.Color(this.#color), dashSize: dash, gapSize: dash * 0.8, transparent: true, opacity: 0.95 }));
    ghost.computeLineDistances();
    ghost.frustumCulled = false;
    this.#group.add(ghost);
    this.#ghost = ghost;
    for (const leg of show.path?.legs ?? []) {
      const l = new T.Line(new T.BufferGeometry().setFromPoints(leg.map(local)),
        new T.LineBasicMaterial({ color: new T.Color(this.#color), transparent: true, opacity: 0.6 }));
      l.frustumCulled = false;
      this.#group.add(l);
      this.#legs.push(l);
    }
    if (show.path?.burns.length) {
      const g = new T.BufferGeometry().setFromPoints(show.path.burns.map(local));
      this.#burns = new T.Points(g, new T.PointsMaterial({ map: this.#tex.ring, color: new T.Color(this.#color), size: 11, sizeAttenuation: false, transparent: true, alphaTest: 0.2, depthTest: false }));
      this.#burns.renderOrder = 12; this.#burns.frustumCulled = false;
      this.#group.add(this.#burns);
    }
    for (const h of HANDLES) {
      const p = local(show.geometry[h]);
      const a = this.#handles[h].geometry.getAttribute('position') as T.BufferAttribute;
      a.setXYZ(0, p.x, p.y, p.z); a.needsUpdate = true;
    }
    this.#host.request();
  }

  setColor(c: string): void {
    this.#color = c;
    for (const h of HANDLES) (this.#handles[h].material as T.PointsMaterial).color.set(c);
    if (this.#show) this.setTarget(this.#show);
  }

  /** for this frame: about the body where it is drawn now, the handles' labels on them */
  update(): void {
    const s = this.#show;
    if (!s) return;
    this.#group.position.copy(this.#host.centre(s.body));
    for (const h of HANDLES) this.#host.labels.set('target-' + h, s.labels[h], local(s.geometry[h]).add(this.#group.position), 'target');
  }

  /** where the handles are on screen (CSS px), for the browser tests */
  screenPoints(): { id: TargetHandle; x: number; y: number }[] {
    const s = this.#show;
    if (!s) return [];
    return HANDLES.flatMap(h => { const p = this.#screen(local(s.geometry[h]).add(this.#group.position)); return p ? [{ id: h, ...p }] : []; });
  }

  dispose(): void {
    const cv = this.#host.canvas;
    cv.removeEventListener('pointerdown', this.#onDown, { capture: true });
    cv.removeEventListener('pointermove', this.#onMove);
    cv.removeEventListener('pointerup', this.#onUp);
    cv.removeEventListener('pointercancel', this.#onUp);
    cancelAnimationFrame(this.#raf);
    this.setTarget(null);
    this.#host.scene.remove(this.#group);
    for (const h of HANDLES) { this.#handles[h].geometry.dispose(); (this.#handles[h].material as T.PointsMaterial).dispose(); }
    for (const t of Object.values(this.#tex)) t.dispose();
  }

  /* ---- the pointer ------------------------------------------------------------------------------------------------------ */

  #screen(p: T.Vector3): { x: number; y: number } | null {
    const v = p.clone().project(this.#host.camera);
    if (v.z > 1) return null;
    const c = this.#host.canvas;
    return { x: (v.x + 1) / 2 * c.clientWidth, y: (1 - v.y) / 2 * c.clientHeight };
  }

  #pick(e: PointerEvent): TargetHandle | null {
    const s = this.#show;
    if (!s) return null;
    const b = this.#host.canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best: TargetHandle | null = null, bd = this.#touch ? PICK_PX_TOUCH : PICK_PX;
    for (const h of HANDLES) {
      const p = this.#screen(local(s.geometry[h]).add(this.#group.position));
      if (!p) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }

  /** where the pointer's ray meets the dragged handle's plane: km from the body's centre, planner frame */
  #hit(e: PointerEvent, h: TargetHandle): Vec3 | null {
    const s = this.#show;
    if (!s) return null;
    const c = this.#host.canvas, b = c.getBoundingClientRect();
    this.#ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), this.#host.camera);
    const o = this.#ray.ray.origin, d = this.#ray.ray.direction, n = local(s.geometry.normal[h]).normalize(), c0 = this.#group.position;
    const den = d.dot(n);
    if (Math.abs(den) < 1e-6) return null;                     // the plane seen edge on: no point in it under the pointer
    const t = c0.clone().sub(o).dot(n) / den;
    if (!(t > 0)) return null;
    return back(o.clone().addScaledVector(d, t).sub(c0));
  }

  #onDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    this.#touch = e.pointerType === 'touch';
    const h = this.#pick(e);
    if (!h) return;
    e.stopImmediatePropagation();                               // the nodes' gizmo never sees it
    e.preventDefault();
    this.#drag = h;
    this.#host.controls.enabled = false;
    try { this.#host.canvas.setPointerCapture(e.pointerId); } catch { /* a synthetic event has no capture */ }
    this.#events?.dragging(true);
  };

  #onMove = (e: PointerEvent): void => {
    const h = this.#drag;
    if (!h) return;
    const q = this.#hit(e, h);
    if (!q) return;
    this.#pending = { h, q, snap: e.shiftKey };
    if (!this.#raf) this.#raf = requestAnimationFrame(this.#flush);
  };

  #flush = (): void => {
    this.#raf = 0;
    const p = this.#pending;
    this.#pending = null;
    if (p) this.#events?.drag(p.h, p.q, p.snap);
  };

  #onUp = (e: PointerEvent): void => {
    if (!this.#drag) return;
    cancelAnimationFrame(this.#raf);
    this.#flush();
    this.#drag = null;
    try { this.#host.canvas.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
    this.#host.controls.enabled = true;
    this.#events?.dragging(false);
    this.#host.request();
  };
}
