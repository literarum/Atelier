/** Ни одна деталь ни у одного предмета каталога не висит в воздухе — ни в закрытом виде, ни в открытом. */
import assert from "node:assert/strict";
import test from "node:test";
import { Kit } from "../../src/components/render/kit.js";
import { buildModel } from "../../src/components/render/models/index.js";
import { CATALOG } from "../../src/data/catalog.js";
import { newObject } from "../../src/services/editing.js";
import { furnish } from "../../src/services/furnish.js";
import { floating, supportOf } from "./touching.js";

/** Что держится не на соседней детали: у открытого предмета — столько снятых крышек и баков, а пламя, пар, воск в лампе и клавиша смыва — всегда. */
const LIFTED = { butterdish: 1, thermos: 1, thermos_handle: 1, humidifier: 1, breezer: 1, storagebox: 1, aircon_floor: 1, crate: 1, crates: 1, teaset: 1, vac_washer: 1, blender: 1, juicer: 1, steamer: 4, vacuum: 1, toilet: 1, trap: 1, pet_litter: 1,
  cuttingboards: 4, knifeblock: 6, toiletbrush: 2, toiletbrush_wall: 2, hatch_paint: 1, boiler_chimney: 1, boiler_cond: 1, boiler_cond_glass: 1, boiler_gas: 1, boiler_retro: 1, geyser: 1, geyser_glass: 1, geyser_soft: 1, geyser_turbo: 1 };
/** Рыбы и пузыри в воде, снежинки в шаре: им положено парить. */
const AFLOAT = /^aquarium|^snowglobe/;
const ALWAYS = { toilet_wall: "plate", toilet_black: "plate", fireplace: "flame", humidifier: "smoke", table_lava: "glow" };

test("У каждого предмета каталога все детали держатся друг за друга, за пол, стену или потолок", { timeout: 600000 }, () => {
  const wrong = [];
  for (const { type, from = type } of CATALOG.filter((item) => !AFLOAT.test(item.type))) {
    const spec = furnish(newObject(type));
    const model = buildModel(spec.size, spec.model);
    for (const share of [0, 1]) {
      const loose = floating(model, share, supportOf(type, spec)).filter(({ slots }) => !slots.has(ALWAYS[from]));
      if (loose.length > (share ? (LIFTED[from] ?? 0) : 0))
        for (const { box, slots } of loose) wrong.push(`${type}, ${share ? "открыт" : "закрыт"}: ${[...slots].join("+")} ${box.map((v) => v.toFixed(3)).join(" ")}`);
    }
  }
  assert.deepEqual(wrong, []);
});
test("Проверка замечает деталь, поднятую на сантиметр, и не ругается на лежащую", () => {
  const cup = (y) => {
    const kit = new Kit();
    kit.box("main", [0, 0, 0], [1, 0.5, 1], 0.004);
    kit.at([0, 0.5 + y, 0], () => kit.cyl("ceramic", [0, 0, 0], 0.04, 0.1));
    return floating(kit.finish(), 0).length;
  };
  assert.equal(cup(0), 0);
  assert.equal(cup(0.01), 1);
});
