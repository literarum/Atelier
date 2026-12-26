/** Окна с полями ввода. onConfirm возвращает текст ошибки — тогда окно остаётся открытым. */
import { LIMITS } from "../../core/constants.js";
import { $ } from "../../core/dom.js";
import { html, render } from "../../core/html.js";
import { finite, fmt, round } from "../../core/utils.js";
import { boundaryCoordinates, calibratedData, shiftBoundary } from "../../services/calibration.js";
import { createRoom } from "../../services/editing.js";
import { bounds } from "../../services/geometry.js";
import { openingCandidate, withId } from "../../services/openings.js";

const number = (id, label, value = "", { min = -200, placeholder = "" } = {}) => html`
  <div class="field"><label for="${id}">${label}</label>
    <input id="${id}" type="number" inputmode="decimal" step="0.001" min="${min}" placeholder="${placeholder}" value="${value}"></div>`;

function read(id, label) {
  const raw = $(id).value.trim();
  const value = Number(raw);
  if (!raw || !finite(value)) throw Error(`Заполните поле «${label}»`);
  return value;
}
/** Превращает исключение доменной логики в текст под формой. */
const guarded = (action) => () => {
  try {
    return action();
  } catch (error) {
    return error.message;
  }
};

/** Все окна этого файла передают готовый проект или правку в apply(change), возвращающую текст ошибки. */
export const calibrationDialog = (data, apply) => {
  const area = bounds(data.rooms);
  return {
    title: "Калибровка по обмеру",
    action: "Применить",
    body: html`
      <p>Укажите один и тот же отрезок в модели и по факту. Изменятся помещения, проёмы и размеры; габариты мебели, высоты и толщина стен останутся прежними.</p>
      <div class="field-pair">
        ${number("calModel", "Длина в модели, м", round(area.w), { min: 0.01 })}
        ${number("calActual", "Та же длина по обмеру, м", "", { min: 0.01 })}
      </div>
      <label class="switch"><input id="calSeparate" type="checkbox" role="switch" aria-controls="calY"><span>Отдельный коэффициент по вертикали (Y)</span></label>
      <div class="field-pair" id="calY" hidden>
        ${number("calModelY", "Высота в модели, м", round(area.d), { min: 0.01 })}
        ${number("calActualY", "Высота по обмеру, м", "", { min: 0.01 })}
      </div>`,
    onReady: () => $("calSeparate").addEventListener("change", ({ target }) => ($("calY").hidden = !target.checked)),
    onConfirm: guarded(() => {
      const model = read("calModel", "Длина в модели");
      const actual = read("calActual", "Та же длина по обмеру");
      const separate = $("calSeparate").checked;
      const modelY = separate ? read("calModelY", "Высота в модели") : model;
      const actualY = separate ? read("calActualY", "Высота по обмеру") : actual;
      if (Math.min(model, actual, modelY, actualY) <= 0) return "Длины должны быть больше нуля";
      const next = calibratedData(data, actual, model, actualY, modelY);
      return apply(() => next);
    }),
  };
};

export const boundaryDialog = (data, apply) => {
  const options = (axis) => html`${boundaryCoordinates(data.rooms, axis).map((v) => html`<option value="${v}">${fmt(v, 3)} м</option>`)}`;
  const syncTarget = () => ($("boundaryTo").value = $("boundaryFrom").value);
  return {
    title: "Сдвиг общей границы",
    action: "Сдвинуть",
    body: html`
      <p>Двигаются все края помещений на этой координате вместе с проёмами. Мебель остаётся на месте.</p>
      <div class="field"><label for="boundaryAxis">Граница</label><select id="boundaryAxis">
        <option value="x">Вертикальная, координата X</option><option value="y">Горизонтальная, координата Y</option></select></div>
      <div class="field-pair">
        <div class="field"><label for="boundaryFrom">Сейчас</label><select id="boundaryFrom">${options("x")}</select></div>
        ${number("boundaryTo", "Новая координата, м")}
      </div>`,
    onReady: () => {
      syncTarget();
      $("boundaryAxis").addEventListener("change", ({ target }) => {
        render($("boundaryFrom"), options(target.value));
        $("boundaryFrom").selectedIndex = 0;
        syncTarget();
      });
      $("boundaryFrom").addEventListener("change", syncTarget);
    },
    onConfirm: guarded(() => {
      const next = shiftBoundary(data, $("boundaryAxis").value, Number($("boundaryFrom").value), read("boundaryTo", "Новая координата"));
      return apply(() => next);
    }),
  };
};

export const roomDialog = (data, apply) => {
  const area = bounds(data.rooms);
  return {
    title: "Помещение по размерам",
    action: "Добавить",
    body: html`
      <div class="field"><label for="roomName">Название</label><input id="roomName" type="text" maxlength="${LIMITS.roomName}" value="Новое помещение"></div>
      <div class="field-pair">${number("roomW", "Ширина, м", 3, { min: LIMITS.minDrawnRoomSide })}${number("roomD", "Глубина, м", 3, { min: LIMITS.minDrawnRoomSide })}</div>
      <div class="field-pair">${number("roomX", "Левый край X, м", data.rooms.length ? round(area.x + area.w) : 0)}${number("roomY", "Верхний край Y, м", round(data.rooms.length ? area.y : 0))}</div>
      <p class="hint">По умолчанию помещение встаёт справа от плана.</p>`,
    onConfirm: guarded(() => {
      const rect = { w: read("roomW", "Ширина"), d: read("roomD", "Глубина"), x: read("roomX", "Левый край X"), y: read("roomY", "Верхний край Y") };
      const min = LIMITS.minDrawnRoomSide;
      if (rect.w < min || rect.d < min) return `Стороны не меньше ${fmt(min, 1)} м`;
      const room = createRoom(rect, $("roomName").value.trim() || undefined);
      return apply((project) => void project.rooms.push(room), { kind: "room", id: room.id });
    }),
  };
};

export const openingDialog = (data, apply) => ({
  title: "Дверь или окно по координатам",
  action: "Добавить",
  body: html`
    <div class="field"><label for="openingKind">Что добавить</label><select id="openingKind"><option value="door">Дверь</option><option value="window">Окно</option></select></div>
    <div class="field-pair">${number("openingX", "X, м")}${number("openingY", "Y, м")}</div>
    <p class="hint">Проём встанет на ближайшую стену не дальше 30 см от точки. Координаты стен видны в свойствах помещений.</p>`,
  onConfirm: guarded(() => {
    const { opening, error } = openingCandidate($("openingKind").value, read("openingX", "X"), read("openingY", "Y"), data);
    if (!opening) return error;
    const added = withId(opening);
    return apply((project) => void project.openings.push(added), { kind: "opening", id: added.id });
  }),
});

export const measurementDialog = (apply) => ({
  title: "Размер по координатам",
  action: "Добавить",
  body: html`
    <div class="field-pair">${number("measureX1", "X1, м")}${number("measureY1", "Y1, м")}</div>
    <div class="field-pair">${number("measureX2", "X2, м")}${number("measureY2", "Y2, м")}</div>`,
  onConfirm: guarded(() => {
    const line = withId({ x1: read("measureX1", "X1"), y1: read("measureY1", "Y1"), x2: read("measureX2", "X2"), y2: read("measureY2", "Y2") });
    return apply((project) => void project.annotations.push(line), { kind: "annotation", id: line.id });
  }),
});
