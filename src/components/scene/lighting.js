/** Свет программного рендера: спокойный студийный, без теней. */
import { clamp } from "../../core/utils.js";
import { vdot, vnorm } from "./math3d.js";

export const BACKGROUND = Object.freeze({ light: [0.925, 0.941, 0.937], dark: [0.094, 0.122, 0.133] });
const LIGHT = vnorm([-0.55, 1, 0.42]);
/** Базовый свет, вклад ключевого источника и добавка от «неба» для верхних граней. */
const [AMBIENT, KEY, SKY] = [0.76, 0.17, 0.08];

export const brightness = (normal) => AMBIENT + KEY * Math.max(0, vdot(normal, LIGHT)) + SKY * clamp(normal[1] * 0.5 + 0.5, 0, 1);
