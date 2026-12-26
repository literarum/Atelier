/** Аппаратный рендер: один буфер, один вызов отрисовки. */
import { BACKGROUND, BACKGROUND_GLSL, BRIGHTNESS_GLSL } from "./lighting.js";

const VERTEX = `#version 300 es
in vec3 aPosition;in vec3 aNormal;in vec3 aColor;
uniform mat4 uVP;out vec3 vColor;out vec3 vNormal;out float vDepth;
void main(){gl_Position=uVP*vec4(aPosition,1.0);vColor=aColor;vNormal=aNormal;vDepth=gl_Position.w;}`;
const FRAGMENT = `#version 300 es
precision highp float;in vec3 vColor;in vec3 vNormal;in float vDepth;uniform float uHaze;out vec4 outColor;
${BRIGHTNESS_GLSL}
void main(){vec3 c=vColor*brightness(normalize(vNormal));
outColor=vec4(mix(c,${BACKGROUND_GLSL},clamp((vDepth/uHaze-1.2)*0.6,0.0,0.4)),1.0);}`;
const FLOATS_PER_VERTEX = 9;
const ATTRIBUTES = [["aPosition", 0], ["aNormal", 3], ["aColor", 6]];

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

export class WebglRenderer {
  maxPixelRatio = 2;

  /** Бросает, если WebGL2 недоступен — вызывающий код переключается на программный рендер. */
  constructor(canvas) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) throw new Error("WebGL2 недоступен");
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = compile(gl, type, source);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    Object.assign(this, {
      canvas, gl, program, count: 0,
      viewProjection: gl.getUniformLocation(program, "uVP"),
      haze: gl.getUniformLocation(program, "uHaze"),
      buffer: gl.createBuffer(),
      layout: gl.createVertexArray(),
    });
    this.#describeVertices();
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }
  #describeVertices() {
    const { gl } = this;
    const bytes = Float32Array.BYTES_PER_ELEMENT;
    gl.bindVertexArray(this.layout);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (const [name, offset] of ATTRIBUTES) {
      const location = gl.getAttribLocation(this.program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, FLOATS_PER_VERTEX * bytes, offset * bytes);
    }
  }

  upload(vertices) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    this.count = vertices.length / FLOATS_PER_VERTEX;
  }

  render(matrix, distance) {
    const { gl } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(...BACKGROUND, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.viewProjection, false, matrix);
    gl.uniform1f(this.haze, distance);
    gl.bindVertexArray(this.layout);
    gl.drawArrays(gl.TRIANGLES, 0, this.count);
  }
}
