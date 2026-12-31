/** Раскладка окон и панелей на телефоне. Отдельный файл идёт одновременно с проверкой экрана. */
import { after, before, test } from "node:test";
import { launch } from "./helpers.js";
import { inspect } from "./layout-check.js";
import { DIALOGS } from "./states.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

test("окна и панели помещаются на узких экранах", () =>
  inspect(env, [[280, 653], [320, 568]], DIALOGS));
