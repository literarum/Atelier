/** Чем и куда крепить предмет: оценка веса, точки крепления на стене или потолке, подходящий крепёж. */
import { round } from "../core/utils.js";
import { isLight } from "../data/catalog.js";
import { FASTENERS, SLABS } from "../data/electric-options.js";
import { ceilingHeight, isHung } from "./ceiling.js";
import { modelOf } from "./furnish.js";
import { contains, footprint } from "./geometry.js";
import { activeWalls, wallAtPoint, wallThickness } from "./walls.js";

/** Вес предмета с содержимым, кг. Это оценка по габаритам: точный вес пишут в паспорте. */
const MASS = {
  tv: ({ w, h }) => 22 * w * h, boiler: ({ w, d, h }) => 20 + w * d * h * 430, conditioner: ({ w }) => 11 * w, hood: ({ w, h }) => 9 + 12 * w * h, radiator: ({ w, h }) => 32 * w * h, towelrail: ({ w,
    h }) => 9 * w * h + 3,
  mirror: ({ w, h }) => 13 * w * h, picture: ({ w, h }) => 5 * w * h + 0.5, cabinet: ({ w, d, h }) => 12 * (w * h + 2 * d * h + 3 * w * d) + 110 * w * d * h, kitchenrun: ({ w }) => w * 95,
  pendant: ({ w, h }) => 1.5 + 6 * w * h, glowlamp: ({ w, h }) => 0.4 + 4 * w * h, ceilinglamp: ({ w, d }) => 0.4 + 6 * w * d, sconce: () => 1.2, basin: ({ w, d }) => 60 * w * d, faucet: () => 1.5, toilet: () => 25,
  structure: ({ w, d, h }) => w * d * h * 900, fan: () => 6, breezer: () => 6, household: () => 5, decor: ({ w, d }) => 4 + 60 * w * d,
};
const massOf = (o, name) => round(o.mass ?? MASS[name]?.(o) ?? 3 + 40 * o.w * o.d * o.h, 1);

/** Стена позади предмета: у неё и сверлят. */
function wallBehind(o, data) {
  const a = (o.rotation * Math.PI) / 180;
  const back = [o.x + Math.sin(a) * (o.d / 2), o.y - Math.cos(a) * (o.d / 2)];
  const wall = wallAtPoint(...back, activeWalls(data));
  return wall && wall.dist < 0.12 + wallThickness(wall, data.settings) ? wall : null;
}
/** Разметка по видам: [доля ширины от центра, доля высоты] каждой точки. */
const pairs = (x, ...rows) => rows.flatMap((y) => [[-x, y], [x, y]]);
const MARKS = {
  tv: pairs(0.18, 0.36, 0.64), boiler: pairs(0.28, 0.86), conditioner: [...pairs(0.38, 0.85), ...pairs(0.2, 0.5)], hood: pairs(0.3, 0.92), radiator: pairs(0.34, 0.12, 0.88), towelrail: pairs(0.44, 0.1, 0.9),
    sconce: pairs(0.2, 0.5),
  basin: pairs(0.24, 0.62), mirror: pairs(0.3, 0.92), picture: pairs(0.3, 0.94), cabinet: pairs(0.44, 0.94), kitchenrun: pairs(0.46, 0.97), toilet: pairs(0.25, 0.5),
};

/** Каким грузом 10 минут проверяют крюк светильника, кг: ПУЭ 6.6.9 — пять масс, а для люстр от 25 кг — две массы и ещё 80 кг. */
export const proofLoad = (mass) => round(mass < 25 ? mass * 5 : mass * 2 + 80, 0);

const HOOK = "Светильник держит крюк или планка в плите, а не провод. Крюк изолируют пластиковой трубкой; без неё можно в деревянном потолке и со светильником класса I. " +
  "Концы провода выводят на 10–15 см.";

/** Мелочи стоят на полках, а не висят. */
const STANDING = new Set(["faucet", "gadget", "smallware", "tableware", "kettle", "coffeemaker", "toaster", "mixer", "multicooker", "microwave", "airfryer", "laptop", "monitor", "vase", "tablelamp", "plant", "hob"]);
/** Под предметом стоит другой: он опирается, а не висит. */
const restsOn = (o, data) => data.objects.some((q) => q !== o && Math.abs((q.z ?? 0) + q.h - (o.z ?? 0)) < 0.12 && !isHung(q) && contains(footprint(q), o.x, o.y));

/** @returns {{kind, mass, points, each, fastener, note, wall, height} | null} kind: wall, ceiling, tip — страховка от опрокидывания */
export function mountOf(o, data) {
  const [name, params] = modelOf(o);
  return isHung(o) || (name === "structure" && params.kind === "beam") ? slabMount(o, data, name) : wallMount(o, data, name);
}
function slabMount(o, data, name) {
  const mass = massOf(o, name);
  const slab = data.settings.wallHeight;
  const room = data.rooms.find((r) => contains(r, o.x, o.y));
  const [, , heavy, light, about] = SLABS.find(([key]) => key === (data.settings.slab ?? ""));
  const gap = room ? round(slab - ceilingHeight(data.settings, room), 3) : 0;
  const n = name === "structure" || mass > 8 ? 4 : 2;
  const usual = isLight(o) ? HOOK : "Держится за плиту, а не за штукатурку.";
  return {
    kind: "ceiling", mass, height: round(slab, 3), each: round(mass / n, 1), points: ring(o, n, slab), wall: null, fastener: mass > 8 ? heavy : light,
    note: gap > 0 ? `До натяжения полотна к плите крепят площадку или крюк на ${Math.round(gap * 1000)} мм ниже плиты, в полотне ставят термокольцо. К самому полотну ничего не вешают.` : usual, about,
    ...(isLight(o) && { proof: proofLoad(mass) }),
  };
}
/** Как предмет держится за стену: висит, стоит рядом кухни или только притянут от опрокидывания. */
function gripOf(o, data, name, wall) {
  if (!wall) return null;
  if ((o.z ?? 0) > 0.06 && !STANDING.has(name) && !restsOn(o, data)) return "hung";
  if ((name === "cabinet" || name === "fridge") && o.h > 1.3 && o.h > o.d * 2.4) return "tip";
  return name === "kitchenrun" ? "run" : null;
}
function wallMount(o, data, name) {
  const mass = massOf(o, name);
  const z = o.z ?? 0;
  const wall = wallBehind(o, data);
  const grip = gripOf(o, data, name, wall);
  if (!grip) return null;
  const tip = grip === "tip";
  // Навесные шкафы кухни висят на рейке у самого верха.
  const run = name === "kitchenrun";
  const spots = tip ? pairs(0.4, 0.97) : (MARKS[name] ?? pairs(0.3, 0.9));
  const [main, small, note] = FASTENERS[wall.material ?? ""] ?? FASTENERS[""];
  return {
    kind: tip ? "tip" : "wall", mass, wall, each: round(mass / spots.length, 1), fastener: mass > 12 || tip ? main : small, height: round(run ? o.h - 0.06 : z + o.h * Math.max(...spots.map(([, y]) => y)), 3),
    points: spots.map(([x, y]) => place(o, x * o.w, run ? z + o.h - 0.06 : z + y * o.h)), note: tip ? `Высокую мебель притягивают к стене уголками, иначе она может опрокинуться. ${note}` : note,
  };
}
const place = (o, x, z) => {
  const a = (o.rotation * Math.PI) / 180;
  const y = -o.d / 2;
  return [round(o.x + x * Math.cos(a) - y * Math.sin(a), 4), round(o.y + x * Math.sin(a) + y * Math.cos(a), 4), round(z, 4), o.rotation];
};
const ring = (o, n, z) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  const r = Math.min(0.06, o.w / 3);
  return [round(o.x + Math.cos(a) * r, 4), round(o.y + Math.sin(a) * r, 4), round(z, 4), null];
});
export const mountRows = (data) => data.objects.map((o) => ({ o, mount: mountOf(o, data) })).filter(({ mount }) => mount);
