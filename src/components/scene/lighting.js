/** Модель освещения: спокойный студийный свет по умолчанию, солнце и лампы — по желанию. */
import { clamp } from "../../core/utils.js";
import { isLight } from "../../data/catalog.js";
import { bounds, contains } from "../../services/geometry.js";
import { sunPosition } from "../../services/sun.js";
import { zoneParts } from "../../services/zones.js";
import { vdot, vnorm } from "./math3d.js";

export const BACKGROUND = Object.freeze({ light: [0.925, 0.941, 0.937], dark: [0.094, 0.122, 0.133] });
export const MAX_LAMPS = 8;
const LIGHT = vnorm([-0.55, 1, 0.42]);
/** Базовый свет, вклад ключевого источника и добавка от «неба» для верхних граней. */
const [AMBIENT, KEY, SKY] = [0.76, 0.17, 0.08];

/** Студийный свет для программного рендера; в шейдере — та же формула. */
export const brightness = (normal) => AMBIENT + KEY * Math.max(0, vdot(normal, LIGHT)) + SKY * clamp(normal[1] * 0.5 + 0.5, 0, 1);
const glsl = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(",")})`;
export const BRIGHTNESS_GLSL =
  `float brightness(vec3 n){return ${AMBIENT.toFixed(2)}+${KEY.toFixed(2)}*max(0.0,dot(n,${glsl(LIGHT)}))+${SKY.toFixed(2)}*clamp(n.y*0.5+0.5,0.0,1.0);}`;

const smooth = (from, to, v) => {
  const t = clamp((v - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Параметры света для кадра. Лампа освещает только своё помещение: стены свет не пропускают. */
export function sceneLight(data) {
  const { settings } = data;
  const lamps = settings.lamps ? data.objects.filter(isLight).slice(0, MAX_LAMPS).map((o) => {
    const room = data.rooms.find((r) => contains(r, o.x, o.y));
    const box = room ? bounds(zoneParts(data.rooms, room)) : { x: o.x - 3, y: o.y - 3, w: 6, d: 6 };
    return { position: [o.x, (o.z ?? 0) + o.h * ((o.z ?? 0) > 1 ? 0.1 : 0.9), o.y], room: [box.x - 0.12, box.y - 0.12, box.x + box.w + 0.12, box.y + box.d + 0.12] };
  }) : [];
  if (!settings.sun && !settings.lamps) return { studio: true, lamps: [], sun: null, ambient: [1, 1, 1] };
  const sun = settings.sun ? sunPosition(settings) : null;
  const day = sun ? smooth(-6, 12, sun.altitude) : 0;
  const strength = sun && sun.altitude > 0 ? smooth(0, 14, sun.altitude) : 0;
  const low = sun ? 1 - smooth(4, 35, sun.altitude) : 0;
  return {
    studio: false, lamps,
    // Ночью остаётся немного рассеянного света, иначе сцену не разглядеть.
    ambient: [0.36 + 0.48 * day, 0.38 + 0.47 * day, 0.44 + 0.44 * day],
    sun: strength > 0 ? { direction: sun.direction, color: [0.62, 0.62 - 0.16 * low, 0.56 - 0.3 * low].map((v) => v * strength) } : null,
  };
}
