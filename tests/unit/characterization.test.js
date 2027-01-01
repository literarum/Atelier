/** Расчёты исходного файла: результат прежний на записанных примерах. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cases } from "./characterization-cases.js";
import * as utils from "../../src/core/utils.js";
import * as constants from "../../src/core/constants.js";
import { CATALOG_MAP } from "../../src/data/catalog.js";
import * as initial from "../../src/data/initial-project.js";
import * as geometry from "../../src/services/geometry.js";
import * as zones from "../../src/services/zones.js";
import * as walls from "../../src/services/walls.js";
import * as openings from "../../src/services/openings.js";
import * as placement from "../../src/services/placement.js";
import * as occupancy from "../../src/services/occupancy.js";
import * as calibration from "../../src/services/calibration.js";

/** Эталон снят с каталога из 16 предметов: берём те же типы в том же порядке. */
const FIRST = "sofa table rug plant bed wardrobe desk chair kitchen fridge stove sink bathtub toilet lamp shelf".split(" ");
const api = {
  CATALOG: FIRST.map((type) => CATALOG_MAP.get(type)),
  ...utils, ...constants, ...initial, ...geometry, ...zones, ...walls, ...openings, ...placement, ...occupancy, ...calibration,
  // Толщина фасада у балкона появилась позже исходного файла: там эта стена считалась внутренней.
  generateWalls: (rooms) => walls.generateWalls(rooms).map(({ facade, ...wall }) => wall),
  clearFloor: (data, ...rest) => walls.clearFloor({ ...data, walls: [...(data.walls ?? []), ...walls.generateWalls(data.rooms).filter((w) => w.facade)
    .map((w) => ({ ...w, thickness: data.settings.wallThickness }))] }, ...rest) };
const fixture = async (name) => JSON.parse(await readFile(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));

/** Порядок сложения меняет последние биты double, поэтому сравниваем с точностью 1e-9. */
const settle = (value) => JSON.parse(JSON.stringify(value), (_, v) => (typeof v === "number" ? Math.round(v * 1e9) / 1e9 : v));

test("доменная логика модулей совпадает с исходным монолитом", async () => {
  const [golden, project] = await Promise.all([fixture("golden.json"), fixture("golden-project.json")]);
  const actual = settle(cases(api, project));
  for (const key of Object.keys(golden)) assert.deepEqual(actual[key], settle(golden[key]), key);
});
