/** Проверка раскладки: ничего не обрезано, не закрыто, не мельче 44 px и не вызывает прокрутки вбок. */
import assert from "node:assert/strict";
import { openStudio, pool } from "./helpers.js";
import { everyState, settle } from "./states.js";

const LIMIT = 90000;

/** Код внутри страницы Playwright ждёт без предела. С пределом виден экран, на котором страница перестала отвечать. */
async function limited(where, work) {
  let step = "открытие";
  let timer;
  const deadline = new Promise((_, reject) => (timer = setTimeout(() => reject(Error(`${where}: нет ответа, шаг «${step}»`)), LIMIT)));
  try {
    await Promise.race([work((next) => (step = next)), deadline]);
  } catch (error) {
    // Без места и шага по ожиданию самого браузера не понять, какое окно не открылось.
    if (/Timeout/.test(error.message)) throw new Error(`${where}, шаг «${step}»: ${error.message}`);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export const inspect = (env, sizes, states) =>
  pool(everyState(sizes, (width, height, name, prepare) => limited(`${width}×${height}, ${name}`, async (at) => {
    const page = await openStudio(env, { width, height, touch: width < 900 });
    // В мастерских всегда настоящий 3D-предпросмотр: без видеокарты он занимает процессор дольше обычного предела.
    page.setDefaultTimeout(LIMIT);
    at("подготовка");
    await prepare(page);
    at("анимации");
    await settle(page);
    at("измерение");
    const report = await page.evaluate(() => {
      const visible = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest(".visually-hidden");
      const label = (el) => `${el.tagName}#${el.id} ${el.textContent.trim().slice(0, 24)}`;
      const targets = [...document.querySelectorAll("button, input, select, textarea, .switch, .choice label")].filter(visible).filter((el) => !el.closest(".switch, .swatch--custom, .choice") || el.matches(".switch, .choice label"))
        // Флажок внутри подписи нажимается вместе с ней: считается вся строка.
        .map((el) => (/^(checkbox|radio)$/.test(el.type) && el.closest("label")) || el);
      const scope = document.querySelector("dialog[open]") ?? document;
      // Прилипшая к низу строка кнопок непрозрачна: текст под ней прокручивается, а не налезает.
      const pinned = (el) => { for (let e = el; e && e !== scope; e = e.parentElement) if (getComputedStyle(e).position === "sticky") return true; return false; };
      // Буквы под чужой кнопкой: содержимое ничего не обрезает, но прочитать его нельзя.
      const covered = [...scope.querySelectorAll(".budget, .panel__scroll, .dialog__body")].filter(visible).flatMap((area) => {
        const controls = [...area.querySelectorAll("button, input, select")].filter(visible).map((el) => [el, el.getBoundingClientRect()]);
        return [...area.querySelectorAll("h1, h2, h3, p, dt, dd, strong")].filter(visible).filter((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          // Многоточие прячет хвост строки: видна только часть внутри самого элемента.
          const edge = getComputedStyle(el).overflowX === "visible" ? Infinity : el.getBoundingClientRect().right;
          return [...range.getClientRects()].some((a) => controls.some(([owner, b]) =>
            !owner.contains(el) && !el.contains(owner) && !pinned(owner) && Math.min(a.right, b.right, edge) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3));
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
    at("закрытие");
    await page.context().close();
  }), states));
