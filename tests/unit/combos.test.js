/** Сочетания настроек: предмет собирается, не уходит в опору и не разваливается на висящие детали. */
import assert from "node:assert/strict";
import test from "node:test";
import { buildModel } from "../../src/components/render/models/index.js";
import { CATALOG } from "../../src/data/catalog.js";
import { kindOf, optionsOf } from "../../src/data/options.js";
import { newObject } from "../../src/services/editing.js";
import { setParam } from "../../src/services/finishing.js";
import { furnish, modelOf } from "../../src/services/furnish.js";
import { floating, supportOf } from "./touching.js";

/** Сколько строк сочетаний строится для каждого вида: первые строки закрывают больше всего пар. */
const ROWS = 4;

/** Крайние значения настройки. */
const extremes = (v) => (Array.isArray(v) ? v.map((q) => (Array.isArray(q) ? q[0] : q)) : v?.min !== undefined ? [v.min, v.max] : v?.light ? [true] : [true, false]);

/** Строки, в которых значения настроек по возможности встречаются попарно. */
function rowsOf(options) {
  return Array.from({ length: ROWS }, (_, r) => Object.fromEntries(options.map(([key, values], i) => [key, values[(r + (r >> 1) * i + (i >> r)) % values.length]])));
}
const applied = (type, row) => {
  const o = newObject(type);
  for (const key in row) setParam(o, key, row[key]);
  const spec = furnish(o);
  return { spec, model: buildModel(spec.size, spec.model) };
};
function lowest({ still }) {
  let low = 0;
  for (const geometry of still.values()) {
    geometry.computeBoundingBox();
    low = Math.min(low, geometry.boundingBox.min.y); // NaN тоже останется
  }
  return low;
}

test("Любой вид предмета собирается при крайних значениях всех настроек", { timeout: 600000 }, () => {
  const [seen, wrong] = [new Set(), []];
  let built = 0;
  for (const { type } of CATALOG) {
    const [name, params] = modelOf(newObject(type));
    const kind = kindOf(params);
    const key = `${name}:${kind}:${params.form ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const options = optionsOf(name, kind).filter(([k]) => k !== "kind" && k !== "what").map(([k, , v]) => [k, extremes(v)]);
    if (!options.length) continue;
    for (const row of rowsOf(options)) {
      built += 1;
      try {
        if (!Number.isFinite(lowest(applied(type, row).model))) wrong.push(`${type}: не число, ${JSON.stringify(row)}`);
      } catch (error) {
        wrong.push(`${type}: ${error.message}, ${JSON.stringify(row)}`);
      }
    }
  }
  assert.ok(built > 2000, `проверено ${built}`);
  assert.deepEqual(wrong, []);
});

/** Сочетания, в которых детали раньше висели отдельно или уходили в пол; третье — на чём держится, если это не видно по отметке. */
const FIXED = [
  ["sofa", { fold: "telescope", arm: "roll", leg: 0.02, seat: 0.3 }], ["sofa", { fold: "cot", arm: "none" }], ["sofa", { throwOver: true, armH: 0.35 }], ["cornersofa", { fold: "panto", leg: 0.25 }],
  ["bed", { mattress: 0.35, cover: "none" }], ["bed", { head: "metal", lift: true }], ["curtain", { rail: "ceiling", pelmet: "arch" }], ["curtain_threads", { beads: true, swag: true }], ["blind_wood", { slat: 0.016 }],
  ["boiler_floor", { front: "soft" }], ["heater_30", { pipes: false, lying: true }], ["fan_ceiling", { chain: true, lamp: false }], ["faucet_wall", { lever: "cross" }], ["grille", { face: "disc", screws: true }],
  ["knifeblock", { form: "round", scissors: true }], ["niche_wall", { n: 1, rows: 8, arched: true }], ["radiator", { feed: "none", cover: "frame" }], ["radiator_screen", {}], ["radiator", { kind: "electric" }], ["suitcase", { face: "diamond", tag: true }],
  ["table", { shape: "round", legs: "standing" }], ["table", { shape: "round", legs: "sled", shelf: true }], ["table", { shape: "round", legs: "castors", shelf: true }], ["table", { shape: "soft", shelf: true }], ["tablet_flat", { stand: true, cable: true }], ["urinal", { lid: true }],
  ["vac_dock", { dock: false, tools: true }, "wall"], ["workbench", { drawers: 9 }], ["chair_soft", { base: "steel", seat: 0.38 }], ["gym_bars", { pullup: false, rings: true }], ["hanger_wall", { clothes: false, hook: "flat", bar: true }],
  ["stove", { towel: true }], ["stove", { towel: true, grip: "edge" }], ["basket", { lid: true }], ["pet_hammock", { mat: true }], ["toolbox", { drawer: true, tag: true }], ["dumbbells_disc", { n: 6, stand: "round" }],
  ["ceilingdryer", { linen: true }], ["monitor", { wide: true, lamp: true, notes: true, camera: true }], ["cushion", { edge: "fringe", pair: true }], ["step_one", { n: 24, open: true }], ["aircon_outdoor", { brackets: true }],
  ["balcony_sofa", { fold: "panto", arm: "none", seat: 0.55, backD: 0.35, leg: 0.25, pillows: 6 }], ["balcony_sofa", { fold: "dolphin", seat: 0.55, backD: 0.35 }], ["bed_minimal", { cover: "none", plaid: "corner", mattress: 0.35 }],
  ["towelrail_snake_black", { towel: true, cloth: true }], ["office_gaming", { mesh: true, head: true, gaming: false }], ["vase_floor", { form: "round", flowers: "tulips" }], ["vase_floor_big", { form: "cone", bouquet: "eucalyptus" }],
  ["bowl_stack", { n: 1, food: "salad" }], ["vanity_white", { mirror: false, bulbs: true }], ["toilet", { cover: true }], ["jigsaw", { box: true, battery: true }], ["cushion_tuft", { edge: "tassels", pair: true }],
  ["table", { shape: "boat", legs: "castors", shelf: true }], ["table", { shape: "live", legs: "slabs", shelf: true }], ["curtain_sill", { head: "eyelets", part: 0.5, sides: "right", tie: "rope" }],
];
/** Ножи открытой подставки и крышка бачка вынуты нарочно. */
const TAKEN = { knifeblock: 6, toilet: 1 };

test("Исправленные сочетания настроек держатся на своих опорах", () => {
  const known = new Set(CATALOG.map(({ type }) => type));
  const wrong = [];
  for (const [type, row, held] of FIXED) {
    if (!known.has(type)) {
      wrong.push(`${type}: нет в каталоге`);
      continue;
    }
    const { spec, model } = applied(type, row);
    const low = lowest(model);
    if (!(low > -0.0065) && !spec.size.z) wrong.push(`${type} ${JSON.stringify(row)}: низ ${low}`);
    for (const share of [0, 1]) {
      const loose = floating(model, share, held ?? supportOf(type, spec));
      if (loose.length > (share ? (TAKEN[type] ?? 0) : 0)) wrong.push(`${type} ${JSON.stringify(row)} ${share}: ${loose.map(({ slots, box }) => `${[...slots].join("+")} ${box.map((v) => v.toFixed(3)).join(" ")}`).slice(0, 2).join("; ")}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test("Стоящий предмет касается пола", () => {
  const above = ["treadmill", "arm_recliner", "hanger", "grill", "coffee_live", "etagere_ladder", "tripod_camera", "plush_shark"].filter((type) => {
    const { model } = applied(type, {});
    const boxes = [...model.still.values(), ...model.moving.flatMap((part) => [...part.parts.values()].map((g) => g.clone().applyMatrix4(part.matrix)))].map((g) => (g.computeBoundingBox(), g.boundingBox.min.y));
    return Math.min(...boxes) > 0.005;
  });
  assert.deepEqual(above, []);
});
