/** Раскладка на всех размерах экрана. */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launch, openStudio, pool } from "./helpers.js";
import { DIALOGS, STATES, everyState, settle } from "./states.js";

const SIZES = [[280, 653], [320, 568], [375, 667], [428, 926], [667, 375], [768, 1024], [999, 700], [1000, 768], [1279, 800], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]];

let env;
before(async () => (env = await launch()));
after(() => env.close());

const inspect = (sizes, states) =>
  pool(everyState(sizes, async (width, height, name, prepare) => {
    const page = await openStudio(env, { width, height, touch: width < 900 });
    await prepare(page);
    await settle(page);
    const report = await page.evaluate(() => {
      const visible = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest(".visually-hidden");
      const label = (el) => `${el.tagName}#${el.id} ${el.textContent.trim().slice(0, 24)}`;
      const targets = [...document.querySelectorAll("button, input, select, textarea, .switch, .choice label")].filter(visible).filter((el) => !el.closest(".switch, .swatch--custom, .choice") || el.matches(".switch, .choice label"));
      const scope = document.querySelector("dialog[open]") ?? document;
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        sideways: [...document.querySelectorAll(".panel__scroll, .budget, .dialog__body, .topbar, .view-options, .tools")].filter(visible).filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className),
        small: targets.filter((el) => el.offsetWidth < 43.5 || el.offsetHeight < 43.5).map(label),
        clipped: [...scope.querySelectorAll("button, label, h2, h3")].filter(visible).filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth && getComputedStyle(el).display !== "inline").map(label),
        // Ряд разделов в базе материалов листается пальцем вбок, поэтому его кнопки могут быть за краем.
        outside: targets.filter((el) => !el.closest(".studio--materials .chips")).filter((el) => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(label),
      };
    });
    assert.deepEqual(report, { overflow: 0, sideways: [], small: [], clipped: [], outside: [] }, `${width}×${height}, ${name}`);
    await page.context().close();
  }, states));

test("нет горизонтальной прокрутки, обрезанных и мелких элементов на любой ширине", () => inspect(SIZES, STATES));
test("окна и панели помещаются на узких, низких и широких экранах", () =>
  inspect([[280, 653], [320, 568], [667, 375], [1440, 900]], DIALOGS));
