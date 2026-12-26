/** Отчёты по проекту: ведомости, проверка, материалы, перепланировка. */
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { fmt, millimetres } from "../../core/utils.js";
import { NORMS } from "../../data/budget-options.js";
import { estimate } from "../../services/estimate.js";
import { doorLeaf, hasLeaf, isSwinging, openingName } from "../../services/openings.js";
import { normsOf } from "../../services/quantities.js";
import { renovationReport } from "../../services/renovation.js";
import { pointSchedule } from "../../services/utilities.js";
import { act, number, read, table } from "./form-parts.js";

export const scheduleDialog = (openings) => ({
  title: "Ведомость дверей и окон",
  action: "Закрыть",
  wide: true,
  body: openings.length ? html`
    ${table("Таблица проёмов", ["№", "Тип", "Центр", "Проём", "Полотно", "Петли", "Источник"], openings.map((o, i) => [
      i + 1, openingName(o), `${{ h: "X ", v: "Y ", s: "" }[o.axis]}${fmt(o.at)} м`, `${millimetres(o.width)} мм`,
      hasLeaf(o) ? `${millimetres(doorLeaf(o))} мм` : "—", hingeName(o), o.confidence === "measured" ? "обмер" : "эскиз",
    ]))}
    <p>Ширина проёма отличается от ширины полотна. Статус «обмер» — отметка пользователя, а не независимая проверка.</p>`
    : html`<p>В проекте пока нет дверей и окон.</p>`,
});
const hingeName = (o) => {
  if (!isSwinging(o) || o.style === "double") return "—";
  return o.axis === "v" ? (o.hinge === "end" ? "снизу" : "сверху") : o.hinge === "end" ? "справа" : "слева";
};

export const pointsDialog = (data) => {
  const { rows, counts } = pointSchedule(data);
  return {
    title: "Электрика и сантехника",
    action: "Закрыть",
    wide: true,
    body: html`
      ${table("Количество точек", ["Точка", "Количество"], counts.map(([name, n]) => [name, `${n} шт.`]))}
      ${table("Точки по помещениям", ["№", "Точка", "Помещение", "Высота", "Заметка"], rows.map((r) => [r.number, r.name, r.room, `${fmt(r.height)} м`, r.note || "—"]))}
      <p>Это пожелания для мастера, а не проект: нагрузки, сечения и трассы здесь не считаются.</p>`,
  };
};

/** @param onSelect (id, kind) — выделяет место замечания */
export const diagnosticsDialog = (errors, comfort, passage, onSelect) => ({
  title: errors.length + comfort.length ? `Замечания: ${errors.length + comfort.length}` : "Замечаний нет",
  action: "Закрыть",
  onAct: ({ id, act: kind }) => onSelect(id, kind),
  body: html`
    <h3>Геометрия</h3>
    ${errors.length ? html`<ul>${errors.map((f) => html`<li><strong>${f.severity}:</strong> ${f.text}</li>`)}</ul>` : html`<p>Пересечений не найдено.</p>`}
    <h3>Удобство</h3>
    ${comfort.length ? html`<div class="findings">${comfort.map((f) => html`<button type="button" class="row" data-act="${f.kind ?? "object"}" data-id="${f.id}">
      <span class="row__text">${f.text}</span><span class="row__action">${icon("chevron")}</span></button>`)}</div>` : html`<p>Места для пользования мебелью и проходов хватает.</p>`}
    <p class="hint">Проход проверен для ширины ${Math.round(passage * 100)} см, её можно сменить на вкладке «Слои». Там же включается слой «Место для пользования».
      Величины — распространённые рекомендации, а не строительные нормы. Безопасность перепланировки, нагрузки и сети требуют отдельной проверки.</p>`,
});

const OPTIONS = [
  ["paintLayers", "Слоёв краски", 1], ["paintRate", "Расход краски, л/м²", 0.01], ["rollWidth", "Ширина рулона, м", 0.01],
  ["rollLength", "Длина рулона, м", 0.01], ["plinthLength", "Длина плинтуса, м", 0.1],
];
/** @param actions {{csv(result), setNorms(norms)}} нормы общие со сметой */
export const estimateDialog = (data, actions) => {
  const norms = normsOf(data.budget);
  let result = estimate(data, norms);
  const show = () => render($("estimateResult"), estimateResult(result));
  return {
    title: "Расчёт материалов",
    action: "Закрыть",
    wide: true,
    onChange: () => {
      const options = Object.fromEntries(OPTIONS.map(([key, label]) => [key, read(key, label)]));
      for (const [key, label] of OPTIONS) {
        const [, , , min, max] = NORMS[key];
        if (options[key] < min || options[key] > max) throw Error(`«${label}» — от ${min} до ${max}`);
      }
      actions.setNorms(options);
      result = estimate(data, options);
      show();
    },
    onAct: () => actions.csv(result),
    onReady: show,
    body: html`<div id="estimateResult"></div>
      <h3>Нормы расхода</h3>
      <div class="field-pair">${OPTIONS.map(([key, label, step]) => number(key, label, norms[key], { min: 0, step }))}</div>
      ${act("csv", "download", "Скачать расчёт CSV")}
      <p class="hint">Площади считаются между стенами, проёмы вычтены, балкон не входит. Запас — обычный для материала: для диагональной укладки и крупного рисунка нужен больше. Точную норму берите с упаковки.</p>`,
  };
};
const estimateResult = ({ rooms, totals }) => html`
  <h3>Закупить</h3>
  ${table("Материалы", ["Материал", "Нужно", "Запас", "С запасом", "Это"], totals.map((r) => [r.name, `${fmt(r.net, 1)} ${r.unit}`, r.waste ? `${r.waste} %` : "—", `${fmt(r.gross, 1)} ${r.unit}`, r.pieces ?? "—"]))}
  <h3>По помещениям</h3>
  ${table("Помещения", ["Помещение", "Пол", "Стены", "Плинтус"], rooms.map((r) => [r.name, `${fmt(r.floorArea, 1)} м²`, `${fmt(r.wallArea, 1)} м²`, `${fmt(r.plinth, 1)} м`]))}`;

export const renovationDialog = (data, actions) => {
  const report = renovationReport(data);
  const walls = (rows) => table("Стены", ["Длина", "Площадь", "Объём", "Материал", "Несущая"], rows.map((w) => [
    `${fmt(w.length)} м`, `${fmt(w.area, 1)} м²`, `${fmt(w.volume)} м³`, w.material || "не указан", { yes: "да", no: "нет" }[w.bearing] ?? "не указано"]));
  const openings = (rows) => table("Проёмы", ["Проём", "Размер"], rows.map((o) => [o.name, `${millimetres(o.width)} × ${millimetres(o.height)} мм`]));
  const section = (title, rows, view) => rows.length > 0 && html`<h3>${title}</h3>${view(rows)}`;
  return {
    title: "Ведомость перепланировки",
    action: "Закрыть",
    wide: true,
    onAct: ({ act: phase }) => actions.setPhase(phase),
    body: html`
      ${report.empty ? html`<p>Изменений пока нет. Выберите стену или проём и укажите в свойствах «Снести», «Возвести», «Прорезать» или «Заложить». Новую перегородку чертит инструмент «Стена».</p>` : html`
        <p>Площадь пола между стенами: было ${fmt(report.before)} м², станет ${fmt(report.after)} м².</p>
        ${section("Снести", report.demolish, walls)}${section("Возвести", report.build, walls)}
        ${section("Прорезать проёмы", report.cut, openings)}${section("Заложить проёмы", report.close, openings)}`}
      ${report.warnings.map((text) => html`<p class="notice notice--warning">${icon("warning")}<span>${text}</span></p>`)}
      <h3>Показать на плане</h3>
      <div class="button-row">${act("before", "", "Было")}${act("plan", "", "Изменения")}${act("after", "", "Стало")}</div>
      <p class="hint">Перепланировку согласуют до начала работ: ЖК РФ, статьи 25, 26 и 29. Объёмы предварительные и не заменяют проект.</p>`,
  };
};
