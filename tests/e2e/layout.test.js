/** Раскладка экрана на всех размерах. */
import { after, before, test } from "node:test";
import { launch } from "./helpers.js";
import { inspect } from "./layout-check.js";
import { STATES } from "./states.js";

const SIZES = [[280, 653], [320, 568], [375, 667], [428, 926], [667, 375], [768, 1024], [999, 700], [1000, 768], [1279, 800], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]];

let env;
before(async () => (env = await launch()));
after(() => env.close());

test("нет горизонтальной прокрутки, обрезанных и мелких элементов на любой ширине", () => inspect(env, SIZES, STATES));
