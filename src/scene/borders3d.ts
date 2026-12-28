import type { Border } from '../lib/data/borders';

/* The country borders on the globe (CHANGES-FROM-LEGACY.md, L114): a pale line with a dark edge, so it reads over snow, cloud and night
 * alike, dashed where Natural Earth calls the border disputed.
 *
 * A module of the rebuild's own, fetched the first time the layer is switched on (components/stage/BordersGlobe.svelte): it hangs one
 * group on the Earth's (orbit3d's `ground`, CHANGED L114) and takes it off again, so with the layer off nothing of it is in the scene.
 *
 * A GL line is one device pixel wide, half a pixel of the page on a sharp screen, so each piece of border is a quad widened on the screen
 * by the vertex shader. Four things about it:
 *   - it lies ON the unit sphere, not a little over it, or it would slide off its river as the view tilts. What would hide it there is the
 *     Earth's own mesh (facets, and under the realistic surface inflated to 1.0004), so the far side is told by the horizon (a point p of
 *     the sphere is in view from an eye e while p.e > 1), and the depth it is tested at is moved a little toward the eye: far enough to clear
 *     the ground, and less than the lowest solid thing over it (the pin's foot aside, the observer's circle at 1.006; the footprint, at 1.003,
 *     is see-through, so it is drawn after and these leave no depth to stop it);
 *   - where two quads meet they overlap, and a see-through line would show a bead there: the stencil lets each pixel be drawn once, and keeps
 *     the edge, drawn after, off the line;
 *   - a piece longer than a degree is cut (along its own straight line in longitude and latitude, as the map draws it: the 49th parallel is a
 *     parallel, not a great circle), so that it follows the ground;
 *   - the dashes are a length on the ground, the power of two nearest nine pixels', so they do not crawl as the view zooms.
 * It is drawn after the realistic clouds and before everything else over the ground (renderOrder), so the track, the dots and the footprint lie
 * on it, and it on the clouds. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface BordersHost {
  /** three.js, as the scene has it (scene/index.ts): this module imports none of it, so the scene's chunk is cut as before */
  THREE: Any;
  /** the scene itself (orbit3d's own object): `ground`, the Earth's group */
  orbit3d: Any;
}

const RAD = Math.PI / 180;
/** the longest piece drawn as one straight quad, degrees */
const STEP = 1;
/** the line's width and its edge's, in the page's pixels, close up; from afar, where the borders of a continent crowd together, they are FAR of it */
const LINE_W = 1.2, EDGE_W = 3.2, FAR = .7;
/** a dash and its gap, in the page's pixels, and the dash's share: under half, since a dash's ends are drawn half a line's width long, and a
 *  border seen from afar doubles back on itself within a pixel, both of which close the gap */
const DASH_PX = 9, DASH_ON = .4;

const VERT = `
attribute vec3 other;
attribute vec2 k;             /* which side of the line; how far along its border it is, radians, or -1 where the border is not dashed */
uniform vec3 uEye;            /* the eye, in the Earth's own frame */
uniform vec2 uView;           /* the picture's size, device pixels */
uniform float uWidth;
varying float vUp;
varying float vAlong;
void main(){
  vec3 e = uEye - position;
  float L = length(e);
  vUp = dot(e, position) / L;
  vAlong = k.y;
  vec4 a = modelViewMatrix * vec4(position, 1.0), b = modelViewMatrix * vec4(other, 1.0);
  float near = 0.5 * projectionMatrix[3][2] / projectionMatrix[2][2];
  if((vUp < 0.0 && dot(uEye - other, other) < 0.0) || (a.z > -near && b.z > -near)){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if(a.z > -near) a = mix(a, b, (a.z + near) / (a.z - b.z));
  else if(b.z > -near) b = mix(b, a, (b.z + near) / (b.z - a.z));
  a.xyz *= 1.0 - min(0.0018 / (max(vUp, 0.06) * L), 0.25);
  vec4 p = projectionMatrix * a, q = projectionMatrix * b;
  vec2 d = (q.xy / q.w - p.xy / p.w) * uView;
  float l = length(d);
  d = l > 1e-3 ? d / l : vec2(1.0, 0.0);
  p.xy += (vec2(-d.y, d.x) * k.x - d) * uWidth / uView * p.w;
  gl_Position = p;
}`;

const FRAG = `
uniform vec3 uColour;
uniform float uAlpha;
uniform float uDash;
varying float vUp;
varying float vAlong;
void main(){
  if(vUp <= 0.0 || (vAlong >= 0.0 && fract(vAlong / uDash) > ${DASH_ON})) discard;
  gl_FragColor = vec4(uColour, uAlpha * smoothstep(0.0, 0.16, vUp));
}`;

/** The quads for the borders, on the unit sphere in the scene's axes: four corners and two triangles a piece. */
export function borderQuads(lines: readonly Border[]): { position: Float32Array; other: Float32Array; k: Float32Array; index: Uint32Array; n: number } {
  let n = 0;
  const cuts = (at: Float32Array, i: number) => Math.max(1, Math.ceil(Math.max(Math.abs(at[i + 2]! - at[i]!), Math.abs(at[i + 3]! - at[i + 1]!)) / STEP));
  for (const { at } of lines) for (let i = 0; i + 3 < at.length; i += 2) n += cuts(at, i);
  const position = new Float32Array(n * 12), other = new Float32Array(n * 12), k = new Float32Array(n * 8), index = new Uint32Array(n * 6);
  const xyz = (lon: number, lat: number): [number, number, number] => {
    const c = Math.cos(lat * RAD);
    return [c * Math.cos(lon * RAD), Math.sin(lat * RAD), -c * Math.sin(lon * RAD)];
  };
  let s = 0;
  for (const { at, dashed } of lines) {
    let along = 0;
    for (let i = 0; i + 3 < at.length; i += 2) {
      const m = cuts(at, i), x = at[i]!, y = at[i + 1]!, dx = (at[i + 2]! - x) / m, dy = (at[i + 3]! - y) / m;
      for (let j = 0; j < m; j++, s++) {
        const a = xyz(x + dx * j, y + dy * j), b = xyz(x + dx * (j + 1), y + dy * (j + 1));
        const to = along + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        /* two corners at each end; the side is turned over at the far end, where the line is looked at the other way */
        for (let c = 0; c < 4; c++) {
          position.set(c < 2 ? a : b, (s * 4 + c) * 3);
          other.set(c < 2 ? b : a, (s * 4 + c) * 3);
          k[(s * 4 + c) * 2] = c === 0 || c === 3 ? 1 : -1;
          k[(s * 4 + c) * 2 + 1] = dashed ? (c < 2 ? along : to) : -1;
        }
        const v = s * 4;
        index.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], s * 6);
        along = to;
      }
    }
  }
  return { position, other, k, index, n };
}

export function makeBorders3D(h: BordersHost) {
  const { THREE, orbit3d } = h;
  const group = new THREE.Group();
  group.name = 'borders';
  const eye = new THREE.Vector3(), shared = { uEye: { value: eye }, uView: { value: new THREE.Vector2(1, 1) }, uDash: { value: 1 } };
  let geometry: Any = null, shown: readonly Border[] | null = null;
  const pass = (width: number, colour: number, alpha: number, order: number): Any => {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...shared, uWidth: { value: 1 }, uColour: { value: new THREE.Color(colour) }, uAlpha: { value: alpha } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      stencilWrite: true, stencilRef: 1, stencilFunc: 517 /* NotEqualStencilFunc */, stencilZPass: 7681 /* ReplaceStencilOp */
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    mesh.onBeforeRender = (renderer: Any, _scene: Any, cam: Any) => {
      const px = renderer.getPixelRatio();
      renderer.getDrawingBufferSize(shared.uView.value);
      group.worldToLocal(eye.setFromMatrixPosition(cam.matrixWorld));
      /* the ground a pixel of the page covers straight below the eye, in radians: full width at 1 km, the least from 8 km on */
      const ground = Math.max(eye.length() - 1, 1e-3) * 2 * Math.tan(cam.fov * RAD / 2) / shared.uView.value.y * px;
      material.uniforms.uWidth.value = width * px * (1 - (1 - FAR) * Math.min(1, Math.max(0, Math.log2(ground * 6371) / 3)));
      shared.uDash.value = 2 ** Math.round(Math.log2(DASH_PX * ground));
    };
    group.add(mesh);
    return mesh;
  };
  const passes = [pass(LINE_W, 0xF3E9CC, .82, -.3), pass(EDGE_W, 0x05090C, .42, -.29)];

  return {
    /** Draw these borders in place of what was drawn, or none (null): the group is then off the scene. */
    set(lines: readonly Border[] | null): void {
      if (lines === shown) return;
      shown = lines;
      orbit3d.ground.remove(group);
      geometry?.dispose();
      geometry = null;
      if (!lines) return;
      const q = borderQuads(lines);
      geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(q.position, 3));
      geometry.setAttribute('other', new THREE.BufferAttribute(q.other, 3));
      geometry.setAttribute('k', new THREE.BufferAttribute(q.k, 2));
      geometry.setIndex(new THREE.BufferAttribute(q.index, 1));
      for (const m of passes) m.geometry = geometry;
      orbit3d.ground.add(group);
    }
  };
}

export type Borders3D = ReturnType<typeof makeBorders3D>;
