/**
 * Безопасные шаблоны и точечное обновление DOM.
 *
 * html`…` экранирует любую подстановку, кроме результата другого html`…`, поэтому данные
 * из импортированного файла не могут стать разметкой. render() — единственное место в проекте,
 * где используется innerHTML; оно принимает только SafeHtml.
 */
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

class SafeHtml {
  constructor(value) {
    this.value = value;
  }
  toString() {
    return this.value;
  }
}

function serialize(value) {
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(serialize).join("");
  if (value === null || value === undefined || value === false) return "";
  return escapeHtml(value);
}

export function html(strings, ...values) {
  return new SafeHtml(strings.reduce((out, part, i) => out + serialize(values[i - 1]) + part));
}

export const icon = (name) => html`<svg class="icon" aria-hidden="true" focusable="false"><use href="${iconHref(name)}"></use></svg>`;
/** В автономной сборке спрайт встроен в страницу, поэтому путь к файлу отбрасывается. */
const iconHref = (name) => `${document.documentElement.dataset.sprite ?? "assets/images/icons.svg"}#${name}`;

/**
 * Приводит содержимое контейнера к шаблону, сохраняя существующие узлы.
 * Полная замена через innerHTML сбрасывала бы фокус и теряла клик, во время которого сработал change.
 */
export function render(container, content) {
  if (!(content instanceof SafeHtml)) throw new TypeError("render() принимает только html`…`");
  const template = document.createElement("template");
  // Части рисунка разбираются внутри <svg>, иначе браузер примет их за неизвестные HTML-элементы.
  const drawing = container instanceof SVGElement;
  template.innerHTML = drawing ? `<svg>${content.value}</svg>` : content.value;
  syncChildren(container, drawing ? template.content.firstChild : template.content);
  // CSP запрещает атрибут style, а произвольный цвет помещения классом не выразить.
  for (const node of container.querySelectorAll("[data-color]")) node.style.setProperty("--swatch", node.dataset.color);
  for (const node of container.querySelectorAll("[data-grow]")) node.style.setProperty("--grow", node.dataset.grow);
  for (const node of container.querySelectorAll("[data-thumb]")) {
    const [url, position] = node.dataset.thumb.split("|");
    node.style.setProperty("--thumb", `url("${url}")`);
    node.style.backgroundPosition = position;
  }
}

function syncChildren(current, next) {
  const wanted = [...next.childNodes];
  wanted.forEach((node, i) => {
    const existing = current.childNodes[i];
    if (!existing) current.append(node);
    else if (isSameKind(existing, node)) syncNode(existing, node);
    else existing.replaceWith(node);
  });
  while (current.childNodes.length > wanted.length) current.lastChild.remove();
}

const isSameKind = (a, b) => a.nodeName === b.nodeName && (a.id ?? "") === (b.id ?? "") && a.type === b.type;

function syncNode(existing, next) {
  if (existing.nodeType !== Node.ELEMENT_NODE) {
    if (existing.data !== next.data) existing.data = next.data;
    return;
  }
  // Холстом и чертежом управляет их собственный модуль: разметка окна задаёт только место.
  if (existing.hasAttribute("data-live")) return;
  for (const { name } of [...existing.attributes]) {
    if (!next.hasAttribute(name) && name !== "style") existing.removeAttribute(name);
  }
  for (const { name, value } of next.attributes) {
    if (existing.getAttribute(name) !== value) existing.setAttribute(name, value);
  }
  // Читаем значение до синхронизации: новые <option> переезжают из шаблона в документ.
  const { value } = next;
  syncChildren(existing, next);
  // Атрибуты value/checked задают лишь начальное состояние; введённое пользователем живёт в свойствах.
  if (existing instanceof HTMLInputElement) {
    existing.checked = next.hasAttribute("checked");
    if (existing.type !== "checkbox" && existing.value !== value) existing.value = value;
  } else if (existing instanceof HTMLSelectElement) {
    existing.value = value;
  }
}
