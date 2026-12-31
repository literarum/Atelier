/** Библиотека проектов, варианты, сравнение, версии и ссылка. */
import { $ } from "../../core/dom.js";
import { html, icon } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { TEMPLATES } from "../../data/templates.js";
import { costOf } from "../../services/cost.js";
import { newObject } from "../../services/editing.js";
import { checkComfort } from "../../services/ergonomics.js";
import { clearFloor } from "../../services/walls.js";
import { indoorArea } from "../../services/zones.js";
import { money } from "../budget/cost-parts.js";
import { drawThumbnail } from "../plan/thumbnail.js";
import { act, check, formatDate, table, text } from "./form-parts.js";

const thumbnail = (id) => html`<canvas class="thumbnail" data-project="${id}" aria-hidden="true"></canvas>`;
const drawAll = (projects, palette) => {
  for (const canvas of $("dialogBody").querySelectorAll("canvas[data-project]")) {
    const project = projects.get(canvas.dataset.project);
    if (project) drawThumbnail(canvas, project, palette);
  }
};
const title = (project) => project.meta.title || "Без названия";

/**
 * @param shelf {{id, project, at, group}[]} остальные проекты, свежие первыми
 * @param actions {{open(id), copy(id), variant(), remove(id), create(), compare(id)}}
 */
export function projectsDialog(current, shelf, palette, actions) {
  const projects = new Map([[current.meta.id, current], ...shelf.map((e) => [e.id, e.project])]);
  const isVariant = (entry) => entry.group && entry.group === current.meta.group;
  return {
    title: "Мои проекты",
    action: "Закрыть",
    wide: true,
    onReady: () => drawAll(projects, palette),
    onAct: ({ act: name, id }) => actions[name](id),
    body: html`
      <section class="project-card project-card--current">${thumbnail(current.meta.id)}
        <div><strong>${title(current)}</strong><p>Открыт сейчас · ${fmt(indoorArea(current.rooms), 1)} м²</p>
        <div class="button-row">${act("variant", "copy", "Создать вариант")}${act("create", "plus", "Новый проект")}</div></div></section>
      ${shelf.length > 0 && html`<h3>Другие проекты</h3>`}
      ${shelf.map((entry) => html`<section class="project-card">${thumbnail(entry.id)}
        <div><strong>${entry.project ? title(entry.project) : entry.title}</strong>
          <p>${isVariant(entry) ? "Вариант открытого проекта · " : ""}${entry.at ? formatDate(entry.at) : ""}${entry.project ? ` · ${fmt(indoorArea(entry.project.rooms), 1)} м²` : " · не читается"}</p>
          <div class="button-row">${act("open", "", "Открыть", { id: entry.id, disabled: !entry.project })}
            ${act("compare", "", "Сравнить", { id: entry.id, disabled: !entry.project })}
            ${act("remove", "trash", "Удалить", { id: entry.id, modifier: "btn--danger-quiet" })}</div></div></section>`)}
      <p class="hint">Вариант — копия открытого проекта: меняйте расстановку, не теряя прежнюю, а потом сравните. Проекты хранятся в этом браузере.</p>`,
  };
}

export const templatesDialog = (palette, kept, onCreate, onFile) => {
  const projects = new Map(TEMPLATES.map((t) => [t.id, t.create(newObject)]));
  return {
    title: "Новый проект",
    action: "Отмена",
    wide: true,
    onReady: () => drawAll(projects, palette),
    onAct: ({ act: name, id }) => (name === "file" ? onFile() : onCreate(projects.get(id))),
    body: html`<p>${kept && "Открытый проект останется в списке «Мои проекты». "}Заготовки условные: это не планы конкретных серий домов.</p>
      <div class="templates">${TEMPLATES.map((t) => html`<button type="button" class="template" data-act="create" data-id="${t.id}">
        ${t.id === "blank" ? html`<span class="thumbnail thumbnail--blank">${icon("plus")}</span>` : thumbnail(t.id)}<strong>${t.name}</strong><span>${t.note}</span></button>`)}
        <button type="button" class="template" data-act="file"><span class="thumbnail thumbnail--blank">${icon("download")}</span><strong>Из файла</strong><span>Проект JSON или скан квартиры</span></button></div>`,
  };
};

export function compareDialog(a, b, palette) {
  const projects = new Map([["a", a], ["b", b]]);
  const rows = [
    ["Площадь помещений", (p) => `${fmt(indoorArea(p.rooms))} м²`], ["Между стенами", (p) => `${fmt(clearFloor(p))} м²`],
    ["Помещений", (p) => p.rooms.filter((r) => r.label !== false).length], ["Предметов", (p) => p.objects.length],
    ["Дверей и окон", (p) => p.openings.length], ["Перегородок", (p) => p.walls.filter((w) => w.free).length],
    ["Замечаний по удобству", (p) => checkComfort(p).length], ["Смета с резервом", (p) => money(costOf(p).total)], ["Строк без цены", (p) => costOf(p).missing],
  ];
  return {
    title: "Сравнение",
    action: "Закрыть",
    wide: true,
    onReady: () => drawAll(projects, palette),
    body: html`<div class="compare">${[...projects].map(([id, p]) => html`<figure>${thumbnail(id)}<figcaption>${title(p)}</figcaption></figure>`)}</div>
      ${table("Сравнение проектов", ["", title(a), title(b)], rows.map(([name, value]) => [name, value(a), value(b)]))}`,
  };
}

export const versionsDialog = (list, persistent, actions) => ({
  title: "История версий",
  action: "Закрыть",
  onAct: ({ act: name, id }) => actions[name](id),
  body: html`
    <p>Снимок делается не чаще раза в пять минут, пока вы работаете. Хранятся последние двадцать и по одному за каждый из прошлых тридцати дней.</p>
    ${!persistent && html`<p class="notice notice--warning">Этот браузер не разрешил хранить историю: она пропадёт при закрытии страницы.</p>`}
    ${act("capture", "plus", "Сохранить версию сейчас")}
    ${list.length ? html`<ul class="versions">${list.map((v) => html`<li><span>${formatDate(v.at)}</span>${act("restore", "", "Вернуть", { id: v.key })}</li>`)}</ul>` : html`<p class="empty">Версий пока нет.</p>`}`,
});

/** @param actions {{copy(), budget(include)}} */
export const shareDialog = ({ link, long, hasUnderlay, hasBudget, budget }, actions) => ({
  title: "Ссылка на проект",
  action: "Закрыть",
  onAct: () => actions.copy(),
  onChange: (input) => input.id === "shareBudget" && actions.budget(input.checked),
  onReady: () => $("shareLink").select(),
  body: html`
    ${text("shareLink", "Ссылка", link, link.length)}
    ${act("copy", "copy", "Скопировать", { modifier: "btn--primary" })}
    <p>Проект целиком записан в саму ссылку, на сервер он не попадает. Кто откроет ссылку, получит свою копию: ваши дальнейшие правки в ней не появятся.</p>
    ${hasBudget && check("shareBudget", "Вместе со сметой: ценами, ссылками и оплатами", budget)}
    <p>Адрес и заметки в ссылку не включены.${hasUnderlay ? " Загруженный чертёж тоже: он слишком велик, передайте файл JSON." : ""}</p>
    ${long && html`<p class="notice notice--warning">Ссылка длинная (${link.length} знаков). Некоторые мессенджеры её обрежут — надёжнее отправить файл JSON.</p>`}`,
});
