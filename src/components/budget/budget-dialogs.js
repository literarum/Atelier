/** Окна сметы: подробности строки, своя строка и настройки расчёта. */
import { $ } from "../../core/dom.js";
import { html, icon } from "../../core/html.js";
import { finite } from "../../core/utils.js";
import { BUDGET_LIMITS, KINDS, LEVELS, LINE_STATUSES, NORMS, PREPARATION, SECTIONS, UNITS } from "../../data/budget-options.js";
import { PRICES_DATE, SOURCES } from "../../data/prices.js";
import { linkTitle, linkValid, parseLinks, writeLinks } from "../../services/budget-edit.js";
import { familyOf, guideOf } from "../../services/cost.js";
import { act, check, number, select, text } from "../dialogs/form-parts.js";
import { money, quantity, sourceName } from "./cost-parts.js";

/** Необязательное число: пустое поле — «как было рассчитано». */
function optional(id, label, max = BUDGET_LIMITS.price) {
  const input = $(id);
  if (!input || (!input.value.trim() && !input.validity.badInput)) return undefined;
  const value = Number(input.value.replace(",", "."));
  if (!finite(value) || value < 0 || value > max || input.validity.badInput) throw Error(`Проверьте поле «${label}»`);
  return value;
}
function readLink() {
  const raw = $("cost-link").value.trim();
  if (!raw) return undefined;
  const link = /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  if (!linkValid(link)) throw Error("Ссылка должна вести на сайт: https://…");
  return link;
}
const amount = (id, label, value, placeholder = "") => number(id, label, value ?? "", { min: 0, step: "any", placeholder });

export const scopeOf = (line) => (line.total !== undefined ? "total" : { line: "line", family: "family" }[line.source] ?? "article");
const scopes = (line, count) => [
  ...(line.extra ? [] : [["article", count > 1 ? `Все такие же позиции (${count})` : "Эта позиция"]]),
  ...(familyOf(line.article) ? [["family", "Вся коллекция, любой оттенок"]] : []), ["line", "Только эта строка"], ["total", "Сумма за всю строку"],
];

function guideNote(line) {
  const guide = guideOf(line);
  if (!guide) return html`<p class="notice">${icon("info")}<span>Нет данных для надёжного ориентира. Впишите цену из магазина или от мастера.</span></p>`;
  const [low, , high] = guide.values;
  return html`<div class="notice">${icon("info")}<p>Ориентир, ${PRICES_DATE}: ${low === high ? money(low) : `${money(low)} – ${money(high)}`} за ${line.unit}${guide.note && ` Уточнение: ${guide.note}.`}
    <br>Источник: ${guide.sources.map((id, i) => html`${i > 0 && "; "}<a href="${SOURCES[id][1]}" target="_blank" rel="noopener noreferrer">${SOURCES[id][0]}</a>`)}</p></div>`;
}

/**
 * @param line строка сметы @param o {{count, place, canShow}} count — сколько строк с той же позицией
 * @param actions {{save(patch), show(), remove()}}
 */
export function lineDialog(line, { count, place, canShow }, actions) {
  return {
    title: line.name,
    action: "Сохранить",
    onAct: ({ act: name }) => actions[name](),
    onConfirm: () => actions.save(line.orphan ? { paid: optional("cost-paid", "Оплачено") } : readLine()),
    body: html`<p>${[KINDS[line.kind], place, line.place].filter(Boolean).join(" · ")}</p>
      ${line.orphan ? orphanFields(line) : lineFields(line, count)}
      <div class="button-row">${openLink(line)}${canShow && act("show", "view-top", "Показать на плане")}
        ${line.extra && act("edit", "edit", "Изменить строку")}${line.extra && act("remove", "trash", "Удалить строку", { modifier: "btn--danger-quiet" })}</div>`,
  };
}
const orphanFields = (line) => html`<p class="notice">${icon("info")}<span>Элемента на плане больше нет, но за него заплачено. Очистите сумму, чтобы убрать строку из сметы.</span></p>
  ${amount("cost-paid", "Оплачено, ₽", line.sum)}`;

/** К чему сейчас относится цена, сама цена и запись, из которой берутся ссылка с заметкой. */
function knownOf(line) {
  const initial = line.extra ? (line.total !== undefined ? "total" : "line") : scopeOf(line);
  const known = ["article", "family"].includes(initial) ? line.rate : line.entry;
  const say = (key) => [known, line.entry, line.rate].find((record) => record?.[key] !== undefined && record[key] !== null)?.[key] ?? "";
  return { initial, own: line.total ?? (line.source && line.source !== "guide" ? line.price : ""), link: say("link"), note: say("note") };
}
function lineFields(line, count) {
  const { initial, own, link, note } = knownOf(line);
  const { entry = {} } = line;
  return html`
    <div class="field-pair">${amount("cost-price", `Цена, ₽ за ${line.unit}`, own, line.source === "guide" ? `ориентир ${line.price}` : "нет цены")}
      ${select("cost-scope", "К чему относится цена", scopes(line, count), initial)}</div>
    ${!line.extra && guideNote(line)}
    <div class="field-pair">${select("cost-status", "Состояние", LINE_STATUSES, line.status)}${amount("cost-paid", "Оплачено, ₽", entry.paid, "0")}</div>
    <div class="field-pair">${amount("cost-qty", `Количество, ${line.unit}`, entry.qty, quantity(line.computed, "").trim())}
      ${line.pack && line.pack !== 1 && amount("cost-pack", `В упаковке, ${line.unit}`, line.rate?.pack, String(line.pack))}</div>
    ${text("cost-link", "Ссылка на товар или мастера", link, BUDGET_LIMITS.link, "https://")}
    ${text("cost-note", "Заметка", note, BUDGET_LIMITS.text, "Артикул, оттенок, срок")}
    <div class="field"><label for="cost-memo">Заметки только к этой строке</label>
      <textarea id="cost-memo" rows="3" maxlength="${BUDGET_LIMITS.memo}" placeholder="Что уточнить, с кем договорились">${entry.memo ?? ""}</textarea></div>
    <div class="field"><label for="cost-links">Другие ссылки, по одной в строке</label>
      <textarea id="cost-links" rows="3" spellcheck="false" placeholder="Магазин https://…">${writeLinks(entry.links)}</textarea></div>
    <p class="hint">Сейчас: ${sourceName(line)}. Пустое поле возвращает расчётное значение. «Оплачено» закрепляет сумму: новая цена её уже не изменит.</p>`;
}
const readLine = () => ({
  status: $("cost-status").value, paid: optional("cost-paid", "Оплачено"), scope: $("cost-scope").value, price: optional("cost-price", "Цена"), link: readLink(),
  note: $("cost-note").value.trim() || undefined, memo: $("cost-memo").value.trim() || undefined, links: parseLinks($("cost-links").value),
  qty: optional("cost-qty", "Количество", BUDGET_LIMITS.qty) || undefined, ...($("cost-pack") && { pack: optional("cost-pack", "В упаковке", BUDGET_LIMITS.qty) || undefined }),
});
const openLink = (line) => {
  const link = line.entry?.link ?? line.rate?.link;
  return html`${linkList(line)}${link && html`<a class="btn" href="${link}" target="_blank" rel="noopener noreferrer">${icon("share")}<span>Открыть ссылку</span></a>`}`;
};
const linkList = (line) => (line.entry?.links ?? []).map((l) => html`<a class="btn" href="${l.url}" target="_blank" rel="noopener noreferrer">${icon("share")}<span>${linkTitle(l)}</span></a>`);

/** @param extra прежняя строка или null @param rooms [[ключ помещения, название]] */
export const extraDialog = (extra, rooms, onSave) => ({
  title: extra ? "Своя строка" : "Новая строка",
  action: extra ? "Сохранить" : "Добавить",
  onConfirm: () => {
    const name = $("extra-name").value.trim();
    if (!name) return "Напишите, что посчитать";
    const qty = optional("extra-qty", "Количество", BUDGET_LIMITS.qty);
    if (!qty) return "Количество должно быть больше нуля";
    return onSave({ name, section: $("extra-section").value, room: $("extra-room").value, kind: $("extra-kind").value, qty, unit: $("extra-unit").value }, extra ? undefined : optional("extra-price", "Цена"));
  },
  body: html`<p>Доставка, проект, инструменты, подъём, пошив — всё, чего нет на плане.</p>
    ${text("extra-name", "Название", extra?.name ?? "", BUDGET_LIMITS.text, "Например, доставка мебели")}
    <div class="field-pair">${select("extra-section", "Раздел", SECTIONS, extra?.section ?? "other")}${select("extra-kind", "Вид", Object.entries(KINDS), extra?.kind ?? "goods")}</div>
    ${select("extra-room", "Помещение", [["", "Вся квартира"], ...rooms], extra?.room ?? "")}
    <div class="field-pair">${amount("extra-qty", "Количество", extra?.qty ?? 1)}${select("extra-unit", "Единица", UNITS.map((u) => [u, u]), extra?.unit ?? "шт.")}
      ${!extra && amount("extra-price", "Цена за единицу, ₽", "")}</div>`,
});

export const settingsDialog = (budget, norms, onSave) => ({
  title: "Настройки сметы",
  action: "Сохранить",
  wide: true,
  onConfirm: () => {
    const reserve = optional("budget-reserve", "Резерв", 100) ?? 0;
    const adjust = Number($("budget-adjust").value.replace(",", ".") || 0);
    if (!finite(adjust) || adjust < -90 || adjust > 500) return "Поправка — от −90 до 500 %";
    const chosen = {};
    for (const [key, [usual, label, , min, max]] of Object.entries(NORMS)) {
      const value = optional(`norm-${key}`, label, max) ?? usual;
      if (value < min) return `«${label}» — от ${min} до ${max}`;
      if (value !== usual) chosen[key] = value;
    }
    return onSave({
      limit: optional("budget-limit", "Лимит"), level: $("budget-level").value, reserve, adjust, works: $("budget-works").checked, guide: $("budget-guide").checked, norms: chosen,
      prepare: PREPARATION.map(([key]) => key).filter((key) => $(`prepare-${key}`).checked), off: SECTIONS.map(([key]) => key).filter((key) => !$(`section-${key}`).checked),
    });
  },
  body: html`<h3>Бюджет</h3>
    <div class="field-pair">${amount("budget-limit", "Лимит на всё, ₽", budget.limit, "не задан")}${amount("budget-reserve", "Резерв, %", budget.reserve)}</div>
    <h3>Ориентиры</h3>
    ${check("budget-guide", "Подставлять ориентиры, где нет своей цены", budget.guide)}
    <div class="field-pair">${select("budget-level", "Уровень цен", LEVELS, budget.level)}${number("budget-adjust", "Поправка к ориентирам, %", budget.adjust, { min: -90, step: 1 })}</div>
    <p class="hint">Уровни — нижняя, средняя и верхняя граница найденных прайсов. Поправка нужна, если цены у вас выше или ниже. Своих цен она не меняет.</p>
    <h3>Что считать</h3>
    ${check("budget-works", "Работы мастеров", budget.works)}
    ${PREPARATION.map(([key, name]) => check(`prepare-${key}`, name, budget.prepare?.includes(key)))}
    <h3>Разделы</h3><div class="budget-sections">${SECTIONS.map(([key, name]) => check(`section-${key}`, name, !budget.off?.includes(key)))}</div>
    <h3>Нормы расхода</h3><div class="field-pair">${Object.entries(NORMS).map(([key, [, label, step, min]]) => number(`norm-${key}`, label, norms[key], { min, step }))}</div>
    <p class="hint">Нормы одни для сметы и для окна «Расчёт материалов». Точные значения — на упаковке.</p>`,
});
