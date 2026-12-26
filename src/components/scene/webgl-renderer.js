/** Аппаратный рендер: сплошные грани, затем прозрачные; для солнца — предварительный проход карты теней. */
import { MAX_LAMPS } from "./lighting.js";
import { lookAt, matMul, orthographic, transform } from "./math3d.js";
import { FLOATS_PER_VERTEX } from "./mesh-builder.js";
import { SCENE_FRAGMENT, SCENE_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX } from "./shaders.js";

const BYTES = Float32Array.BYTES_PER_ELEMENT;
const ATTRIBUTES = [["aPosition", 3, 0], ["aNormal", 3, 3], ["aColor", 3, 6], ["aPattern", 1, 9]];
const SHADOW_SIZE = 2048;
const CLEAR_ALPHA = 0.3;
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

function createProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "шейдер не собран");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "программа не собрана");
  return program;
}

export class WebglRenderer {
  maxPixelRatio = 2;
  /** Рисунки, тени и лампы есть только здесь. */
  supportsLight = true;

  /** Бросает, если WebGL2 недоступен — вызывающий код переключается на программный рендер. */
  constructor(canvas) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) throw new Error("WebGL2 недоступен");
    this.canvas = canvas;
    this.gl = gl;
    this.program = createProgram(gl, SCENE_VERTEX, SCENE_FRAGMENT);
    this.uniforms = new Map();
    this.meshes = { opaque: this.#mesh(this.program), clear: this.#mesh(this.program) };
    this.shadow = null;
    this.sun = null;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // Сэмплер теней обязан иметь привязанную текстуру, даже когда солнце выключено.
    this.emptyShadow = this.#depthTexture(1);
  }

  #uniform(name) {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.program, name));
    return this.uniforms.get(name);
  }
  #mesh(program) {
    const { gl } = this;
    const mesh = { buffer: gl.createBuffer(), layout: gl.createVertexArray(), count: 0 };
    gl.bindVertexArray(mesh.layout);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    for (const [name, size, offset] of ATTRIBUTES) {
      const location = gl.getAttribLocation(program, name);
      if (location < 0) continue;
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS_PER_VERTEX * BYTES, offset * BYTES);
    }
    return mesh;
  }
  #fill(mesh, vertices) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    mesh.count = vertices.length / FLOATS_PER_VERTEX;
  }
  #depthTexture(size) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [key, value] of [["MIN_FILTER", gl.LINEAR], ["MAG_FILTER", gl.LINEAR], ["WRAP_S", gl.CLAMP_TO_EDGE], ["WRAP_T", gl.CLAMP_TO_EDGE],
      ["COMPARE_MODE", gl.COMPARE_REF_TO_TEXTURE], ["COMPARE_FUNC", gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${key}`], value);
    return texture;
  }

  upload({ opaque, clear }) {
    this.#fill(this.meshes.opaque, opaque);
    this.#fill(this.meshes.clear, clear);
  }

  /** Строит карту теней; вызывается, только когда изменилась геометрия или солнце. */
  castShadow(vertices, direction) {
    const { gl } = this;
    this.sun = null;
    if (!vertices?.length) return;
    this.shadow ??= this.#shadowTarget();
    this.#fill(this.shadow.mesh, vertices);
    const matrix = sunMatrix(vertices, direction);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.target);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.shadow.program);
    gl.uniformMatrix4fv(this.shadow.matrix, false, matrix);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    gl.bindVertexArray(this.shadow.mesh.layout);
    gl.drawArrays(gl.TRIANGLES, 0, this.shadow.mesh.count);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.sun = matrix;
  }
  #shadowTarget() {
    const { gl } = this;
    const program = createProgram(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
    const texture = this.#depthTexture(SHADOW_SIZE);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    return { program, texture, target, matrix: gl.getUniformLocation(program, "uVP"), mesh: this.#mesh(program) };
  }

  /** @param frame {{matrix, distance, light, background}} */
  render({ matrix, distance, light, background }) {
    const { gl } = this;
    const lit = Boolean(light.sun && this.sun);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(...background, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.#uniform("uVP"), false, matrix);
    gl.uniformMatrix4fv(this.#uniform("uSunVP"), false, lit ? this.sun : IDENTITY);
    gl.uniform1f(this.#uniform("uHaze"), distance);
    gl.uniform1f(this.#uniform("uStudio"), light.studio ? 1 : 0);
    gl.uniform3fv(this.#uniform("uBackground"), background);
    gl.uniform3fv(this.#uniform("uAmbient"), light.ambient);
    gl.uniform3fv(this.#uniform("uSunColor"), lit ? light.sun.color : [0, 0, 0]);
    gl.uniform3fv(this.#uniform("uSunDirection"), lit ? light.sun.direction : [0, 1, 0]);
    const lamps = light.lamps.slice(0, MAX_LAMPS);
    gl.uniform1i(this.#uniform("uLampCount"), lamps.length);
    if (lamps.length) {
      gl.uniform3fv(this.#uniform("uLamp"), lamps.flatMap((l) => l.position));
      gl.uniform4fv(this.#uniform("uLampRoom"), lamps.flatMap((l) => l.room));
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, lit ? this.shadow.texture : this.emptyShadow);
    gl.uniform1i(this.#uniform("uShadow"), 0);
    this.#draw(this.meshes.opaque, 1);
    if (!this.meshes.clear.count) return;
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    this.#draw(this.meshes.clear, CLEAR_ALPHA);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  #draw({ layout, count }, alpha) {
    const { gl } = this;
    gl.uniform1f(this.#uniform("uAlpha"), alpha);
    gl.bindVertexArray(layout);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
}

/** Проекция со стороны солнца, в которую сцена помещается целиком. */
function sunMatrix(vertices, direction) {
  const view = lookAt(direction.map((v) => v * 100), [0, 0, 0]);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < vertices.length; i += FLOATS_PER_VERTEX) {
    const p = transform(view, [vertices[i], vertices[i + 1], vertices[i + 2]]);
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], p[k]);
      max[k] = Math.max(max[k], p[k]);
    }
  }
  return matMul(orthographic(min[0] - 0.1, max[0] + 0.1, min[1] - 0.1, max[1] + 0.1, -max[2] - 0.5, -min[2] + 0.5), view);
}
