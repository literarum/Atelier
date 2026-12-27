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
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash2(i), hash2(i + vec2(1., 0.)), f.x), mix(hash2(i + vec2(0., 1.)), hash2(i + 1.), f.x), f.y);
}
/** Двор сверху: газон, дорожки, проезд с машинами и кроны деревьев с тенью. */
vec3 courtyard(vec2 p, vec3 light) {
  vec3 c = light * mix(vec3(.3, .42, .2), vec3(.42, .5, .27), soft(p * 1.3) * .6 + soft(p * 7.) * .4);
  float walk = abs(p.y * .6 + p.x * .35 + sin(p.x * .7) * .5 - 1.2);
  c = mix(c, light * (.62 + .06 * soft(p * 30.)), smoothstep(.16, .13, walk));
  float road = abs(p.x - 3.4 - sin(p.y * .35) * .25);
  c = mix(c, light * (.34 + .04 * soft(p * 24.)), smoothstep(.5, .46, road));
  vec2 bay = vec2((p.x - 3.4 - sin(p.y * .35) * .25) * 2.6, p.y * 3.);
  vec2 slot = fract(bay) - .5;
  float id = hash2(floor(bay) + 3.);
  float car = step(.45, id) * step(.3, road) * step(road, .5) * smoothstep(.02, 0., max(abs(slot.x) - .42, abs(slot.y) - .3));
  c = mix(c, light * mix(vec3(.75), vec3(id, fract(id * 7.), fract(id * 13.)) * .7, .55), car);
  for (int k = 0; k < 2; k++) {
    float size = k == 0 ? .55 : 1.1;
    vec2 q = p / size + float(k) * 5.3, cell = floor(q), best = vec2(0.);
    float near = 9., tone = 0.;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
      vec2 o = cell + vec2(float(a), float(b));
      float pick = hash2(o + 11.);
      if (pick < .52) continue;
      vec2 to = q - o - .25 - .5 * vec2(hash2(o + 1.), hash2(o + 2.));
      float r = length(to) / (.24 + .2 * pick) + .22 * (soft(q * 6.) - .5);
      if (r < near) { near = r; best = to; tone = pick; }
    }
    c *= mix(1., .62, smoothstep(1.5, 1., near));
    vec3 crown = light * mix(vec3(.13, .23, .09), vec3(.25, .34, .13), tone) * (1.15 - near * .45 + .35 * (soft(q * 16.) - .5) + dot(best, vec2(.9, -.6)));
    c = mix(c, crown, smoothstep(1., .9, near));
  }
  return c;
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
    vec3 below = mix(courtyard(d.xz / max(-up, .03) * 1.7, ground * 1.5), haze, .75 * exp(min(up, 0.) * 9.));
    c = mix(c, mix(green * (.8 + .35 * hash(floor(turn * 2600.))), haze, .42), smoothstep(crown + .003, crown - .003, y));
    c = mix(c, below, smoothstep(-.01, -.09, up));
  }
  gl_FragColor = vec4(c * shown, 1.);
}`;

/** Ночь в городе: небо подсвечено снизу, двор — фонарями. */
const NIGHT = { zenith: [0.01, 0.0115, 0.017], horizon: [0.036, 0.032, 0.036], ground: [0.014, 0.012, 0.01] };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Сплошная облачность: солнца не видно, небо у горизонта втрое темнее, чем над головой (стандартное пасмурное небо МКО). */
const overcast = (day) => ({
  zenith: lerp(NIGHT.zenith, [1.5, 1.56, 1.66], day), horizon: lerp(NIGHT.horizon, [0.62, 0.65, 0.7], day), ground: lerp(NIGHT.ground, [0.2, 0.2, 0.19], day), glow: [0, 0, 0], night: 1 - day, plain: 0, day,
});
/** Цвета неба по высоте солнца; studio — ровный мягкий купол фотостудии. */
export function skyState(altitude, { studio = false, cloudy = false } = {}) {
  if (studio) return { zenith: [1.2, 1.2, 1.2], horizon: [0.92, 0.92, 0.93], ground: [0.42, 0.41, 0.4], glow: [0, 0, 0], night: 0, plain: 1, day: 1 };
  const day = smooth(-7, 14, altitude);
  if (cloudy) return overcast(day);
  const low = day * (1 - smooth(2, 26, altitude));
  return {
    zenith: lerp(lerp(NIGHT.zenith, [0.75, 1.08, 1.8], day), [0.5, 0.62, 1.05], low * 0.7),
    horizon: lerp(lerp(NIGHT.horizon, [2.3, 2.45, 2.55], day), [2.6, 1.55, 0.95], low * 0.85),
    ground: lerp(NIGHT.ground, [0.5, 0.48, 0.42], day),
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
