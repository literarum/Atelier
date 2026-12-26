import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cases } from "./characterization-cases.js";
import * as utils from "../src/core/utils.js";
import * as constants from "../src/core/constants.js";
import * as initial from "../src/data/initial-project.js";
import * as geometry from "../src/services/geometry.js";
import * as zones from "../src/services/zones.js";
import * as walls from "../src/services/walls.js";
import * as openings from "../src/services/openings.js";
import * as placement from "../src/services/placement.js";
import * as calibration from "../src/services/calibration.js";

const api = { ...utils, ...constants, ...initial, ...geometry, ...zones, ...walls, ...openings, ...placement, ...calibration };
const fixture = async (name) => JSON.parse(await readFile(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));

test("доменная логика модулей совпадает с исходным монолитом", async () => {
  const [golden, project] = await Promise.all([fixture("golden.json"), fixture("golden-project.json")]);
  const actual = JSON.parse(JSON.stringify(cases(api, project)));
  for (const key of Object.keys(golden)) assert.deepEqual(actual[key], golden[key], key);
});
