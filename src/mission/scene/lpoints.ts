/* The Lagrange points of one pair drawn in the map view (src/lib/mission/lpoints.ts), as the Moon page drew the Earth and Moon's:
   the five as small diamonds with their names, the barycentre, the line the three collinear ones sit on (through both bodies) and
   the two equilateral triangles L4 and L5 make with the pair. The host says where: it hands each point already placed in the scene,
   as the view draws it (about the Earth or among the planets, turning with the pair or not). Each marker is placed in double
   precision, its one point at its own origin, and the lines about the secondary, so a pair an AU from the view's origin is drawn as
   finely as one about it. */
import * as T from './three';
import type { Labels } from './labels';
import { L_NAMES, type LName } from '../../lib/mission/lpoints';
import { mark } from './targetgizmo';

/** the Moon page's colours: the points gold, the barycentre the Moon's arcs' pink */
const INK = '#F0C674', BARY_INK = '#E2557E';
/** px on screen within which a point is drawn as one of the pair's bodies' dot: no marker or name over it (the Sun and Earth's L1 and
 *  L2 seen from a few AU, the barycentre beside the Sun) */
const CLOSE = 12;
const IDS = [...L_NAMES, 'bary'] as const;

/** each point, the pair's two bodies and their barycentre, in the scene */
export interface LPointsAt { points: Record<LName, T.Vector3>; primary: T.Vector3; secondary: T.Vector3; bary: T.Vector3 }

export class LPointsLayer {
  #labels: Labels;
  #root: T.Object3D;
  #group = new T.Group();
  #marks = new Map<LName | 'bary', T.Points>();
  #lines: T.LineSegments;
  #tex = mark('diamond');
  #baryWord = 'barycentre';

  constructor(root: T.Object3D, labels: Labels) {
    this.#labels = labels;
    this.#root = root;
    root.add(this.#group);
    for (const k of IDS) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
      const p = new T.Points(g, new T.PointsMaterial({ map: this.#tex, color: new T.Color(k === 'bary' ? BARY_INK : INK), size: k === 'bary' ? 9 : 12, sizeAttenuation: false, transparent: true, alphaTest: 0.2 }));
      p.frustumCulled = false;
      p.renderOrder = 8;
      this.#group.add(p);
      this.#marks.set(k, p);
    }
    const lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.BufferAttribute(new Float32Array(10 * 3), 3));
    this.#lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: new T.Color(INK), transparent: true, opacity: 0.32 }));
    this.#lines.frustumCulled = false;
    this.#group.add(this.#lines);
    this.#group.visible = false;
  }

  /** the barycentre's name, as the page words it */
  setWords(bary: string): void { this.#baryWord = bary; }

  /** Where the points are drawn now, as the camera sees them (canvas w × h CSS px); null: not drawn. A point within a few px of
   *  either body on screen is not drawn, nor the barycentre while it is inside the primary (`baryInside`). */
  place(at: LPointsAt | null, camera?: T.PerspectiveCamera, w = 1, h = 1, baryInside = false): void {
    if (!at) {
      if (this.#group.visible) { this.#group.visible = false; for (const k of IDS) this.#labels.drop('lp-' + k); }
      return;
    }
    this.#group.visible = true;
    const v = new T.Vector3(), px = (p: T.Vector3) => { v.copy(p).project(camera!); return { x: v.x * w / 2, y: v.y * h / 2 }; };
    const A = camera ? px(at.primary) : null, B = camera ? px(at.secondary) : null;
    const near = (p: T.Vector3) => { if (!A || !B) return false; const q = px(p); return Math.hypot(q.x - A.x, q.y - A.y) < CLOSE || Math.hypot(q.x - B.x, q.y - B.y) < CLOSE; };
    const show = (k: LName | 'bary', p: T.Vector3, text: string, hide: boolean) => {
      const m = this.#marks.get(k)!;
      m.position.copy(p);
      m.visible = !hide;
      if (hide) this.#labels.drop('lp-' + k); else this.#labels.set('lp-' + k, text, p, 'lpoint');
    };
    for (const k of L_NAMES) show(k, at.points[k], k, near(at.points[k]));
    show('bary', at.bary, this.#baryWord, baryInside || near(at.bary));
    /* the line from L3 through the primary, L1 and the secondary to L2; and the triangles, primary → L4 → secondary → L5 → primary */
    const o = at.secondary, pos = this.#lines.geometry.getAttribute('position') as T.BufferAttribute;
    const ends = [at.points.L3, at.points.L2, at.primary, at.points.L4, at.points.L4, at.secondary, at.secondary, at.points.L5, at.points.L5, at.primary];
    ends.forEach((p, k) => pos.setXYZ(k, p.x - o.x, p.y - o.y, p.z - o.z));
    pos.needsUpdate = true;
    this.#lines.geometry.computeBoundingSphere();
    this.#lines.position.copy(o);
  }

  /** each marker's place in the scene while they are drawn, for the browser tests */
  markers(): { id: string; at: T.Vector3 }[] {
    return this.#group.visible ? [...this.#marks].filter(([, p]) => p.visible).map(([id, p]) => ({ id, at: p.position.clone() })) : [];
  }

  dispose(): void {
    for (const p of this.#marks.values()) { p.geometry.dispose(); (p.material as T.Material).dispose(); }
    this.#lines.geometry.dispose();
    (this.#lines.material as T.Material).dispose();
    this.#tex.dispose();
    for (const k of IDS) this.#labels.drop('lp-' + k);
    this.#root.remove(this.#group);
  }
}
