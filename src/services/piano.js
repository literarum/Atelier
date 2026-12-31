/** Контур крыла рояля: один для модели в 3D и для значка на плане. */
export const PIANO_KEYS = 0.2;
const HALF_NOSE = 16;

/** Вид сверху без клавиатуры: слева прямой борт басов, справа плавный изгиб. inset — отступ внутрь, м. */
export function pianoWing(w, d, inset = 0) {
  const [left, right] = [-w / 2 + inset, w / 2 - inset];
  const [front, tail] = [d / 2 - PIANO_KEYS - (inset ? 0.02 : 0), -d / 2 + inset];
  const from = d / 2 - PIANO_KEYS - d * 0.2;
  const to = tail + w * 0.16;
  const side = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return [right - w * 0.52 * t * t * (3 - 2 * t), from + (to - from) * t];
  });
  const [centre, radius] = [(side.at(-1)[0] + left) / 2, (side.at(-1)[0] - left) / 2];
  const nose = Array.from({ length: HALF_NOSE }, (_, i) => {
    const a = ((i + 1) / (HALF_NOSE + 1)) * Math.PI;
    return [centre + Math.cos(a) * radius, to - Math.sin(a) * (to - tail)];
  });
  return [[left, front], [right, front], ...side, ...nose];
}
