/* The map view's labels: small text over the canvas (the Moon, Pe and Ap with their heights, the encounter), placed on the
   points they name each frame and hidden when the Earth or the Moon is in front of them or they are off screen. DOM spans
   written with textContent, as the console's globe labels are. */
import * as T from './three';

export type LabelKind = 'body' | 'apsis' | 'event' | 'node' | 'target' | 'ghost' | 'lpoint';

interface Item { el: HTMLSpanElement; at: T.Vector3; kind: LabelKind }

export class Labels {
  #root: HTMLElement;
  #items = new Map<string, Item>();
  #v = new T.Vector3();

  constructor(root: HTMLElement) { this.#root = root; }

  set(id: string, text: string, at: T.Vector3, kind: LabelKind): void {
    let it = this.#items.get(id);
    if (!it) {
      const el = document.createElement('span');
      el.className = 'mlabel mlabel-' + kind;
      el.setAttribute('aria-hidden', 'true');
      this.#root.appendChild(el);
      it = { el, at: at.clone(), kind };
      this.#items.set(id, it);
    }
    if (it.el.textContent !== text) it.el.textContent = text;
    it.at.copy(at);
  }

  /** move a label already set to a new point, keeping its text */
  move(id: string, at: T.Vector3): void { this.#items.get(id)?.at.copy(at); }

  /** take one label away */
  drop(id: string): void {
    const it = this.#items.get(id);
    if (it) { it.el.remove(); this.#items.delete(id); }
  }

  clear(kind: LabelKind): void {
    for (const [id, it] of this.#items) if (it.kind === kind) { it.el.remove(); this.#items.delete(id); }
  }

  dispose(): void { for (const it of this.#items.values()) it.el.remove(); this.#items.clear(); }

  /** the labels' screen places, for the instant just drawn; the Moon (centre and radius, scene units) hides what is behind it,
   *  except its own name, which sits at its centre, and the Earth (where it is drawn: the origin but among the planets) too */
  place(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement, moon: T.Vector3, moonR: number, earth: T.Vector3 = ORIGIN): void {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const cam = camera.position;
    const shown: { it: Item; box: Box }[] = [];
    for (const it of this.#items.values()) {
      this.#v.copy(it.at).project(camera);
      /* a body's name inside the Earth is the Earth's own, at its centre (among the planets): the Earth does not hide it */
      const own = it.kind === 'body' && it.at.distanceToSquared(earth) < 1;
      const on = this.#v.z < 1 && Math.abs(this.#v.x) <= 1.05 && Math.abs(this.#v.y) <= 1.05 && (own || !behind(cam, it.at, earth, 1)) &&
        (it.kind === 'body' || !behind(cam, it.at, moon, moonR));
      it.el.hidden = !on;
      if (!on) continue;
      const x = (this.#v.x + 1) / 2 * w, y = (1 - this.#v.y) / 2 * h;
      /* a label runs to the right of its point; one that would run past the view's right edge goes to its left (MapView's .flip):
         a planet's name by the right edge, among the planets, as a node's */
      const lw = widthOf(it.el.textContent ?? '', it.kind), flip = x + GAP + lw > w;
      if (it.el.classList.contains('flip') !== flip) it.el.classList.toggle('flip', flip);
      it.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (flip ? ' translateX(-100%)' : '');
      const o = OFFSET[it.kind], left = flip ? x - o.dx - lw : x + o.dx, top = y + o.dy;
      shown.push({ it, box: { left, right: left + lw, top, bottom: top + LINE } });
    }
    /* a label that would lie over a more important one is not drawn: a body's name over its orbit's Pe and Ap, seen from far off,
       keeps the name. The most important first, each kept unless it overlaps one kept before it. */
    shown.sort((a, b) => RANK[a.it.kind] - RANK[b.it.kind]);
    const kept: Box[] = [];
    for (const s of shown) {
      if (kept.some(k => overlap(k, s.box))) { s.it.el.hidden = true; continue; }
      kept.push(s.box);
    }
  }
}

interface Box { left: number; right: number; top: number; bottom: number }
/** where MapView's styles set a label from its point, px (.mlabel's margin, a node's and the Moon on arrival's own), and its height
 *  (12 px text at a line height of 1.3, 1 px of padding above and below) */
const OFFSET: Record<LabelKind, { dx: number; dy: number }> = {
  body: { dx: 8, dy: -8 }, lpoint: { dx: 8, dy: -8 }, node: { dx: 10, dy: 7 }, target: { dx: 8, dy: -8 }, ghost: { dx: 10, dy: 26 },
  event: { dx: 8, dy: -8 }, apsis: { dx: 8, dy: -8 }
};
const LINE = 18;
/** which label gives way to which: a body's name, then the Lagrange points, the nodes, the orbit wanted, the Moon on arrival, the
 *  events, and the orbit's Pe and Ap last */
const RANK: Record<LabelKind, number> = { body: 0, lpoint: 1, node: 2, target: 3, ghost: 4, event: 5, apsis: 6 };
/** whether two boxes overlap by more than a pixel each way */
const overlap = (a: Box, b: Box): boolean => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;

/** a label's width from its text, without asking the page for a layout: MapView's .mlabel is 12 px IBM Plex Mono (0.6 em a
 *  character) with 5 px of padding each side, set 8 px (a node's 10) right of its point; a body's name and the Moon on arrival are
 *  IBM Plex Sans, a body's at 600, whose capitals run wider: 8 px a character holds them ("Moon" is 40 px, not the mono's 39) */
const widthOf = (text: string, kind: LabelKind): number => text.length * (kind === 'body' || kind === 'ghost' ? 8 : 7.2) + 10;
const GAP = 10;

const ORIGIN = new T.Vector3();

/** whether a sphere (centre c, radius R; the Earth is radius 1 at the origin) stands between the camera and a point */
function behind(cam: T.Vector3, p: T.Vector3, c: T.Vector3, R: number): boolean {
  const o = cam.clone().sub(c);
  const d = p.clone().sub(cam), len = d.length();
  d.divideScalar(len);
  const b = o.dot(d), q = o.lengthSq() - R * R, disc = b * b - q;
  if (disc <= 0) return false;
  const t = -b - Math.sqrt(disc);
  return t > 0 && t < len - 1e-6;
}
