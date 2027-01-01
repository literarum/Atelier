/** Обставленная квартира: пример отделки, мебели, мастерских и света на той же условной планировке. */
import { INITIAL } from "./initial-project.js";
import { SURFACE_MAP } from "./surfaces.js";

const tone = (type) => ({ type, color: SURFACE_MAP.get(type).color });
const floor = (id, lay) => ({ floor: id, color: SURFACE_MAP.get(id).color, ...(lay && { lay }) });
const OAK = floor("board.oaksand");
const STONE = floor("beton60.warm");
/** Натяжной потолок гостиной: парящий профиль и световой контур, в прихожей — тонкая линия вдоль прохода. */
const FLOATING = {
  base: "stretch", drop: 0.06, edge: "float", lm: 500, k: 3000,
  lines: [{ kind: "line", points: [[0.5, 0.5], [2.31, 0.5], [2.31, 4.3], [0.5, 4.3]], closed: true, w: 0.03, lm: 900, k: 3500 }],
};
const HALL = { base: "stretch", drop: 0.06, edge: "shadow", lines: [{ kind: "thin", points: [[0.3, 1.78], [2.74, 1.78]], w: 0.012, lm: 2300, k: 3500 }] };
const ROOMS = {
  "r-bedroom": { ...OAK, finish: tone("limewash.greige"), cornice: "shadow", plinth: "high" },
  "r-closet": { ...OAK, finish: tone("paintmatt.linen") },
  "r-living": { ...floor("herring.oaksand"), finish: tone("paintmatt.milk"), ceiling: tone("stretchmatt.white"), plinth: "high", over: FLOATING },
  "r-kitchen": { ...STONE, finish: tone("paintmatt.linen"), cornice: "shadow" },
  "r-kitchen-alcove": { ...STONE, finish: tone("paintmatt.linen"), cornice: "shadow" },
  "r-bath": { ...floor("hexmarble.carrara"), finish: tone("marble60.calacatta"), ceiling: tone("stretchmatt.white"), plinth: "none" },
  "r-hall": { ...STONE, finish: tone("paintmatt.linen"), ceiling: tone("stretchmatt.white"), over: HALL },
  "r-hall-alcove": { ...STONE, finish: tone("paintmatt.linen"), ceiling: tone("stretchmatt.white"), over: HALL },
  "r-balcony": floor("deck.teak"),
};
/** [тип, x, y, поворот, отличия от каталога] */
const ITEMS = [
  ["bed_panel", 1.15, 1.75, 270, { mats: { accent: "velvet.emerald" } }],
  ["night_flute", 0.36, 0.63, 270], ["night_flute", 0.36, 2.87, 270], ["table_mushroom", 0.36, 0.63, 0, { z: 0.52 }], ["table_mushroom", 0.36, 2.87, 0, { z: 0.52 }],
  ["rug_plush", 1.6, 1.75, 90], ["chand_drum", 1.5, 1.7, 0], ["curtain_ceiling", 1.48, 0.2, 0, { w: 2 }], ["picture_wide", 0.13, 1.75, 270],
  ["openwardrobe", 1.51, 4.56, 180, { w: 2.7 }], ["ceil_panel", 1.51, 3.95, 0],
  ["sofa_slim", 5.42, 2.42, 90, { w: 2.2, mats: { main: "velvet.emerald" } }], ["rug_large", 4.4, 2.42, 90, { w: 2.6, d: 1.7 }],
  ["tv_flute", 3.27, 2.42, 270, { w: 1.8, d: 0.32 }], ["tv_frame", 3.12, 2.42, 270], ["soundbar", 3.3, 2.42, 270], ["vase", 3.27, 3.17, 0, { z: 0.48 }],
  ["arm_shell", 3.96, 4.42, 180], ["plant_sansevieria", 3.3, 4.62, 0], ["picture_gallery", 5.88, 2.42, 90], ["blind_white", 4.64, 0.14, 0, { w: 1.1 }], ["chand_rings", 4.4, 2.6, 0],
  ["run_shaker", 7.95, 1.58, 180, {
    w: 2.2, upper: true, modules: [{ kind: "drawers", w: 0.4 }, { kind: "sink", w: 0.6 }, { kind: "base", w: 0.6 }, { kind: "hob", w: 0.6 }],
    mats: { front: "enamelmatt.sage", top: "marbleslab.calacatta", metal: "metal.brass" },
  }],
  ["dine_white", 7.75, 0.29, 0, { w: 1, d: 0.36 }], ["stool", 7.05, 0.29, 0], ["stool", 8.45, 0.29, 0],
  ["pend_globe", 7.75, 0.3, 0], ["blind_roman", 7.49, 0.14, 0], ["fridge_retro", 6.34, 2.02, 180],
  ["bathtub", 8.3, 2.33, 0, { w: 1.5, d: 0.6 }], ["vanity_slat", 7.6, 3.42, 180, { w: 0.5, d: 0.36 }], ["mirror_round_light", 7.6, 3.58, 180, { w: 0.55, h: 0.55 }], ["toilet_wall", 8.78, 3.21, 90],
  ["washer", 7.24, 2.32, 0, { d: 0.5 }], ["showerset_brass", 8.81, 2.33, 90], ["ceil_disc", 7.9, 2.8, 0], ["towelrail_black", 8.35, 3.58, 180],
  ["hanger_slat", 6.75, 4.77, 180], ["shoe_tall", 7.6, 4.74, 180], ["mirror_arch", 8.1, 3.8, 0], ["rug_runner", 7.7, 4.32, 0, { w: 1.8, d: 0.6 }],
  ["folding_set", 5.5, -0.37, 0, { w: 0.5, d: 0.5 }], ["planter", 4.7, -0.55, 0],
];

const BLOCK = Object.freeze({
  id: "p-balcony", kind: "window", style: "block", axis: "h", coord: 0, at: 4.2625, width: 1.895, height: 2.2, sill: 0, confidence: "estimated",
  sections: [{ w: 0.75, door: true, open: "tiltleft", foot: 0, low: 0.75 }, { w: 0.5725, open: "tiltleft", foot: 0.85 }, { w: 0.5725, open: "fix", foot: 0.85 }],
});
/** @param create создаёт предмет каталога: сборка данных не должна зависеть от верхних слоёв */
export function demoProject(create) {
  const project = structuredClone(INITIAL);
  Object.assign(project.meta, { title: "Обставленный пример", address: "", scaleStatus: "example", source: "Пример: отделка и мебель придуманы, размеры условные" });
  project.rooms = project.rooms.map((r) => ({ ...r, ...structuredClone(ROOMS[r.id]) }));
  // Двери рядом с балконной и у спальни сдвигаются вдоль стены: полотна не мешают друг другу.
  project.openings.find((o) => o.id === "p-living-bedroom").style = "sliding";
  // Выход на балкон — пластиковый блок: дверь слева и двустворчатое окно в одной раме.
  project.openings = project.openings.filter((o) => o.id !== "p-win-living").map((o) => (o.id === "p-balcony" ? structuredClone(BLOCK) : o));
  project.objects = ITEMS.map(([type, x, y, rotation, extra]) => ({ ...create(type, x, y), rotation, ...structuredClone(extra) }));
  return project;
}
