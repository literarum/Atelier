/** Общая модель освещения для WebGL и программного рендера — чтобы картинка не отличалась. */
import { clamp } from "../../core/utils.js";
import { vdot, vnorm } from "./math3d.js";

export const BACKGROUND = [0.925, 0.941, 0.937];
const LIGHT = vnorm([-0.55, 1, 0.42]);
/** Базовый свет, вклад ключевого источника и добавка от «неба» для верхних граней. */
const [AMBIENT, KEY, SKY] = [0.76, 0.17, 0.08];

export const brightness = (normal) => AMBIENT + KEY * Math.max(0, vdot(normal, LIGHT)) + SKY * clamp(normal[1] * 0.5 + 0.5, 0, 1);

const glsl = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(",")})`;
export const BRIGHTNESS_GLSL =
  `float brightness(vec3 n){return ${AMBIENT.toFixed(2)}+${KEY.toFixed(2)}*max(0.0,dot(n,${glsl(LIGHT)}))+${SKY.toFixed(2)}*clamp(n.y*0.5+0.5,0.0,1.0);}`;
export const BACKGROUND_GLSL = glsl(BACKGROUND);
