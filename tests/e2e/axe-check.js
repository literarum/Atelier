/** Проверка состояний интерфейса библиотекой axe-core: общая для экрана и окон. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { openStudio, pool } from "./helpers.js";
import { everyState, settle } from "./states.js";

const AXE = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

export const audit = (env, colorScheme, sizes, states) =>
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
