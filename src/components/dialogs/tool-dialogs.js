/** Окна печати, подложки, своего предмета, совместной работы и знакомства. */
import { LIMITS, OBJECT_SWATCHES } from "../../core/constants.js";
import { $ } from "../../core/dom.js";
import { html, icon } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { CUSTOM_ITEM, CUSTOM_SHAPES } from "../../data/catalog.js";
import { bestScale, PAGES, SCALES, SHEETS } from "../plan/print-sheet.js";
import { act, check, number, read, select, text } from "./form-parts.js";

/** @param print (options) → Promise */
/** @param vector вместо PDF — файлы SVG, по одному на лист */
export function printDialog(data, print, vector = false) {
  const hint = () => {
    const sheet = SHEETS[$("printSheet").value];
    const best = bestScale(data, sheet);
    const chosen = $("printScale").value;
    const messages = [
      [!best, "План не помещается на лист ни в одном масштабе."], [chosen === "auto", `Масштаб будет 1:${best}.`],
      [Number(chosen) >= best, "План помещается на лист."], [true, `План не поместится. Подойдёт 1:${best} или мельче.`],
    ];
    $("printHint").textContent = messages.find(([matches]) => matches)[1];
  };
  return {
    title: vector ? "План SVG в масштабе" : "PDF в масштабе",
    action: vector ? "Скачать SVG" : "Скачать PDF",
    onReady: hint,
    onChange: hint,
    body: html`
      <div class="field-pair">${select("printSheet", "Лист", [["A4", "A4, альбомный"], ["A3", "A3, альбомный"]], "A4")}
        ${select("printScale", "Масштаб", [["auto", "Самый крупный"], ...SCALES.map((s) => [s, `1:${s}`])], "auto")}</div>
      <p id="printHint" class="hint" role="status"></p>
      <h3>${vector ? "Листы, каждый в своём файле" : "Страницы"}</h3>
      ${PAGES.map(([key, name], i) => check(`page-${key}`, name, i < (vector ? 1 : 2) || (!vector && key === "utilities" && data.points.length > 0)))}
      ${vector && html`<p class="hint">Вектор: линии и надписи остаются чёткими при любом увеличении и правятся в Inkscape, Illustrator и Figma. Стены, мебель, сети и размеры лежат в отдельных слоях.</p>`}
      <p class="hint">Печатайте в натуральную величину, 100 %. Масштаб проверьте линейкой по отрезку в углу листа. Оформление упрощённое и не претендует на соответствие ГОСТ.</p>`,
    draft: false,
    onConfirm: async () => {
      const sheet = SHEETS[$("printSheet").value];
      const best = bestScale(data, sheet);
      const scale = $("printScale").value === "auto" ? best : Number($("printScale").value);
      if (!best || scale < best) return best ? `План не помещается. Подойдёт 1:${best} или мельче` : "План не помещается на лист";
      const pages = PAGES.map(([key]) => key).filter((key) => $(`page-${key}`).checked);
      if (!pages.length) return "Выберите хотя бы одну страницу";
      await print({ sheet, scale, pages });
      return undefined;
    },
  };
}

/** @param actions {{upload, scale, move, rotate, opacity(value), remove}} */
export const underlayDialog = (underlay, actions) => ({
  title: "Свой чертёж",
  action: "Закрыть",
  onAct: ({ act: name }) => actions[name](),
  onChange: (input) => input.id === "underlayOpacity" && actions.opacity(Number(input.value)),
  body: underlay ? html`
    <p>${underlay.name}</p>
    <ol class="steps">
      <li><p>Задайте масштаб: отметьте на чертеже отрезок, длину которого знаете. Чем он длиннее, тем точнее.</p>${act("scale", "ruler", "Масштаб по двум точкам", { modifier: "btn--primary" })}</li>
      <li><p>Совместите чертёж с моделью, если помещения уже есть.</p><div class="button-row">${act("move", "hand", "Сдвинуть")}${act("rotate", "rotate", "На 90°")}</div></li>
      <li><p>Обведите комнаты инструментом «Комната».</p></li>
    </ol>
    <div class="light-panel__range"><label for="underlayOpacity">Непрозрачность</label><input id="underlayOpacity" type="range" min="0.1" max="1" step="0.05" value="${underlay.opacity}"></div>
    <div class="button-row">${act("upload", "image", "Заменить")}${act("remove", "trash", "Убрать", { modifier: "btn--danger-quiet" })}</div>` : html`
    <p>Загрузите фото или скан плана: он ляжет под модель, и комнаты можно будет обвести поверх.</p>
    ${act("upload", "image", "Выбрать изображение", { modifier: "btn--primary" })}
    <p class="hint">JPG, PNG или WebP. PDF сначала сохраните как картинку. Изображение остаётся в браузере и в файле JSON; данные о месте съёмки удаляются.</p>`,
});

export const underlayScaleDialog = (drawn, onConfirm) => ({
  title: "Масштаб чертежа",
  action: "Применить",
  body: html`<p>Сейчас отмеченный отрезок равен ${fmt(drawn)} м. Введите его настоящую длину.</p>
    ${number("underlayLength", "Настоящая длина, м", "", { min: 0.01 })}
    ${select("underlayAxis", "Отрезок на самом деле", [["", "Не выравнивать"], ["h", "Горизонтальный"], ["v", "Вертикальный"]], "")}
    <p class="hint">Если скан повёрнут, выравнивание исправит наклон.</p>`,
  onConfirm: () => onConfirm(read("underlayLength", "Настоящая длина"), $("underlayAxis").value),
});

export function customItemDialog(item, { save, remove }) {
  const { name, shape = "box", w, d, h, z = 0, color } = item ?? { ...CUSTOM_ITEM, name: "" };
  const side = (id, label) => {
    const value = read(id, label);
    if (value < 0.02 || value > LIMITS.maxObjectSide) throw Error(`${label}: от 0,02 до ${LIMITS.maxObjectSide} м`);
    return value;
  };
  return {
    title: item ? "Изменить предмет" : "Свой предмет",
    action: item ? "Сохранить" : "Добавить в каталог",
    onAct: () => remove(item.id),
    body: html`
      ${text("customName", "Название", name, LIMITS.roomName, "Например, комод в прихожую")}
      ${select("customShape", "Вид", CUSTOM_SHAPES, shape)}
      <div class="field-pair">${number("customW", "Ширина, м", w, { min: 0.02 })}${number("customD", "Глубина, м", d, { min: 0.02 })}</div>
      <div class="field-pair">${number("customH", "Высота, м", h, { min: 0.02 })}${number("customZ", "Низ над полом, м", z, { min: 0 })}</div>
      <div class="field"><label for="customColor">Цвет</label><input id="customColor" type="color" value="${color}" list="customColors"></div>
      <datalist id="customColors">${OBJECT_SWATCHES.map(([value]) => html`<option value="${value}"></option>`)}</datalist>
      ${item && act("remove", "trash", "Удалить из каталога", { modifier: "btn--danger-quiet" })}
      <p class="hint">Предмет сохранится в этом браузере. Уже расставленные на плане не изменятся.</p>`,
    onConfirm: () => {
      const title = $("customName").value.trim();
      if (!title) return "Введите название";
      const bottom = read("customZ", "Низ над полом");
      if (bottom < 0 || bottom > 4) return "Низ над полом: от 0 до 4 м";
      return save({
        name: title, shape: $("customShape").value, w: side("customW", "Ширина"), d: side("customD", "Глубина"), h: side("customH", "Высота"), z: bottom, color: $("customColor").value,
      });
    },
  };
}

/** @param state {{file, peers, role, invite, answer, internet, supportsFile}} */
export const syncBody = ({ file, peers, role, invite, answer, internet, supportsFile }) => html`
  <h3>Через общую папку</h3>
  ${file ? html`<p>Подключён файл «${file}». Правки записываются в него и подхватываются с других устройств раз в несколько секунд.</p>${act("fileStop", "close", "Отключить файл")}`
    : supportsFile ? html`<p>Положите файл проекта в папку, которую синхронизирует Яндекс Диск, Google Drive или другой сервис, и подключите его на каждом компьютере.</p>
      <div class="button-row">${act("fileCreate", "plus", "Создать файл")}${act("fileOpen", "folder", "Подключить готовый")}</div>`
      : html`<p>Этот браузер не умеет держать файл открытым: нужен Chrome или Edge на компьютере. Можно передавать проект файлом JSON.</p>`}
  <h3>Напрямую вдвоём</h3>
  ${peers > 0 && html`
    <p class="notice">${icon("users")}<span>${role === "host" ? `Подключено участников: ${peers}.` : "Вы подключены к чужому проекту."} Правки видны сразу обоим.</span></p>
    ${act("peerStop", "close", "Закончить")}`}
  ${(role === "host" || !peers) && html`
    <p>Один создаёт приглашение и отправляет код любым мессенджером, второй вставляет его у себя и отправляет ответ обратно. Работает, пока у обоих открыта страница.</p>
    ${check("syncInternet", "Через интернет, а не только в одной сети Wi-Fi", internet)}
    <p class="hint">Для этого браузер спросит ваш сетевой адрес у публичного сервера Google (STUN). Сам проект на сервер не попадает. Некоторые сети прямое соединение не пропускают.</p>
    ${!invite && html`<div class="button-row">${act("peerInvite", "users", "Пригласить")}</div>`}
    ${invite && html`${code("syncInvite", "1. Отправьте этот код", invite)}${act("copyInvite", "copy", "Скопировать")}
      ${codeInput("syncAnswer", "2. Вставьте ответ")}${act("peerFinish", "check", "Соединить")}`}
    ${!invite && !peers && html`${codeInput("syncJoin", "Или вставьте полученное приглашение")}${act("peerJoin", "check", "Ответить на приглашение")}`}
    ${answer && !peers && html`${code("syncReply", "Отправьте этот ответ обратно", answer)}${act("copyAnswer", "copy", "Скопировать")}<p class="hint">Соединение установится, когда второй участник вставит ответ.</p>`}`}
  <p class="hint">Если двое изменят один и тот же предмет одновременно, останется одна из правок. Постоянной синхронизации между устройствами с входом в аккаунт нет: для неё нужен сервер.</p>`;
const code = (id, label, value) => html`<div class="field"><label for="${id}">${label}</label><textarea id="${id}" rows="3" readonly>${value}</textarea></div>`;
const codeInput = (id, label) => html`<div class="field"><label for="${id}">${label}</label><textarea id="${id}" rows="3" autocomplete="off" spellcheck="false"></textarea></div>`;

const STEPS = [
  ["ruler", "Начните с размеров", "Обмерьте комнату рулеткой, загрузите свой чертёж подложкой или возьмите готовую планировку. Примерный план уже открыт — с ним можно просто поиграть."],
  ["sofa", "Расставьте мебель", "Перетаскивайте предметы из каталога на план. Редактор покажет расстояния до стен и предупредит, если предмет мешает двери."],
  ["walk", "Пройдитесь по квартире", "Справа та же модель в 3D. Включите прогулку, солнце или лампы. Проект сохраняется сам, но только в этом браузере, — важное скачивайте в JSON."],
  ["calculator", "Посчитайте ремонт", "Режим «Смета» собирает стоимость всей квартиры прямо с плана: отделку, мебель, технику и работы. Впишите свои цены вместо ориентиров."],
];
const START = [["demo", "sofa", "Открыть пример"], ["create", "blueprint", "Выбрать план"], ["own", "check", "Начать"]];
/** @param actions {{demo(), create(), own()}} */
export const onboardingDialog = (actions) => ({
  title: "Как всё устроено",
  wide: true,
  bare: true,
  onAct: ({ act: name }) => actions[name](),
  body: html`<ol class="onboarding">${STEPS.map(([name, heading, note]) => html`<li><span class="row__icon">${icon(name)}</span><div><h3>${heading}</h3><p>${note}</p></div></li>`)}</ol>
    <div class="onboarding__start">${START.map(([name, iconName, label]) => act(name, iconName, label, { modifier: name === "own" ? "btn--primary" : "" }))}</div>`,
});
