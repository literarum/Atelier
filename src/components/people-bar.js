/** Кружки участников в верхней панели: нажатие открывает окно совместной работы. */
import { $ } from "../core/dom.js";
import { html, render } from "../core/html.js";

const SHOWN = 3;
/** Первые буквы двух слов имени. */
export const initials = (name) => name.split(/\s+/).slice(0, 2).map((word) => [...word][0] ?? "").join("").toUpperCase() || "?";
/** Цвет — из закрытого списка, поэтому кружок красит класс, а не стиль в разметке. */
const CLASSES = { "#2f5bd0": "a", "#b4560f": "b", "#1f7a5c": "c", "#8a3fa0": "d", "#a83a3a": "e", "#0f7285": "f", "#7a6410": "g", "#5c4bb8": "h" };
export const avatar = (person, extra = "") => html`<span class="avatar avatar--${CLASSES[person.color] ?? "a"} ${extra}" aria-hidden="true">${initials(person.name)}</span>`;

export function showPeople({ people, me, following, unread }) {
  const button = $("people");
  button.hidden = people.length < 2;
  if (button.hidden) return;
  const others = people.filter((p) => p.id !== me);
  const label = `Участники: ${people.map((p) => p.name).join(", ")}${unread ? `. Новых сообщений: ${unread}` : ""}`;
  button.setAttribute("aria-label", label);
  button.title = label;
  render(button, html`${others.slice(0, SHOWN).map((p) => avatar(p, p.id === following ? "is-followed" : ""))}
    ${others.length > SHOWN && html`<span class="avatar avatar--more">+${others.length - SHOWN}</span>`}${unread > 0 && html`<span class="people__unread">${unread}</span>`}`);
}
