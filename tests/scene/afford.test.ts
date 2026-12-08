import { describe, expect, it } from 'vitest';
import { MIN_GB, MIN_TEX, SLOW_FPS, median, rateOf, staticVerdict } from '../../src/scene/afford';
import { NOTE_KEEP, NOTE_OFFER, NOTE_SWITCH, noteWhy } from '../../src/lib/text/realnote';

/* The test of whether a device can afford the Realistic surface (CHANGES-FROM-LEGACY.md, L98): what the browser reports, and the frame
   rate measured once the look is on. The run itself (timers, the host's hold) is driven in the browser by verify-realism.js. */

const RENDERER = 0x1F01, UNMASKED = 0x9246;
function gl(renderer: string, unmasked: string | null) {
  return {
    RENDERER,
    getParameter: (p: number) => (p === RENDERER ? renderer : p === UNMASKED ? unmasked : null),
    getExtension: (n: string) => (n === 'WEBGL_debug_renderer_info' && unmasked !== null ? { UNMASKED_RENDERER_WEBGL: UNMASKED } : null)
  } as unknown as WebGLRenderingContext;
}
const nav = (deviceMemory?: number) => ({ deviceMemory }) as unknown as Navigator;
const GPU = gl('WebKit WebGL', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)');

describe('what the browser says of itself', () => {
  it('passes a WebGL 2 GPU with 16384 px textures and 8 GB', () => {
    expect(staticVerdict(GPU, true, 16384, nav(8))).toBeNull();
    expect(staticVerdict(GPU, true, MIN_TEX, nav())).toBeNull();           // no deviceMemory (Firefox, Safari): not counted against it
  });
  it('names the first thing that is short, in order', () => {
    expect(staticVerdict(GPU, false, 4096, nav(1))).toEqual({ reason: 'webgl1', n: 0 });
    expect(staticVerdict(GPU, true, 4096, nav(1))).toEqual({ reason: 'texture', n: 4096 });
    expect(staticVerdict(GPU, true, 16384, nav(2))).toEqual({ reason: 'memory', n: 2 });
    expect(staticVerdict(GPU, true, 16384, nav(MIN_GB))).toBeNull();
  });
  it('knows a software renderer by its name, from the extension where the browser masks it and from RENDERER where it does not', () => {
    expect(staticVerdict(gl('WebKit WebGL', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)'), true, 8192, nav(8)))
      .toEqual({ reason: 'software', n: 0 });
    expect(staticVerdict(gl('llvmpipe (LLVM 15.0.7, 256 bits)', null), true, 8192, nav())).toEqual({ reason: 'software', n: 0 });
    expect(staticVerdict(gl('WebKit WebGL', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)'), true, 16384, nav(8)))
      .toEqual({ reason: 'software', n: 0 });
    expect(staticVerdict(gl('WebKit WebGL', null), true, 16384, nav(8))).toBeNull();   // the name not given: nothing to say
  });
});

describe('the measured rate', () => {
  it('is the median interval between frames, so one long upload does not count', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    const t = [0]; for (let i = 0; i < 30; i++) t.push(t[t.length - 1]! + (i === 3 ? 900 : 1000 / 60));
    expect(rateOf(t)).toBeCloseTo(60, 6);
  });
  it('says nothing from too few frames', () => {
    expect(rateOf([])).toBeNull();
    expect(rateOf([0, 500])).toBeNull();
    expect(rateOf([0, 500, 1000])).toBe(2);                 // two frames a second is drawing, slowly: it counts
  });
  it('fails under 20 frames a second', () => {
    const at = (ms: number) => Array.from({ length: 20 }, (_, i) => i * ms);
    expect(rateOf(at(60))! < SLOW_FPS).toBe(true);
    expect(rateOf(at(45))! < SLOW_FPS).toBe(false);
  });
});

describe('the words', () => {
  it('say why for each reason, with the number measured', () => {
    expect(noteWhy('texture', 4096)).toContain('4096 px');
    expect(noteWhy('memory', 2)).toContain('2 GB');
    expect(noteWhy('slow', 12)).toContain('about 12 frames a second');
    for (const r of ['webgl1', 'software'] as const) expect(noteWhy(r, 0)).toMatch(/Realistic surface/);
    expect(NOTE_OFFER).toContain('Blue Marble & city lights');
    expect(NOTE_SWITCH).toBe('Use Blue Marble & city lights');
    expect(NOTE_KEEP).toBe('Keep Realistic');
  });
});
