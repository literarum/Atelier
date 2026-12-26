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
      // Буквы под чужой кнопкой: содержимое ничего не обрезает, но прочитать его нельзя.
      const covered = [...scope.querySelectorAll(".budget, .panel__scroll, .dialog__body")].filter(visible).flatMap((area) => {
        const controls = [...area.querySelectorAll("button, input, select")].filter(visible).map((el) => [el, el.getBoundingClientRect()]);
        return [...area.querySelectorAll("h1, h2, h3, p, dt, dd, strong")].filter(visible).filter((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          // Многоточие прячет хвост строки: видна только часть внутри самого элемента.
          const edge = getComputedStyle(el).overflowX === "visible" ? Infinity : el.getBoundingClientRect().right;
          return [...range.getClientRects()].some((a) => controls.some(([owner, b]) =>
            !owner.contains(el) && !el.contains(owner) && Math.min(a.right, b.right, edge) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3));
        }).map(label);
      });
      return {
        covered,
        overflow: document.documentElement.scrollWidth - innerWidth,
        sideways: [...document.querySelectorAll(".panel__scroll, .budget, .dialog__body, .topbar, .view-options, .tools")].filter(visible).filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className),
        small: targets.filter((el) => el.offsetWidth < 43.5 || el.offsetHeight < 43.5).map(label),
        clipped: [...scope.querySelectorAll("button, label, h2, h3")].filter(visible).filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth && getComputedStyle(el).display !== "inline").map(label),
        // Ряд разделов в базе материалов листается пальцем вбок, поэтому его кнопки могут быть за краем.
        outside: targets.filter((el) => !el.closest(".studio--materials .chips")).filter((el) => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(label),
      };
    });
    assert.deepEqual(report, { covered: [], overflow: 0, sideways: [], small: [], clipped: [], outside: [] }, `${width}×${height}, ${name}`);
    await page.context().close();
  }, states));

test("нет горизонтальной прокрутки, обрезанных и мелких элементов на любой ширине", () => inspect(SIZES, STATES));
test("окна и панели помещаются на узких, низких и широких экранах", () =>
  inspect([[280, 653], [320, 568], [667, 375], [1440, 900]], DIALOGS));
