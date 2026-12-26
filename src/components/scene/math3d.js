/** Минимум линейной алгебры для сцены. Матрицы — по столбцам, как ожидает WebGL. */
export const vsub = (a, b) => a.map((x, i) => x - b[i]);
export const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vcross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export function vnorm(a) {
  const length = Math.hypot(...a) || 1;
  return a.map((x) => x / length);
}

export function matMul(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let total = 0;
      for (let k = 0; k < 4; k++) total += a[k * 4 + row] * b[col * 4 + k];
      out[col * 4 + row] = total;
    }
  }
  return out;
}

export function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  const t = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * t, -1, 0, 0, 2 * far * near * t, 0]);
}

export function lookAt(eye, target) {
  const z = vnorm(vsub(eye, target));
  const x = vnorm(vcross([0, 1, 0], z));
  const y = vcross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -vdot(x, eye), -vdot(y, eye), -vdot(z, eye), 1,
  ]);
}

/** Параллельная проекция: через неё «смотрит» солнце при построении карты теней. */
export function orthographic(left, right, bottom, top, near, far) {
  const [w, h, d] = [right - left, top - bottom, far - near];
  return new Float32Array([2 / w, 0, 0, 0, 0, 2 / h, 0, 0, 0, 0, -2 / d, 0, -(right + left) / w, -(top + bottom) / h, -(far + near) / d, 1]);
}
export const transform = (m, [x, y, z]) => [0, 1, 2].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
