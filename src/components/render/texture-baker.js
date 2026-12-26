/** Рисует карты материала на видеокарте и хранит их, пока они нужны сцене. */
import {
  BufferGeometry, Color, Float32BufferAttribute, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, NoColorSpace, OrthographicCamera, RepeatWrapping,
  Scene, ShaderMaterial, SRGBColorSpace, UnsignedByteType, Vector2, WebGLRenderTarget,
} from "../../../vendor/three.js";
import { FULLSCREEN, paintShader, RESOLVE_SHADER } from "./surface-shader.js";

/** Сколько плиток помещается в одну текстуру: меньше — заметен повтор, больше — размываются швы. */
const SPAN = 2.4;
const MAX_REPEATS = 24;
const even = (n, step) => Math.max(step, Math.round(n / step) * step);

/** Размер участка в метрах, который повторяется без шва при выбранной раскладке. */
export function textureSpan({ lay, tile, size }) {
  if (!lay || lay === "none") return size ?? [1, 1];
  const [w, d] = tile;
  const count = (side, step, least = 1) => Math.min(even(MAX_REPEATS, step), Math.max(least, even(SPAN / side, step)));
  switch (lay) {
    case "brick2": return [w * count(w, 1, 2), d * count(d, 2)];
    case "brick3": return [w * count(w, 1, 2), d * count(d, 3)];
    case "random": case "plank": return [w * count(w, 1, 2), d * count(d, 1, 8)];
    case "strip": return [w, d * count(d, 1, 6)];
    case "herring": {
      const period = 2 * Math.round(w / d) * d;
      const n = count(period, 1, 2);
      return [period * n, period * n];
    }
    case "chevron": return [w * Math.SQRT1_2 * count(w * Math.SQRT1_2, 2), d * Math.SQRT2 * count(d * Math.SQRT2, 1, 8)];
    case "basket": return [w * count(w, 2), w * count(w, 2)];
    case "hex": return [w * count(w, 1, 4), d * 1.5 * count(d * 1.5, 1, 3)];
    case "penny": return [w * count(w, 1, 4), w * Math.sqrt(3) * count(w * Math.sqrt(3), 1, 3)];
    case "scale": return [w * count(w, 1, 4), (w / 2) * count(w / 2, 2, 8)];
    case "pebble": return [w * 20, d * 20];
    default: return [w * count(w, lay === "grid" ? 2 : 1, 2), d * count(d, 2)];
  }
}

const linear = (hex) => new Color(hex);

export class TextureBaker {
  constructor(renderer) {
    this.renderer = renderer;
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new Scene();
    const triangle = new BufferGeometry();
    triangle.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    triangle.setAttribute("uv", new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new Mesh(triangle);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.programs = new Map();
    this.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.resolve = this.#material(RESOLVE_SHADER, { colorMap: null, heightMap: null, S: new Vector2(), metal: 0, strength: 1 });
  }
  #material(fragmentShader, values, defines = {}) {
    return new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: FULLSCREEN, fragmentShader, defines, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }])),
    });
  }
  #program(s) {
    const key = `${s.recipe}|${s.lay ?? ""}|${s.relief ?? ""}`;
    if (!this.programs.has(key)) {
      const grouted = s.grout ? "1." : "0.";
      this.programs.set(key, this.#material(paintShader(s), {
        S: new Vector2(), px: 0, seed: 1, A: new Color(), B: new Color(), G: new Color(), T: new Color(), tile: new Vector2(1, 1), joint: 0, bevel: 0, roughBase: 0.5, pitch: 1, depth: 0,
        rings: 1, knots: 0, brushed: 0.3, wide: 1, veins: 1, veinScale: 1, coarse: 0, fine: 0, trowel: 0, pits: 0, holes: 0, soft: 0, wave: 0, vary: 0.04, motif: 0, weave: 0, yarn: 0.001, pile: 0,
      }, { WANDER: ["glaze", "motif"].includes(s.recipe) || s.holes ? "0." : "1.", GROUT: grouted }));
    }
    return this.programs.get(key);
  }

  /** @param s описание материала из базы, цвета уже подставлены @returns {{map, normalMap, armMap, span}} */
  bake(s, side) {
    const span = textureSpan(s);
    const program = this.#program(s);
    const u = program.uniforms;
    const set = (key, value) => value !== undefined && u[key] && (u[key].value = value);
    u.S.value.set(...span);
    u.px.value = Math.max(span[0], span[1]) / side;
    u.A.value = linear(s.color);
    u.B.value = linear(s.second ?? s.color);
    u.T.value = linear(s.third ?? s.color);
    u.G.value = linear(s.grout ?? "#241c15");
    if (s.tile) u.tile.value.set(...s.tile);
    const { v, s: scale, rough } = s;
    for (const [key, value] of Object.entries({
      joint: s.joint ?? 0, bevel: s.bevel ?? 0, roughBase: rough ?? 0.5, rings: s.rings ?? 1, knots: s.knots ?? 0, brushed: s.brushed ?? 0, wide: s.wide ?? 1, veins: v ?? 1, veinScale: scale ?? 1,
      coarse: s.coarse ?? 0, fine: s.fine ?? 0, trowel: s.trowel ?? 0, pits: s.pits ?? 0, holes: s.holes ?? 0, soft: s.soft ?? 0, wave: s.wave ?? 0, vary: s.vary ?? 0.04, motif: s.motif ?? 0,
      weave: s.weave ?? 0, yarn: s.yarn ?? 0.001, pile: s.pile ?? 0, pitch: s.pitch ?? 1, depth: s.depth ?? 0,
    })) set(key, value);

    const { renderer } = this;
    const previous = renderer.getRenderTarget();
    const draft = new WebGLRenderTarget(side, side, { count: 2, type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
    this.#draw(program, draft);
    const result = new WebGLRenderTarget(side, side, {
      count: 3, type: UnsignedByteType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: this.anisotropy, depthBuffer: false,
    });
    result.textures.forEach((texture, i) => (texture.colorSpace = i === 0 ? SRGBColorSpace : NoColorSpace));
    const r = this.resolve.uniforms;
    [r.colorMap.value, r.heightMap.value] = draft.textures;
    r.S.value.set(...span);
    r.metal.value = s.metal ?? 0;
    this.#draw(this.resolve, result);
    renderer.setRenderTarget(previous);
    draft.dispose();
    const [map, normalMap, armMap] = result.textures;
    return { map, normalMap, armMap, span, dispose: () => result.dispose() };
  }
  #draw(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    for (const program of this.programs.values()) program.dispose();
    this.resolve.dispose();
    this.quad.geometry.dispose();
  }
}
