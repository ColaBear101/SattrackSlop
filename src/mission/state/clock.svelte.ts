/* The planner's clock: when the plan starts, and the instant on screen. Its own, not the console's (the two pages run apart).
   While it plays, the exact instant moves every animation frame (the 3D view reads it then, through exact(), so the craft glides),
   and the reactive `now` the panels read is republished at most twenty times a second. */

const PUBLISH_MS = 50;
export const RATES = [1, 10, 100, 1000, 10000, 100000, 1000000, 10000000] as const;
export type Rate = (typeof RATES)[number];

class MissionClock {
  /** UTC ms the plan starts at: the craft's state is taken there */
  start = $state(0);
  /** UTC ms on screen (republished while playing) */
  now = $state(0);
  rate = $state<Rate>(1);
  playing = $state(false);
  #exact = 0;
  #raf = 0;
  #last = 0;
  #published = 0;

  constructor() {
    const t = Math.floor(Date.now() / 1000) * 1000;
    this.start = t;
    this.now = t;
    this.#exact = t;
  }
  /** the instant to the millisecond, between republishings */
  exact(): number { return this.#exact; }
  seek(ms: number): void {
    this.#exact = ms;
    this.now = ms;
  }
  /** move the plan's start (the instant on screen goes with it) */
  setStart(ms: number): void {
    const t = Math.floor(ms / 1000) * 1000;
    this.start = t;
    this.seek(t);
  }
  setRate(r: Rate): void { this.rate = r; }
  play(): void {
    if (this.playing) return;
    this.playing = true;
    this.#last = performance.now();
    this.#raf = requestAnimationFrame(this.#loop);
  }
  pause(): void {
    this.playing = false;
    cancelAnimationFrame(this.#raf);
    this.now = this.#exact;
  }
  toggle(): void { if (this.playing) this.pause(); else this.play(); }
  #loop = (t: number): void => {
    if (!this.playing) return;
    const dt = Math.min(250, t - this.#last);
    this.#last = t;
    this.#exact += dt * this.rate;
    if (t - this.#published >= PUBLISH_MS) { this.#published = t; this.now = this.#exact; }
    this.#raf = requestAnimationFrame(this.#loop);
  };
}

export const clock = new MissionClock();
