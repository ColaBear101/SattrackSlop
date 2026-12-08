/* Can this device afford the Realistic surface? (CHANGES-FROM-LEGACY.md, L98)
 *
 * The page opens on the Realistic surface. Where the device does not look able to draw it well, the page says so in a note over the
 * globe and offers "Blue Marble & city lights" in one press (components/stage/RealNote.svelte); it never switches by itself. The
 * test is in two parts, and the first that fails is the one the note names:
 *
 *   1. at once, as the scene is built, from what the browser reports: no WebGL 2; a largest texture under 8192 px (the look's maps
 *      are 8192 wide on a desktop, and a GPU that cannot take them is an old or a small one); under 4 GB of memory
 *      (navigator.deviceMemory, where the browser gives it: the full set of the look's maps is some 300 MB on the GPU); or a renderer
 *      that is software (SwiftShader, llvmpipe, Microsoft's Basic Render Driver: no graphics chip at all);
 *   2. measured, once the look is on: four seconds after it is put on (its maps are fetched and uploaded by then), the host is asked
 *      to draw every frame for two seconds, and the interval between the look's frames is timed. Under 20 frames a second at the
 *      median fails; the median, so the one long frame a large map's upload takes does not count. A run that saw fewer than three
 *      frames (the globe hidden, covered by the AR view, or the tab in the background, where nothing is drawn) proves nothing and is
 *      tried again later, up to five times; three is enough to tell a device drawing two frames a second from one that draws none.
 *      It runs once a visit.
 *
 * A suite can arm the answer before the page loads: window.__GT_FAULT__ = { afford: 'none' } (the test passes), 'slow' (part 1 is
 * passed over and part 2 fails, whatever the rate), or one of part 1's reasons (it fails at once). */
import type { AffordReason } from '../lib/text/realnote';

export interface Verdict { reason: AffordReason; n: number }

export const MIN_TEX = 8192;
export const MIN_GB = 4;
export const SLOW_FPS = 20;
export const SETTLE_MS = 4000;
export const PROBE_MS = 2000;
const MIN_FRAMES = 3, TRIES = 5;
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** Part 1: what the browser says of itself, or null when nothing there is short. */
export function staticVerdict(gl: WebGLRenderingContext | null, webgl2: boolean, maxTex: number, nav: Navigator): Verdict | null {
  if (!webgl2) return { reason: 'webgl1', n: 0 };
  if (maxTex < MIN_TEX) return { reason: 'texture', n: maxTex };
  const mem = (nav as Navigator & { deviceMemory?: number }).deviceMemory;
  if (typeof mem === 'number' && mem < MIN_GB) return { reason: 'memory', n: mem };
  let name = '';
  try {
    /* Firefox gives the renderer's own name here (and deprecates the extension); Chromium and Safari say "WebKit WebGL" and give it
       through the extension */
    name = gl ? String(gl.getParameter(gl.RENDERER)) : '';
    const ext = gl && /^webkit webgl$/i.test(name) ? gl.getExtension('WEBGL_debug_renderer_info') : null;
    if (gl && ext) name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  } catch { /* not given: nothing to say */ }
  return SOFTWARE.test(name) ? { reason: 'software', n: 0 } : null;
}

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/** The frames a second from the times of consecutive frames, or null when there are too few to say. */
export function rateOf(stamps: number[]): number | null {
  if (stamps.length < MIN_FRAMES) return null;
  return 1000 / median(stamps.slice(1).map((t, i) => t - stamps[i]!));
}

interface Watch {
  /** wrap the look orbit3d is given, so its frames are timed while a run is on */
  wrap<L extends { frame(cam: unknown): void; remove(): void }>(look: L): L;
}

/** Run the test for a renderer: report(v) is called at most once, with the first part that fails; hold() asks the host to draw
 *  every frame for a moment (it is asked again every 400 ms while a run is on). */
export function watchAfford(renderer: { getContext(): WebGLRenderingContext; capabilities: { isWebGL2: boolean; maxTextureSize: number } },
                            hold: () => void, report: (v: Verdict) => void): Watch {
  const armed = (window as unknown as { __GT_FAULT__?: { afford?: string } }).__GT_FAULT__?.afford;
  let slowFps = SLOW_FPS;
  if (armed === 'none') return { wrap: l => l };
  if (armed === 'slow') slowFps = Infinity;
  else if (armed === 'webgl1' || armed === 'texture' || armed === 'memory' || armed === 'software') {
    report({ reason: armed, n: armed === 'texture' ? 4096 : armed === 'memory' ? 2 : 0 }); return { wrap: l => l };
  }
  else {
    const c = renderer.capabilities, v = staticVerdict(renderer.getContext(), c.isWebGL2, c.maxTextureSize, navigator);
    if (v) { report(v); return { wrap: l => l }; }
  }

  let stamps: number[] = [], running = false, done = false, tries = 0, timer = 0, beat = 0, on = 0;
  const stop = () => { clearTimeout(timer); clearInterval(beat); timer = beat = 0; running = false; };
  const later = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(run, ms); };
  function run(): void {
    if (done || !on) return;
    if (document.visibilityState !== 'visible') { later(SETTLE_MS); return; }
    stamps = []; running = true;
    hold(); beat = window.setInterval(hold, 400);
    timer = window.setTimeout(() => {
      stop();
      const fps = rateOf(stamps);
      if (fps === null) { if (++tries < TRIES) later(SETTLE_MS * 2); return; }
      done = true;
      if (fps < slowFps) report({ reason: 'slow', n: Math.round(fps) });
    }, PROBE_MS);
  }
  return {
    wrap(look) {
      on++;
      if (!done) later(SETTLE_MS);
      return { ...look,
        frame(cam: unknown) { if (running) stamps.push(performance.now()); look.frame(cam); },
        remove() { if (--on <= 0) { on = 0; stop(); } look.remove(); } };
    }
  };
}
