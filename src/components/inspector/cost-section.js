/** Стоимость выделенного: те же строки, что в смете. */
import { html, icon } from "../../core/html.js";
import { KINDS } from "../../data/budget-options.js";
import { costOf, linesFor, summary } from "../../services/cost.js";
import { furnish } from "../../services/furnish.js";
import { partsMode } from "../../services/quantities-items.js";
import { costStats, groupSum, missingText, money, perUnit, sourceName, sumText } from "../budget/cost-parts.js";
import { actionButton, selectField } from "./fields.js";

/** Столько строк видно в панели целиком; длинный список удобнее читать в смете. */
const SHORT = 4;
const KIND_NAMES = { material: "Материалы", goods: "Изделия", work: "Работы" };

const lineRow = (line) => html`<li><button type="button" class="row" data-action="costLine" data-key="${line.key}">
  <span class="row__text"><span class="row__title">${line.name}</span><span class="row__meta">${KINDS[line.kind].toLowerCase()} · ${perUnit(line)} · ${sourceName(line)}</span></span>
  <span class="row__sum">${sumText(line)}</span></button></li>`;

export function costSection(selection, item, data) {
  if (["annotation", "comment"].includes(selection.kind)) return null;
  const lines = linesFor(data, selection).filter((l) => !l.off);
  if (!lines.length) return null;
  const total = summary(lines);
  const short = selection.kind !== "room" && lines.length <= SHORT;
  const kinds = Object.entries(KIND_NAMES).map(([kind, name]) => [name, lines.filter((l) => l.kind === kind)]).filter(([, own]) => own.length);
  const cabinet = selection.kind === "object" && furnish(item).model[0] === "cabinet";
  return html`<section class="cost-section"><h3 class="label">Стоимость<span>${groupSum(total)}</span></h3>
    ${short ? html`<ul class="list">${lines.map(lineRow)}</ul>` : costStats(kinds.map(([name, own]) => [name, money(summary(own).sum)]), total)}
    ${cabinet && selectField("Как считать", "costMode", [["whole", "Готовое изделие"], ["parts", "По деталям"]], partsMode(item, data.budget) ? "parts" : "whole")}
    ${!short && actionButton("costSelection", "calculator", `Строки в смете: ${lines.length}`)}</section>`;
}

export function costOverview(data) {
  if (!data.rooms.length) return null;
  const { total, missing, reserve } = costOf(data);
  return html`<section class="cost-section"><h3 class="label">Смета<span>${money(total)}</span></h3>
    ${missing > 0 && html`<p class="notice notice--warning">${icon("warning")}<span>Итог неполный: ${missingText(missing)}.</span></p>`}
    ${reserve > 0 && html`<p class="hint">Вместе с резервом ${money(reserve)}.</p>`}
    ${actionButton("budget", "calculator", "Открыть смету")}</section>`;
}
