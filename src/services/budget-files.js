/** Смета для таблиц: строки, итоги и закупка в одном CSV. */
import { round } from "../core/utils.js";
import { KINDS, LINE_STATUSES, SECTION_MAP } from "../data/budget-options.js";
import { SOURCES } from "../data/prices.js";
import { guideOf, isMissing, paidOf, purchases } from "./cost.js";
import { csv } from "./schedule.js";

const number = (value, digits = 2) => (value === null || value === undefined ? "" : String(round(value, digits)).replace(".", ","));
const STATUSES = new Map(LINE_STATUSES);
const origin = (line) => {
  if (line.source !== "guide") return line.source ? "своя" : "нет данных";
  return `ориентир: ${guideOf(line).sources.map((id) => SOURCES[id][1]).join(" ")}`;
};

export function budgetCsv(cost, names) {
  const active = cost.lines.filter((l) => !l.off);
  return csv([
    ["ATELIER 8", "Предварительная смета, не оферта"],
    ["Раздел", "Помещение", "Позиция", "Где", "Вид", "Количество", "Единица", "Цена", "Сумма", "Источник цены", "Состояние", "Оплачено", "Ссылка", "Заметка"],
    ...active.map((l) => [
      SECTION_MAP.get(l.section).name, names.get(l.room) ?? "Вся квартира", l.name, l.place, KINDS[l.kind], number(l.qty), l.unit, l.total === undefined ? number(l.price) : "", isMissing(l) ? "нет цены" : number(l.sum),
      l.total === undefined ? origin(l) : "сумма за строку", STATUSES.get(l.status), number(paidOf(l)), [l.entry?.link ?? l.rate?.link, ...(l.entry?.links ?? []).map((x) => x.url)].filter(Boolean).join(" "),
        [l.entry?.note ?? l.rate?.note, l.entry?.memo].filter(Boolean).join("; "),
    ]),
    [],
    ["Сумма строк", number(cost.sum)], [`Резерв ${number(cost.budget.reserve)} %`, number(cost.reserve)], ["Итого", number(cost.total)], ["Оплачено", number(cost.paid)], ["Осталось", number(cost.left)],
    ...(cost.rest === null ? [] : [["Лимит", number(cost.budget.limit)], ["Свободно", number(cost.rest)]]), ["Строк без цены", cost.missing],
    [],
    ["Закупка", "Вид", "Нужно", "Купить с запасом", "Единица", "Упаковок", "Сумма"],
    ...purchases(cost).map((p) => [p.name, KINDS[p.kind], number(p.net), number(p.buy), p.unit, p.packs || "", p.sum === null ? "нет цены" : number(p.sum)]),
  ]);
}
