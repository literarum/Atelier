/** Небо, горизонт и далёкий город за окном. Один и тот же источник для фона, отражений и рассеянного света. */
import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3 } from "../../../vendor/three.js";
import { clamp } from "../../core/utils.js";

const smooth = (from, to, v) => {
  const t = clamp((v - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
const VERTEX = "varying vec3 dir; void main() { dir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }";
const FRAGMENT = `
varying vec3 dir; uniform vec3 zenith, horizon, ground, glow, sunDir; uniform float night, plain, shown;
float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void blocks(inout vec3 c, float turn, float up, float count, float tall, vec3 tint, float seed) {
  float x = turn * count, id = floor(x), f = fract(x);
  float h = (.25 + .75 * hash(id + seed)) * tall * step(.12, hash(id * 3.1 + seed));
  float edge = smoothstep(0., .02, f - .04) * smoothstep(0., .02, .96 - f);
  float inside = smoothstep(h + .0015, h, up) * edge;
  vec2 cell = vec2(f * 13., up * 420.);
  float pane = step(.3, fract(cell.x)) * step(.35, fract(cell.y));
  float lit = step(.74, hash2(floor(cell) + id * 7.7 + seed)) * pane;
  vec3 wall = tint * (.9 + .2 * hash(id * 5. + seed)) * mix(1., .82, pane * (1. - night));
  c = mix(c, wall + vec3(1., .72, .4) * lit * night * .3, inside);
}
void main() {
  vec3 d = normalize(dir);
  float up = d.y;
  vec3 c = up > 0. ? mix(horizon, zenith, pow(clamp(up, 0., 1.), .55)) : mix(horizon * .8, ground, smoothstep(0., .22, -up));
  float s = max(dot(d, sunDir), 0.);
  c += glow * (pow(s, 6.) * .25 + pow(s, 60.) * .7 + pow(s, 900.) * 5.) * smoothstep(-.06, .02, up);
  if (plain < .5) {
    float turn = atan(d.x, d.z) / 6.2831853 + .5;
    float y = up / max(length(d.xz), .001) + .035;
    vec3 haze = horizon * .74;
    blocks(c, turn, y, 70., .13, mix(haze, ground, .12), 3.);
    blocks(c, turn + .013, y + .012, 46., .11, mix(haze, ground, .38), 17.);
    // Кроны деревьев и двор: чем дальше, тем светлее от дымки.
    float leaf = 0., wide = 1.;
    for (int i = 0; i < 5; i++) { float q = turn * 130. * wide; float f = fract(q); f = f * f * (3. - 2. * f); leaf += mix(hash(floor(q)), hash(floor(q) + 1.), f) / wide; wide *= 2.1; }
    float crown = .012 + .016 * leaf;
    vec3 green = ground * vec3(.34, .46, .27);
    vec2 yard = d.xz / max(-up, .02) * 1.4;
    float patchy = hash2(floor(yard * 1.7)) * .3 + hash2(floor(yard * 6.)) * .2;
    vec3 below = mix(green * (.75 + patchy), haze, .5 * exp(min(up, 0.) * 14.));
    c = mix(c, mix(green * (.8 + .35 * hash(floor(turn * 2600.))), haze, .42), smoothstep(crown + .003, crown - .003, y));
    c = mix(c, below, smoothstep(-.01, -.09, up));
  }
  gl_FragColor = vec4(c * shown, 1.);
}`;

/** Цвета неба по высоте солнца; studio — ровный мягкий купол фотостудии. */
export function skyState(altitude, { studio = false } = {}) {
  if (studio) return { zenith: [1.2, 1.2, 1.2], horizon: [0.92, 0.92, 0.93], ground: [0.42, 0.41, 0.4], glow: [0, 0, 0], night: 0, plain: 1, day: 1 };
  const day = smooth(-7, 14, altitude);
  const low = day * (1 - smooth(2, 26, altitude));
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  return {
    zenith: lerp(lerp([0.004, 0.006, 0.014], [0.75, 1.08, 1.8], day), [0.5, 0.62, 1.05], low * 0.7),
    horizon: lerp(lerp([0.022, 0.02, 0.026], [2.3, 2.45, 2.55], day), [2.6, 1.55, 0.95], low * 0.85),
    ground: lerp([0.006, 0.006, 0.007], [0.5, 0.48, 0.42], day),
    glow: lerp([0, 0, 0], lerp([4.5, 4.1, 3.4], [5.2, 2.6, 1.1], low), smooth(-3, 3, altitude)),
    night: 1 - smooth(-5, 6, altitude),
    plain: 0,
    day,
  };
}

export class Sky {
  constructor(renderer) {
    this.renderer = renderer;
    const uniforms = {
      zenith: { value: new Color() },
      horizon: { value: new Color() },
      ground: { value: new Color() },
      glow: { value: new Color() },
      sunDir: { value: new Vector3(0, 1, 0) },
      night: { value: 0 },
      plain: { value: 0 },
      shown: { value: 1 },
    };
    this.material = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, side: BackSide, depthWrite: false });
    // За окном небо показано темнее, чем светит: глаз видит и комнату, и улицу, а экран — нет.
    this.view = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...uniforms, shown: { value: 0.42 } }, side: BackSide, depthWrite: false });
    this.geometry = new SphereGeometry(1, 48, 32);
    this.pmrem = new PMREMGenerator(renderer);
    this.key = "";
  }
  mesh(shown = false) {
    const mesh = new Mesh(this.geometry, shown ? this.view : this.material);
    mesh.frustumCulled = false;
    mesh.renderOrder = -10;
    return mesh;
  }
  /** @returns {boolean} изменилось ли небо */
  set(state, direction) {
    const key = JSON.stringify([state, direction]);
    if (key === this.key) return false;
    this.key = key;
    const u = this.material.uniforms;
    for (const name of ["zenith", "horizon", "ground", "glow"]) u[name].value.setRGB(...state[name]);
    u.sunDir.value.set(...(direction ?? [0, 1, 0]));
    u.night.value = state.night;
    u.plain.value = state.plain;
    const scene = new Scene();
    scene.add(this.mesh());
    this.target?.dispose();
    this.target = this.pmrem.fromScene(scene, 0, 0.01, 10);
    this.env = this.target.texture;
    return true;
  }
  dispose() {
    this.target?.dispose();
    this.pmrem.dispose();
    this.material.dispose();
    this.view.dispose();
    this.geometry.dispose();
  }
}
