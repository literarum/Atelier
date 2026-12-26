/** Что умеет видеокарта: уровень качества и проверка драйвера. */
/** Уровень качества по видеокарте: программная отрисовка и слабые телефоны получают лёгкий режим. */
export function detectTier(gl) {
  // Firefox называет видеокарту сразу, остальные — через расширение.
  let name = String(gl.getParameter(gl.RENDERER));
  if (/^webkit webgl$/i.test(name)) name = String(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return "low";
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192 || /mali-[gt]?[3-6]\d\b|adreno \(tm\) [3-5]\d\d|powervr|intel.*(hd|uhd) graphics/i.test(name)) return "mid";
  return matchMedia("(pointer: coarse)").matches ? "mid" : "high";
}
/** Драйвер, который не собирает и простейшую программу, не соберёт и остальные. */
export function checkCompiler(gl) {
  const program = gl.createProgram();
  const stages = [
    [gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(0.); }"],
    [gl.FRAGMENT_SHADER, "#version 300 es\nprecision mediump float; out vec4 c; void main() { c = vec4(1.); }"],
  ];
  for (const [type, source] of stages) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  const works = gl.getProgramParameter(program, gl.LINK_STATUS) || gl.isContextLost();
  gl.deleteProgram(program);
  if (!works) throw new Error("видеодрайвер не собирает шейдеры");
}
