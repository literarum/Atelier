/** Раскладка окон и панелей на низком и широком экране. Отдельный файл идёт одновременно с проверкой экрана. */
import { after, before, test } from "node:test";
import { launch } from "./helpers.js";
import { inspect } from "./layout-check.js";
import { DIALOGS } from "./states.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

test("окна и панели помещаются на низких и широких экранах", () =>
  inspect(env, [[667, 375], [1440, 900]], DIALOGS));
