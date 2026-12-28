import { describe, expect, it } from 'vitest';
import { nearness } from '../../src/scene/look-glsl';

/* How far the realistic look is graded for a low orbit (L112), by the camera's distance from the Earth's centre in Earth radii. */
describe('nearness', () => {
  it('is whole from the low orbits the close-up, POV and Onboard look from', () => {
    for (const r of [1, 1.0571, 1.0659, 1.15]) expect(nearness(r)).toBe(1);
  });
  it('leaves the opening view (4.2) and the high orbits as they are', () => {
    for (const r of [1.5, 1.95, 4.2, 6.61]) expect(nearness(r)).toBe(0);
  });
  it('falls all the way between, without a step', () => {
    let was = 1;
    for (let r = 1.15; r <= 1.5; r += 0.005) { const n = nearness(r); expect(n).toBeLessThanOrEqual(was); expect(was - n).toBeLessThan(0.03); was = n; }
  });
});
