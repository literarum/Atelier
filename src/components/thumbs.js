/** Картинки каталога и материалов: нужная клетка общего листа. */
import { html, icon } from "../core/html.js";
import { COLUMNS, SHEETS } from "../data/thumbs.js";
import { itemIcon } from "../data/catalog.js";

const places = new Map();
for (const [file, { kind, ids }] of Object.entries(SHEETS)) {
  const rows = Math.ceil(ids.length / COLUMNS);
  ids.forEach((id, i) => {
    const x = (i % COLUMNS) / (COLUMNS - 1);
    const y = rows > 1 ? Math.floor(i / COLUMNS) / (rows - 1) : 0;
    places.set(`${kind}:${id}`, [file, `${(x * 100).toFixed(3)}% ${(y * 100).toFixed(3)}%`]);
  });
}
/** В автономной сборке листы встроены в страницу, поэтому адрес берётся из неё. */
let inline = null;
function address(file) {
  inline ??= JSON.parse(document.getElementById?.("thumbSheets")?.textContent ?? "{}");
  return inline[file] ?? new URL(`assets/thumbs/${file}.webp`, document.baseURI ?? "https://localhost/").href;
}

const thumb = (key, modifier) => {
  const place = places.get(key);
  return place && html`<span class="thumb ${modifier}" data-thumb="${address(place[0])}|${place[1]}" aria-hidden="true"></span>`;
};
/** Картинка предмета. У собранного в мастерской — снимок оттуда, у остальных «своих» — значок. */
export function itemThumb(item) {
  if (item.thumb) return html`<span class="thumb thumb--own" data-thumb="${item.thumb}|50% 50%" aria-hidden="true"></span>`;
  return thumb(`item:${item.type}`, "") ?? html`<span class="thumb thumb--icon" aria-hidden="true">${icon(itemIcon(item))}</span>`;
}
/** Образец материала; свой цвет показан уголком. */
export const surfaceThumb = (id, color) => html`${thumb(`surface:${id}`, "thumb--surface")}${color && html`<span class="thumb__tint" data-color="${color}"></span>`}`;
