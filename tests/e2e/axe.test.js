/** Автоматическая проверка доступности: axe-core, обе темы. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { launch, openStudio, pool } from "./helpers.js";
import { DIALOGS, STATES, everyState, settle } from "./states.js";

const AXE = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

let env;
before(async () => (env = await launch()));
after(() => env.close());

const audit = (colorScheme, sizes, states) =>
  pool(everyState(sizes, async (width, height, name, prepare) => {
    const page = await openStudio(env, { width, height, touch: width < 900, colorScheme });
    await prepare(page);
    await settle(page);
    await page.evaluate(AXE);
    const violations = await page.evaluate(async () => {
      const { violations: found } = await axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
      return found.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
    });
    assert.deepEqual(violations, [], `${width}px, ${name}`);
    assert.deepEqual(page.problems, [], `${width}px, ${name}`);
    await page.context().close();
  }, states));

test("axe не находит нарушений WCAG 2.2 A/AA в светлой теме", () =>
  audit("light", [[320, 568], [768, 1024], [1440, 900]], STATES));
test("axe не находит нарушений WCAG 2.2 A/AA в тёмной теме", () => audit("dark", [[320, 568], [1440, 900]], STATES));
test("axe не находит нарушений в окнах и панелях", async () => {
  await audit("light", [[320, 568]], DIALOGS);
  await audit("dark", [[1440, 900]], DIALOGS);
});
