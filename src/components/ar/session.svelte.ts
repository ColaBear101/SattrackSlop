import { mount } from 'svelte';
import { app } from '../../state/app.svelte';

/* The AR view's way into the page, and the page's way to it.
 *
 * From bootAR() in legacy/index.html (main@4eadd7a), lines 12503-12565. The view (src/lib/ar/arview.ts, moved as it was) draws the sky over a
 * phone's camera; everything it says about the spacecraft comes from the provider built in provider.ts, which travels in the AR chunk. Every
 * call is cheap and synchronous, reads the page's live state, and writes none of it except through goLive and Use my location, which are the
 * page's own paths. The observer and the pass objects are read, never extended: the regression gate serialises them, and a key added to one
 * would move the baseline.
 *
 * The view is a chunk of its own, brought in only where it can be used - a device whose primary pointer is a finger, and the test build -
 * and brought in BEFORE its button is offered, never on the tap: on an iPhone the motion permission must be asked for inside the tap, with
 * nothing awaited first, so the controller has to be there and initialised when the tap arrives. For the same reason its markup is built
 * here once, as a direct child of <body>: opening the view makes every other child of <body> inert, and a root inside the app's own mount
 * node would be made inert with its parent. */

/** What the controller exposes (arview.ts is moved verbatim and carries no types of its own). */
export interface ArViewApi {
  init(o: { provider: unknown; root: HTMLElement; opener: HTMLElement; radarOpener?: HTMLElement | null }): boolean;
  open(o?: { mode?: 'ar' | 'radar'; look?: 'mouse' }): void;
  close(): void;
  project(az: number, el: number): { x: number; y: number; on: boolean; front: boolean } | null;
  readonly isOpen: boolean;
  readonly state: string;
  readonly probe: Record<string, unknown>;
}

type Chunk = typeof import('./chunk');

class ArSession {
  /** The controller is up and its markup is in the page. */
  ready = $state(false);
  /** The primary pointer is a finger (a phone or a tablet; never a touch laptop, whose primary pointer is fine). */
  coarse = $state(false);
  ui: ArViewApi | null = null;
  chunk: Chunk | null = null;

  /** Offered where the view can be used: not gated on a secure page or on the APIs being there - over http, or with no sensors, the tap says why,
   *  the way Use my location does. */
  get offered(): boolean { return this.ready && this.coarse; }
  /** The desktop's AR (L90): where the primary pointer is fine, the same view as a sky drawn on the screen, looked round with the mouse. Nothing
   *  is asked for, so nothing has to be done inside the click: the chunk is fetched at the first press, never before, and the first screen
   *  does not pay for it. */
  get desk(): boolean { return !this.coarse; }

  private starting: Promise<boolean> | null = null;

  /** Bring the view up (once): the chunk, the markup on <body>, the controller initialised against it. Resolves true when it is ready. */
  start(): Promise<boolean> {
    this.starting ??= this.run();
    return this.starting;
  }

  private async run(): Promise<boolean> {
    try {
      const chunk = await import('./chunk');
      await app.ready;
      this.chunk = chunk;
      mount(chunk.ArRoot, { target: document.body });
      const root = document.getElementById('arview'), opener = document.getElementById('arbtn'), radarOpener = document.getElementById('radarbtn');
      if (!root || !opener) return false;
      const ui = chunk.makeARView(chunk.globalFor(chunk)) as ArViewApi;
      if (!ui.init({ root, opener, radarOpener, provider: chunk.provider(chunk) })) return false;
      this.ui = ui;
      this.ready = true;
      return true;
    } catch (e) {
      console.error(e);                            // the chunk did not arrive (offline, say): no AR, and the console is the console it was
      this.starting = null;
      return false;
    }
  }

  /** The tap. Nothing before open(): on an iPhone the motion request must be made inside it, so this runs synchronously. */
  open(): void {
    try { this.ui?.open(); } catch (e) { console.error(e); }
  }

  /** The radar view: the same tap, the same sensors, and no camera asked for (the controller is told, and never calls getUserMedia). */
  openRadar(): void {
    try { this.ui?.open({ mode: 'radar' }); } catch (e) { console.error(e); }
  }

  /** The desktop's press: the view brought up if it is not, then opened as the mouse-look sky. */
  openDesk(): void {
    void this.start().then(ok => {
      try { if (ok) this.ui?.open({ look: 'mouse' }); } catch (e) { console.error(e); }
    });
  }

  /** Follow the pointer type, and bring the view up when there is a finger to use it with. */
  watch(): void {
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)') : null;
    const sync = () => {
      this.coarse = !!mq && mq.matches;
      if (this.coarse) this.idle(() => { void this.start(); });
    };
    sync();
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync); }
  }

  private idle(fn: () => void): void {
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    void app.ready.then(() => { if (ric) ric.call(window, fn, { timeout: 4000 }); else setTimeout(fn, 1500); }, () => { /* no catalogue: nothing to look at */ });
  }
}

export const ar = new ArSession();
