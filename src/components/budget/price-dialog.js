/** Окно «Прайс»: поиск по всей базе, своя цена каждой статьи, массовые правки и обмен с таблицами. */
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { fmt, plural } from "../../core/utils.js";
import { PRICE_GROUPS } from "../../data/price-names.js";
import { linkValid } from "../../services/budget-edit.js";
import { parsePrice } from "../../services/price-list.js";
import { matcher } from "../../services/search.js";
import { act, check, select, text } from "../dialogs/form-parts.js";
import { money, quantity } from "./cost-parts.js";

const PAGE = 60;
const SCOPES = [["used", "В этом проекте"], ["missing", "В проекте без цены"], ["own", "С моей ценой"], ["all", "Вся база"]];
const GROUP_NAMES = new Map(PRICE_GROUPS);
const items = (n) => `${fmt(n, 0)} ${plural(n, ["позиция", "позиции", "позиций"])}`;

const done = (line) => ({ text: line, undo: true });
/** Что делают кнопки окна. */
function priceActions({ o, state, shown, draw, attempt, refresh }) {
  return {
    more: () => {
      state.limit += PAGE;
      draw();
    },
    open: ({ id }) => {
      state.open = state.open === id ? "" : id;
      draw();
    },
    fill: () => attempt(() => done(`Цены поставлены: ${items(o.fill(shown()))}. Они больше не зависят от ориентиров.`)),
    scale: () => attempt(() => {
      const percent = Number($("price-percent").value.replace(",", "."));
      if (!Number.isFinite(percent) || percent <= -100 || percent > 1000) throw Error("Изменение — от −99 до 1000 %");
      state.percent = percent;
      return done(`Изменено на ${percent} %: ${items(o.scale(shown(), percent))}`);
    }),
    clear: () => attempt(() => {
      const own = shown().filter((r) => r.price !== null);
      o.clear(own);
      return done(`Своя цена убрана: ${items(own.length)}`);
    }),
    zero: () => attempt(() => {
      o.zero();
      $("price-guide").checked = false;
      return done("Все цены убраны, ориентиры выключены. Заполняйте прайс с чистого листа.");
    }),
    saveMine: () => attempt(() => {
      if (!o.saveMine()) throw Error("Браузер не дал сохранить прайс");
      return { text: "Прайс сохранён в этом браузере. Его можно подставить в любой проект." };
    }),
    loadMine: () => attempt(() => (o.hasMine() ? done(`Мой прайс подставлен: ${items(o.loadMine())}`) : { text: "Сохранённого прайса пока нет", bad: true })),
    exportCsv: () => attempt(() => {
      o.exportCsv(shown());
      return { text: `Скачано: ${items(shown().length)}. Заполните столбец «Цена» в таблице и загрузите файл обратно.` };
    }),
    importCsv: () => $("priceFile").click(),
    undo: () => {
      o.undo();
      refresh({ text: "Отменено" });
    },
  };
}

/**
 * @param o {{rows(), budget(), hasMine(), setPrice(article, price), setGuide(on), fill(rows), scale(rows, percent), clear(rows), zero(),
 *   details(article, patch), saveMine(), loadMine(), exportCsv(rows), importCsv(file), undo()}} каждое изменение — отдельный шаг истории
 */
export function priceDialog(o) {
  const state = { scope: "used", group: "", query: "", limit: PAGE, open: "", message: null, percent: 10 };
  let rows = o.rows();
  if (!rows.some((r) => r.used)) state.scope = "all";
  const shown = () => {
    const match = matcher(state.query);
    return rows.filter((r) => (!state.group || r.group === state.group) && (!match || match(`${r.name} ${r.sub} ${GROUP_NAMES.get(r.group)}`)) &&
      ({ all: true, used: r.used, own: r.price !== null, missing: r.used && r.price === null && (r.now ?? null) === null })[state.scope]);
  };
  const refresh = (message = null) => {
    state.message = message;
    rows = o.rows();
    draw();
  };
  const draw = () => {
    render($("priceTable"), list(shown(), state));
    // Кнопки внизу окна, а ответ на них — над списком.
    if (state.message) $("priceTable").firstElementChild.scrollIntoView({ block: "nearest" });
  };
  const attempt = async (run) => {
    try {
      refresh(await run());
    } catch (error) {
      state.message = { text: error.message, bad: true };
      draw();
    }
  };
  const actions = priceActions({ o, state, shown, draw, attempt, refresh });
  return {
    title: "Прайс", action: "Готово", wide: true,
    body: html`
      <p>Цена работает во всех строках сметы с этой позицией. Можно писать действие: <b>1290/1,98</b> — цена пачки, делённая на её площадь.</p>
      <div class="price-filters">${text("price-query", "Поиск", "", 80, "Ламинат, розетка, диван…")}${select("price-scope", "Показать", SCOPES, state.scope)}
        ${select("price-group", "Группа", [["", "Все группы"], ...PRICE_GROUPS], "")}</div>
      ${check("price-guide", "Подставлять ориентиры, где нет моей цены", o.budget().guide)}
      <div id="priceTable">${list(shown(), state)}</div>
      <input type="file" id="priceFile" accept=".csv,text/csv,.txt" aria-label="Файл прайса" hidden>
      <h3>С показанными позициями</h3>
      <div class="button-row">${act("fill", "check", "Поставить ориентиры как мои цены")}${act("clear", "trash", "Убрать мои цены")}</div>
      <div class="price-scale"><label for="price-percent">Изменить мои цены на, %</label><input id="price-percent" type="number" step="any" value="${state.percent}">${act("scale", "", "Применить")}</div>
      <h3>Весь прайс</h3>
      <div class="button-row">${act("exportCsv", "upload", "Скачать таблицу")}${act("importCsv", "download", "Загрузить таблицу")}${act("saveMine", "heart", "Сохранить как мой прайс")}
        ${act("loadMine", "folder", "Подставить мой прайс")}${act("zero", "file", "Начать с нуля")}</div>
      <p class="hint">«Начать с нуля» убирает все цены и выключает ориентиры. Ссылки, заметки, количества и отметки об оплате остаются.</p>`,
    onAct: (data) => actions[data.act]?.(data),
    onInput: (input) => {
      if (input.id !== "price-query") return;
      Object.assign(state, { query: input.value, limit: PAGE, message: null });
      draw();
    },
    onChange: (input) => {
      const { price, field } = input.dataset;
      if (input.id === "price-scope" || input.id === "price-group") {
        Object.assign(state, { [input.id.slice(6)]: input.value, limit: PAGE, message: null });
        draw();
      } else if (input.id === "price-guide") attempt(() => void o.setGuide(input.checked));
      else if (input.id === "priceFile" && input.files[0]) {
        const [file] = input.files;
        attempt(async () => {
          const { count, unknown } = await o.importCsv(file);
          const rest = unknown.length ? ` Не найдено: ${unknown.length} (${unknown.slice(0, 3).join(", ")}${unknown.length > 3 ? "…" : ""}).` : "";
          return done(`Загружено: ${items(count)}.${rest}`);
        });
        input.value = "";
      } else if (price) attempt(() => void o.setPrice(price, parsePrice(input.value)));
      else if (field) attempt(() => void o.details(state.open, detail(field, input.value.trim())));
    },
  };
}
function detail(field, value) {
  if (!value) return { [field]: undefined };
  if (field === "pack") return { pack: parsePrice(value) || undefined };
  if (field === "note") return { note: value };
  const link = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`;
  if (!linkValid(link)) throw Error("Ссылка должна вести на сайт: https://…");
  return { link };
}

function list(found, { limit, open, message }) {
  let group = "";
  return html`
    ${message && html`<p class="notice ${message.bad ? "notice--warning" : ""}" role="status"><span>${message.text}</span>${message.undo && act("undo", "undo", "Отменить", { modifier: "btn--small" })}</p>`}
    <p class="hint" role="status">Найдено: ${items(found.length)}</p>
    <ul class="price-list">${found.slice(0, limit).map((r) => {
      const heading = r.group !== group && html`<li class="price-list__group">${GROUP_NAMES.get(r.group) ?? "Другое"}</li>`;
      group = r.group;
      const from = r.now !== null && r.now !== undefined && r.price === null ? r.now : null;
      return html`${heading}<li class="price-row"><button type="button" class="price-row__name" data-act="open" data-id="${r.article}" aria-expanded="${String(open === r.article)}">
          <span>${r.name}</span><small>${[r.sub, r.used && `нужно ${quantity(r.qty, r.unit)}`, r.guide && `ориентир ${fmt(r.guide[0],
            0)}–${money(r.guide[2])}`].filter(Boolean).join(" · ") || "ориентира нет"}</small></button>
        <span class="price-row__price"><input type="text" inputmode="decimal" data-price="${r.article}" value="${r.price ?? ""}" placeholder="${from ?? "—"}" aria-label="Цена: ${r.name}">
          <small>₽/${r.unit || "ед."}</small></span>
        ${open === r.article && html`<div class="price-row__more">
          <div class="field"><label for="price-pack">В упаковке, ${r.unit}</label><input id="price-pack" type="text" inputmode="decimal" data-field="pack" value="${r.rate?.pack ?? ""}" placeholder="не важно"></div>
          <div class="field"><label for="price-link">Ссылка на товар</label><input id="price-link" type="url" data-field="link" value="${r.rate?.link ?? ""}" placeholder="https://"></div>
          <div class="field"><label for="price-note">Заметка</label><input id="price-note" type="text" maxlength="200" data-field="note" value="${r.rate?.note ?? ""}"></div>
          ${r.rate?.link && html`<a class="btn btn--small" href="${r.rate.link}" target="_blank" rel="noopener noreferrer">${icon("share")}<span>Открыть товар</span></a>`}</div>`}</li>`;
    })}</ul>
    ${found.length > limit && act("more", "", `Показать ещё ${Math.min(PAGE, found.length - limit)}`)}`;
}
