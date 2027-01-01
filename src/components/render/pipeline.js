/** Кадр от света до экрана: HDR-буфер, затенение в углах, накопление кадров, свечение ламп, экспозиция, контур выбранного. */
import {
  DepthTexture,
  FloatType,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  RawShaderMaterial,
  Scene,
  UnsignedIntType,
  Vector2,
  Vector3,
  Color,
  WebGLRenderTarget,
} from "../../../vendor/three.js";

const VERTEX = "in vec3 position; out vec2 uv; void main() { uv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
const HEAD = "precision highp float; precision highp sampler2D; in vec2 uv; out vec4 color;\n";

/** Затенение по буферу глубины: полусфера вокруг точки, шаги растут от центра. */
const OCCLUSION = `${HEAD}
uniform sampler2D depthMap; uniform mat4 unproject, project; uniform vec2 texel; uniform float seed, radius;
const int COUNT = 12;
vec3 noise(vec2 c) { vec3 p = fract(c.xyx * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yzz) * p.zyx); }
vec3 at(vec2 p) { vec4 v = unproject * vec4(vec3(p, texture(depthMap, p).r) * 2. - 1., 1.); return v.xyz / v.w; }
void main() {
  float d = texture(depthMap, uv).r;
  if (d >= 1.) { color = vec4(1.); return; }
  vec3 p = at(uv);
  vec3 r = at(uv + vec2(texel.x, 0.)) - p, l = p - at(uv - vec2(texel.x, 0.)), t = at(uv + vec2(0., texel.y)) - p, b = p - at(uv - vec2(0., texel.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  // Угол, наклон и дальность берутся из независимых случайных чисел, новых в каждом кадре: накопление стирает зерно, а не закрепляет его узором.
  // Первый кадр после движения берёт шестнадцать направлений на клетку 4 × 4: размытие такой же клеткой убирает зерно начисто.
  ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
  float order = float(((cell.x + cell.y * 4) * 7) & 15);
  vec3 tiled = fract((order + .5) * vec3(.0625, .618034, .381966));
  vec3 rnd = seed > 0. ? fract(noise(gl_FragCoord.xy) + seed * vec3(1., 7.7551, 13.2471)) : tiled;
  float turn = rnd.x * 6.2831853, reach = min(radius, -p.z * .35), sum = 0.;
  // Точка на стене под острым углом занимает в пикселе несколько миллиметров глубины: такой запас не даёт стене затенять саму себя.
  float lean = -p.z * length(texel) * .9 / max(abs(dot(n, normalize(p))), .08);
  for (int i = 0; i < COUNT; i++) {
    float k = (float(i) + rnd.y) / float(COUNT), a = turn + float(i) * 2.399963;
    vec3 dir = normalize(vec3(cos(a) * sqrt(1. - k * k), sin(a) * sqrt(1. - k * k), k));
    vec3 up = abs(n.z) < .99 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), x = normalize(cross(up, n)), y = cross(n, x);
    float far = mix(.06, 1., fract(rnd.z + float(i) * .618034));
    vec3 s = p + n * (lean + .001 * -p.z) + (x * dir.x + y * dir.y + n * dir.z) * reach * far * far;
    vec4 q = project * vec4(s, 1.); q.xyz = q.xyz / q.w * .5 + .5;
    if (any(lessThan(q.xy, vec2(0.))) || any(greaterThan(q.xy, vec2(1.)))) continue;
    float z = at(q.xy).z;
    sum += step(s.z + .001 * -p.z + lean * .5, z) * smoothstep(1., .25, abs(p.z - z) / (reach * 2.));
  }
  color = vec4(clamp(1. - sum / float(COUNT) * 1.25, 0., 1.));
}`;
const SOFTEN = `${HEAD}
uniform sampler2D map, depthMap; uniform vec2 texel; uniform float near, far;
float line(float d) { return near * far / (far - d * (far - near)); }
void main() {
  // Глубина плоскости на экране меняется линейно: сосед с той же стены узнаётся и под острым углом.
  float d = texture(depthMap, uv).r, z = line(d), sum = 0., all = 0.;
  vec2 back = d - vec2(texture(depthMap, uv - vec2(texel.x, 0.)).r, texture(depthMap, uv - vec2(0., texel.y)).r);
  vec2 fore = vec2(texture(depthMap, uv + vec2(texel.x, 0.)).r, texture(depthMap, uv + vec2(0., texel.y)).r) - d;
  vec2 slope = mix(back, fore, step(abs(fore), abs(back)));
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
    vec2 off = vec2(x, y), q = uv + off * texel;
    float w = 1. / (1e-2 + abs(line(texture(depthMap, q).r) - line(d + dot(slope, off))) / z * 60.);
    sum += texture(map, q).r * w; all += w;
  }
  color = vec4(sum / all);
}`;
/** Обратное преобразование к сжатию в накопителе. */
const OPEN = "vec3 open(vec3 c) { return c / max(1. - max(c.r, max(c.g, c.b)), .002); }\n";
/** Подмешивает кадр к накопленным: share — вес нового. */
const GATHER = `${HEAD}
uniform sampler2D map, shade, past; uniform float share, strength;
float peak(ivec2 at) { vec4 s = texelFetch(map, clamp(at, ivec2(0), textureSize(map, 0) - 1), 0); return max(s.r, max(s.g, s.b)); }
void main() {
  vec4 c = texture(map, uv);
  // Одиночная вспышка: у кромки тоньше точки глубина и место считаются неточно, и она сверкает сквозь закрытое.
  ivec2 at = ivec2(gl_FragCoord.xy);
  float near = max(max(peak(at + ivec2(1, 0)), peak(at - ivec2(1, 0))), max(peak(at + ivec2(0, 1)), peak(at - ivec2(0, 1))));
  c.rgb *= min(1., (near * 3. + .002) / max(max(c.r, max(c.g, c.b)), 1e-5));
  float ao = mix(1., texture(shade, uv).r, strength);
  // Яркие места освещены напрямую: углы в них темнеют слабее.
  float direct = smoothstep(1.5, 7., dot(c.rgb, vec3(.21, .72, .07)));
  c.rgb = min(c.rgb * mix(ao, 1., direct * .6), vec3(400.));
  // Яркое сжимается до усреднения: край лампы остаётся гладким, а не лесенкой.
  c.rgb /= 1. + max(c.r, max(c.g, c.b));
  color = mix(texture(past, uv), c, share);
}`;
const BRIGHT = `${HEAD}${OPEN}uniform sampler2D map; uniform float exposure; uniform vec2 texel;
void main() {
  vec3 c = vec3(0.);
  for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) { vec4 s = texture(map, uv + (vec2(x, y) * 2. - 1.) * texel); c += min(open(s.rgb) * exposure, vec3(30.)) * .25; }
  float l = max(c.r, max(c.g, c.b));
  color = vec4(c * smoothstep(1.2, 4., l), 1.);
}`;
const BLUR = `${HEAD}
uniform sampler2D map; uniform vec2 texel;
void main() {
  vec3 c = texture(map, uv).rgb * .1964826;
  c += (texture(map, uv + texel * 1.4117647).rgb + texture(map, uv - texel * 1.4117647).rgb) * .2969069;
  c += (texture(map, uv + texel * 3.2941176).rgb + texture(map, uv - texel * 3.2941176).rgb) * .0944704;
  color = vec4(c, 1.);
}`;
const METER = `${HEAD}${OPEN}
uniform sampler2D map; uniform vec2 texel;
void main() {
  // Пустой фон вокруг макета не в счёт: иначе чем дальше квартира, тем ярче она становилась бы.
  vec4 c = vec4(0.);
  for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { vec4 s = texture(map, uv + (vec2(x, y) - 1.5) * .25 * texel); c += vec4(open(s.rgb), s.a); }
  color = c.a > .01 ? vec4(c.rgb / c.a, c.a / 16.) : vec4(0.);
}`;
const FINAL = `${HEAD}${OPEN}uniform sampler2D map, glow, mask, depthMap; uniform float exposure, bloom, outline, refine, depth, rise; uniform vec2 planes; uniform vec3 back, accent, balance; uniform vec2 texel;
// Khronos PBR Neutral: цвета отделки остаются такими, какими их выбрали. depth — насколько глубоки тени: в полутёмной комнате их нельзя топить в черноту.
vec3 neutral(vec3 c) {
  const float start = .8 - .04, desaturation = .15;
  float x = min(c.r, min(c.g, c.b)), offset = (x < .08 ? x - 6.25 * x * x : .04) * depth;
  c -= offset;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < start) return c;
  float d = 1. - start, fresh = 1. - d * d / (peak + d - start);
  c *= fresh / peak;
  return mix(c, vec3(fresh), 1. - 1. / (desaturation * (peak - fresh) + 1.));
}
vec3 encode(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 tone(vec2 p) {
  vec4 s = texture(map, p);
  vec3 c = s.a > 0. ? open(s.rgb) / s.a : vec3(0.);
  return encode(clamp(neutral(c * exposure * balance + texture(glow, p).rgb * bloom), 0., 1.));
}
float light(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
/** Сглаживание по готовой картинке (приём FXAA): вдоль найденного края цвет усредняется, остальное не меняется. */
vec3 smoothed(vec3 m) {
  float nw = light(tone(uv + vec2(-.5, .5) * texel)), ne = light(tone(uv + vec2(.5, .5) * texel)), sw = light(tone(uv + vec2(-.5, -.5) * texel)), se = light(tone(uv + vec2(.5, -.5) * texel)), l = light(m);
  float low = min(l, min(min(nw, ne), min(sw, se))), high = max(l, max(max(nw, ne), max(sw, se)));
  if (high - low < max(.045, high * .11)) return m;
  vec2 dir = vec2((sw + se) - (nw + ne), (nw + sw) - (ne + se));
  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((nw + ne + sw + se) * .03, .008)), -6., 6.) * texel;
  vec3 a = .5 * (tone(uv + dir * (1. / 3. - .5)) + tone(uv + dir * (2. / 3. - .5)));
  vec3 b = a * .5 + .25 * (tone(uv - dir * .5) + tone(uv + dir * .5));
  float lb = light(b);
  return lb < low || lb > high ? a : b;
}
/** Видна ли рамка пола: rise — высота камеры над ним, ноль — рамку предмета ничто не закрывает. Срезанная стена высотой 13 см за преграду не считается. */
float covered(vec2 mark) {
  if (rise <= 0. || mark.r < .001) return 1.;
  float z = texture(depthMap, uv).r * 2. - 1., away = 2. * planes.x * planes.y / (planes.x + planes.y - z * (planes.y - planes.x));
  return 1. - smoothstep(.16, .22, (1. - away * mark.r / mark.g) * rise);
}
void main() {
  vec4 s = texture(map, uv);
  vec3 c = tone(uv);
  if (refine > 0.) c = smoothed(c);
  float wide = length((uv - .5) * vec2(1.1, 1.));
  vec3 ground = back * (1.02 - .1 * wide * wide);
  c = mix(ground, c, clamp(s.a, 0., 1.));
  if (outline > 0.) {
    vec2 own = texture(mask, uv).rg, edge = vec2(0.), sum = vec2(0.);
    for (int i = 0; i < 12; i++) {
      float a = float(i) * .5235988;
      vec2 near = texture(mask, uv + vec2(cos(a), sin(a)) * texel * outline).rg;
      edge = max(edge, near);
      sum += near;
    }
    float seen = covered(sum + own);
    c = mix(c, accent, max(edge.r - own.r, 0.) * mix(.28, .95, seen));
    c = mix(c, accent, own.r * .07 * seen);
  }
  // Шум в полтона убирает полосы на плавных переходах стен.
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  color = vec4(c, 1.);
}`;

export class Pipeline {
  /** @param tier {{occlusion: boolean, samples: number, bloom: boolean}} */
  constructor(renderer, tier) {
    Object.assign(this, { renderer, tier, count: 0, scene: new Scene(), camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1), size: new Vector2() });
    this.quad = new Mesh(new PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    const pass = (fragmentShader, uniforms) =>
      new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: VERTEX,
        fragmentShader,
        uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
        depthTest: false,
        depthWrite: false,
      });
    this.passes = {
      occlusion: pass(OCCLUSION, { depthMap: null, unproject: new Matrix4(), project: new Matrix4(), texel: new Vector2(), seed: 0, radius: 0.42 }),
      soften: pass(SOFTEN, { map: null, depthMap: null, texel: new Vector2(), near: 0.1, far: 100 }),
      gather: pass(GATHER, { map: null, shade: null, past: null, share: 1, strength: 0.85 }),
      bright: pass(BRIGHT, { map: null, exposure: 1, texel: new Vector2() }),
      meter: pass(METER, { map: null, texel: new Vector2() }),
      blur: pass(BLUR, { map: null, texel: new Vector2() }),
      final: pass(FINAL, { map: null, glow: null, mask: null, depthMap: null, rise: 0, planes: new Vector2(), exposure: 1, bloom: 0, outline: 0, refine: 0, depth: 1, back: new Vector3(), accent: new Vector3(),
        balance: new Vector3(1, 1, 1), texel: new Vector2() }),
    };
    this.flat = new MeshBasicMaterial({ color: "#ffffff", fog: false });
    this.meter = new WebGLRenderTarget(24, 16, { type: FloatType, depthBuffer: false });
    this.black = new WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.white = new WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.#fill(this.white, 1);
    this.#fill(this.black, 0);
  }
  #fill(target, value) {
    const { renderer } = this;
    renderer.setRenderTarget(target);
    renderer.setClearColor(new Color(value, value, value), 1);
    renderer.clear();
    renderer.setRenderTarget(null);
  }
  resize(width, height) {
    if (this.size.x === width && this.size.y === height) return;
    this.size.set(width, height);
    this.#free();
    const make = (w, h, options = {}) => new WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: HalfFloatType, depthBuffer: false, ...options });
    const depth = new DepthTexture(width, height, UnsignedIntType);
    depth.minFilter = depth.magFilter = NearestFilter;
    this.targets = { main: make(width, height, { depthBuffer: true, depthTexture: depth, samples: this.tier.samples }), sum: make(width, height), past: make(width, height) };
    if (this.tier.occlusion) Object.assign(this.targets, { ao: make(width, height, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter }), soft: make(width, height) });
    if (this.tier.bloom)
      Object.assign(this.targets, { a: make(width >> 2, height >> 2, { minFilter: LinearFilter }), b: make(width >> 2, height >> 2), c: make(width >> 4, height >> 4), d: make(width >> 4, height >> 4) });
    this.targets.mask = make(width, height, { samples: 4 });
    this.count = 0;
  }
  #free() {
    for (const target of Object.values(this.targets ?? {})) {
      target.depthTexture?.dispose();
      target.dispose();
    }
  }
  #run(name, uniforms, target) {
    const material = this.passes[name];
    for (const [key, value] of Object.entries(uniforms)) material.uniforms[key].value = value;
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
  }

  /** Рисует сцену и добавляет кадр к накопленным. */
  add(scene, camera, seed) {
    const { renderer, targets: t, size } = this;
    const texel = new Vector2(1 / size.x, 1 / size.y);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(t.main);
    renderer.clear();
    renderer.render(scene, camera);
    let shade = this.white.texture;
    if (this.tier.occlusion) {
      this.#run("occlusion", { depthMap: t.main.depthTexture, unproject: camera.projectionMatrixInverse, project: camera.projectionMatrix, texel, seed }, t.ao);
      this.#run("soften", { map: t.ao.texture, depthMap: t.main.depthTexture, texel, near: camera.near, far: camera.far }, t.soft);
      shade = t.soft.texture;
    }
    this.count++;
    this.#run("gather", { map: t.main.texture, shade, past: t.past.texture, share: 1 / this.count }, t.sum);
    [t.sum, t.past] = [t.past, t.sum];
  }
  restart() {
    this.count = 0;
  }
  /** Не даёт накопить больше n кадров: старые вытесняются новыми. */
  hold(n) {
    this.count = Math.min(this.count, n);
  }
  /** Заранее собирает шейдеры сцены для той цели, в которую она будет рисоваться. */
  warm(scene, camera) {
    this.renderer.setRenderTarget(this.targets.main);
    this.renderer.compile(scene, camera);
    this.renderer.setRenderTarget(null);
  }
  /**
   * Средняя яркость кадра: по ней подбирается экспозиция, как у глаза.
   * @param now ждать ответа видеокарты; на ходу берётся ответ на прошлый запрос, чтобы кадр не останавливался
   */
  luminance(now) {
    if (now || this.level === undefined) return (this.level = this.#measure());
    if (!this.asking) {
      this.asking = true;
      this.#meter();
      const { meter } = this;
      const data = new Float32Array(meter.width * meter.height * 4);
      this.renderer.readRenderTargetPixelsAsync(meter, 0, 0, meter.width, meter.height, data)
        .then(() => (this.level = this.#average(data)), () => (this.level = undefined))
        .finally(() => (this.asking = false));
    }
    return this.level;
  }
  #meter() {
    this.#run("meter", { map: this.targets.past.texture, texel: new Vector2(1 / 24, 1 / 16) }, this.meter);
  }
  #measure() {
    this.#meter();
    const { renderer, meter } = this;
    const data = new Float32Array(meter.width * meter.height * 4);
    renderer.readRenderTargetPixels(meter, 0, 0, meter.width, meter.height, data);
    return this.#average(data);
  }
  #average(data) {
    const { meter } = this;
    let [sum, n] = [0, 0];
    for (let i = 0; i < data.length; i += 4) {
      const l = data[i] * 0.21 + data[i + 1] * 0.72 + data[i + 2] * 0.07;
      if (!Number.isFinite(l)) continue;
      const x = (i / 4) % meter.width;
      const weight = (1 - Math.abs(x / meter.width - 0.5)) * data[i + 3];
      sum += Math.log(Math.min(l, 12) + 0.004) * weight;
      n += weight;
    }
    return n ? Math.exp(sum / n) : 0.2;
  }
  /** Маска выбранных предметов: дальше по ней рисуется контур. */
  mark(meshes, camera) {
    const scene = new Scene();
    for (const mesh of meshes) {
      const copy = new Mesh(mesh.geometry, this.flat);
      copy.matrixAutoUpdate = false;
      copy.matrixWorldAutoUpdate = false;
      copy.matrixWorld.copy(mesh.matrixWorld);
      copy.matrix.copy(mesh.matrixWorld);
      scene.add(copy);
    }
    this.markScene(scene, camera);
  }
  markScene(scene, camera) {
    const { renderer, targets } = this;
    renderer.setRenderTarget(targets.mask);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    if (scene.children.length) renderer.render(scene, camera);
  }
  /** Выводит накопленное на холст. */
  show({ exposure, back, accent, outline, rise = 0, planes, bloom, balance, depth = 1, moving = false }) {
    const { targets: t, size } = this;
    if (this.tier.bloom && bloom) {
      const quarter = new Vector2(1 / t.a.width, 1 / t.a.height);
      this.#run("bright", { map: t.past.texture, exposure, texel: new Vector2(1 / size.x, 1 / size.y) }, t.a);
      this.#run("blur", { map: t.a.texture, texel: new Vector2(quarter.x, 0) }, t.b);
      this.#run("blur", { map: t.b.texture, texel: new Vector2(0, quarter.y) }, t.a);
      this.#run("blur", { map: t.a.texture, texel: new Vector2(1 / t.c.width, 0) }, t.c);
      this.#run("blur", { map: t.c.texture, texel: new Vector2(0, 1 / t.c.height) }, t.d);
      this.#run("blur", { map: t.d.texture, texel: new Vector2(2 / t.c.width, 0) }, t.c);
      this.#run("blur", { map: t.c.texture, texel: new Vector2(0, 2 / t.c.height) }, t.d);
    }
    this.#run(
      "final",
      {
        map: t.past.texture,
        glow: this.tier.bloom && bloom ? t.d.texture : this.black.texture,
        mask: t.mask.texture,
        depthMap: t.main.depthTexture,
        rise,
        planes: new Vector2(...planes),
        exposure,
        bloom: bloom ? 0.32 : 0,
        outline,
        depth,
        refine: this.tier.occlusion && !moving ? 1 : 0,
        back: new Vector3(...back),
        accent: new Vector3(...accent),
        balance: new Vector3(...balance),
        texel: new Vector2(1 / size.x, 1 / size.y),
      },
      null,
    );
  }
  dispose() {
    this.#free();
    for (const target of [this.meter, this.black, this.white]) target.dispose();
    Object.values(this.passes).forEach((m) => m.dispose());
    this.flat.dispose();
    this.quad.geometry.dispose();
  }
}
