/** Автоматическая проверка доступности: axe-core, обе темы. */
import { after, before, test } from "node:test";
import { audit } from "./axe-check.js";
import { launch } from "./helpers.js";
import { STATES } from "./states.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

test("axe не находит нарушений WCAG 2.2 A/AA в светлой теме", () =>
  audit(env, "light", [[320, 568], [768, 1024], [1440, 900]], STATES));
test("axe не находит нарушений WCAG 2.2 A/AA в тёмной теме", () => audit(env, "dark", [[320, 568], [1440, 900]], STATES));
