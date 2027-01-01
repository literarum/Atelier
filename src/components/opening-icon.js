/** Маленькая схема двери, окна или блока: что именно встанет в стену, видно до нажатия. */
import { html } from "../core/html.js";
import { round } from "../core/utils.js";
import { kindOfStyle, sashesOf, usualOpening } from "../services/openings.js";
import { sectionsOf } from "../services/sections.js";

const [W, H] = [44, 34];
/** Высота комнаты в схеме: от неё зависит, где окажется низ окна. */
const ROOM = 2.6;
const K = (H - 4) / ROOM;
const X = (x) => round(W / 2 + x * K, 1);
const Y = (y) => round(H - 2 - y * K, 1);
const box = (a, b, low, high, name) => html`<rect class="${name}" x="${X(a)}" y="${Y(high)}" width="${round((b - a) * K, 1)}" height="${round((high - low) * K, 1)}"></rect>`;

/** Секции показаны так, как их видно из комнаты. */
function glazed(o) {
  const top = o.sill + o.height;
  const parts = o.sections ? sectionsOf(o) : sashesOf(o).map((open, i, { length }) => ({ open, foot: o.sill, low: 0, top: 0, from: -o.width / 2 + (i * o.width) / length,
    to: -o.width / 2 + ((i + 1) * o.width) / length }));
  return parts.map((s) => {
    const [a, b, m] = [X(s.from), X(s.to), Y((s.foot + top) / 2)];
    return html`${box(s.from, s.to, s.foot, top, "gz-glass")}${s.low > 0 && box(s.from, s.to, s.foot, s.foot + s.low, "gz-panel")}
      ${s.top > 0 && html`<path class="gz-open" d="M${a} ${Y(top - s.top)}H${b}"></path>`}
      ${s.open === "slide" && html`<path class="gz-open" d="M${a + 2} ${m}H${b - 2}M${b - 5} ${m - 3}l3 3l-3 3"></path>`}
      ${s.open.endsWith("left") && html`<path class="gz-open" d="M${a} ${Y(top)}L${b} ${m}L${a} ${Y(s.foot)}"></path>`}
      ${s.open.endsWith("right") && html`<path class="gz-open" d="M${b} ${Y(top)}L${a} ${m}L${b} ${Y(s.foot)}"></path>`}`;
  });
}
function plain(o) {
  const half = o.width / 2;
  const style = o.style ?? "swing";
  if (style === "round") return html`<path class="gz-open" d="M${X(-half)} ${Y(0)}V${Y(o.height - half)}A${round(half * K, 1)} ${round(half * K, 1)} 0 0 1 ${X(half)} ${Y(o.height - half)}V${Y(0)}"></path>`;
  if (["arch", "empty"].includes(style)) return html`<path class="gz-open" d="M${X(-half)} ${Y(0)}V${Y(o.height)}H${X(half)}V${Y(0)}"></path>`;
  const leaves = { double: 2, folding: 5, bifold: 2 }[style] ?? 1;
  const step = o.width / leaves;
  return html`${Array.from({ length: leaves }, (_, i) => box(-half + i * step, -half + (i + 1) * step, 0, o.height, "gz-panel"))}
    ${["sliding", "pocket"].includes(style) ? html`<path class="gz-open" d="M${X(half) + 2} ${Y(1)}h7m-3 -3l3 3l-3 3"></path>`
      : style !== "folding" && html`<circle class="gz-grip" cx="${X(leaves === 2 ? -0.07 : half - 0.12)}" cy="${Y(1)}" r="1.2"></circle>`}`;
}
export function openingIcon(style) {
  const kind = kindOfStyle(style);
  const o = { kind, ...usualOpening(kind, style) };
  return html`<svg class="opening-icon" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="gz-floor" d="M1 ${Y(0)}H${W - 1}"></path>${kind === "window" ? glazed(o) : plain(o)}</svg>`;
}
