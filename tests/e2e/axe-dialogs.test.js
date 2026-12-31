/** Доступность окон и панелей. Отдельный файл идёт одновременно с проверкой экрана. */
import { after, before, test } from "node:test";
import { audit } from "./axe-check.js";
import { launch } from "./helpers.js";
import { DIALOGS } from "./states.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

test("axe не находит нарушений в окнах и панелях", async () => {
  await audit(env, "light", [[320, 568]], DIALOGS);
  await audit(env, "dark", [[1440, 900]], DIALOGS);
});
