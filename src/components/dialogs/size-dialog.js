/** Окно точных размеров: числа, проценты, пропорции и неподвижная точка для любого выделенного элемента или всей квартиры. */
import { $ } from "../../core/dom.js";
import { html, render } from "../../core/html.js";
import { fmt, round } from "../../core/utils.js";
import { groupBounds } from "../../services/arrange.js";
import { bounds } from "../../services/geometry.js";
import { setWallProp } from "../../services/editing.js";
import { isHung } from "../../services/ceiling.js";
import { resized, resizeFlat, resizeGroup, resizeOpening, resizeRoomIn, resizeWallIn } from "../../services/scaling.js";
import { clearSize } from "../../services/survey.js";
import { wallThickness } from "../../services/walls.js";
import { indoorArea, roomArea } from "../../services/zones.js";
import { check, number, read, select } from "./form-parts.js";

const STEPS = [50, 75, 90, 110, 125, 150, 200];
const FURNITURE = [["follow", "Прежних размеров, у своих стен"], ["scale", "Растёт вместе с комнатой"], ["stay", "Стоит на месте"]];
const MODES = [["push", "Раздвинуть квартиру: соседи не меняются"], ["share", "Подвинуть стену: соседи отдают место"]];
const NAMES = { w: "Ширина, м", d: "Глубина, м", h: "Высота, м", width: "Ширина, м", height: "Высота, м", sill: "Низ над полом, м", length: "Длина, м", thickness: "Толщина, м", area: "Площадь, м²" };
const ends = (id, label, [first, last]) => select(id, label, [["-1", first], ["0", "середина"], ["1", last]], "-1");

/** Что меняется: исходные размеры, какие из них связаны пропорцией и как записать результат. */
function subjectOf({ data, selection, item }) {
  const kind = selection?.kind;
  if (kind === "object") {
    return {
      title: "предмета", size: { w: item.w, d: item.d, h: item.h }, linked: ["w", "d", "h"], anchor: ["Слева направо остаётся", ["левый край", "правый край"], "От стены к лицу остаётся", ["спинка", "лицо"]],
      extra: html`<p class="hint">Материалы, ручки и форма не искажаются: модель строится заново под новые размеры${isHung(item) && ", верх остаётся у потолка"}${item.modules && ", ширина делится между модулями"}.</p>`,
      write: (project, size, { anchor }) => {
        const o = project.objects.find((q) => q.id === item.id);
        Object.assign(o, resized(o, size, anchor));
        if (!o.z) delete o.z;
      },
    };
  }
  if (kind === "group") {
    const area = groupBounds(item.items);
    return {
      title: "группы", size: { w: round(area.w), d: round(area.d) }, linked: ["w", "d"], fixed: true, anchor: ["По ширине остаётся", ["левый край", "правый край"], "По глубине остаётся", ["верхний край", "нижний край"]],
      extra: check("sizeItems", "Менять и сами предметы, а не только расстояния", true),
      write: (project, size, { anchor }) => resizeGroup(project.objects.filter((o) => selection.ids.includes(o.id)), size.w / area.w, { anchor, sizes: $("sizeItems").checked }),
    };
  }
  if (kind === "opening") {
    return {
      title: "проёма", size: { width: item.width, height: item.height, sill: item.sill }, linked: ["width", "height"], line: "Вдоль стены остаётся",
      write: (project, size, { anchor }) => resizeOpening(project, project.openings.find((o) => o.id === item.id), size, anchor[0]),
    };
  }
  if (kind === "wall") {
    return {
      title: "стены", size: { length: round(item.end - item.start), thickness: round(wallThickness(item, data.settings)) }, linked: [], line: "Вдоль стены остаётся", plan: !item.free,
      write: (project, { length, thickness }, options) => {
        if (Math.abs(thickness - wallThickness(item, data.settings)) > 0.0005) {
          if (thickness < 0.03 || thickness > 1) throw Error("Толщина стены от 0,03 до 1 м");
          setWallProp(project, item, "thickness", thickness);
        }
        if (Math.abs(length - (item.end - item.start)) < 0.0005) return undefined;
        return resizeWallIn(project, item, length, { ...options, anchor: options.anchor[0] });
      },
    };
  }
  if (kind === "room") {
    const clear = item.points ? null : clearSize(item, data);
    return {
      title: `помещения «${item.name}»`, size: { w: item.w, d: item.d, area: round(roomArea(item)) }, linked: ["w", "d"], plan: true, clear: clear && { w: round(item.w - clear.w, 6), d: round(item.d - clear.d, 6) },
      anchor: ["По ширине остаётся", ["левая стена", "правая стена"], "По глубине остаётся", ["верхняя стена", "нижняя стена"]],
      write: (project, size, options) => resizeRoomIn(project, item.id, size, options),
    };
  }
  const area = bounds(data.rooms);
  return {
    title: "квартиры", size: { w: round(area.w), d: round(area.d), h: data.settings.wallHeight, area: round(indoorArea(data.rooms)) }, linked: ["w", "d"], flat: true,
    write: (project, size, { furniture }) => resizeFlat(project, { x: size.w / area.w, y: size.d / area.d, z: size.h / data.settings.wallHeight }, furniture),
  };
}

/** @param options {{data, selection, item, apply, setThickness}} apply возвращает текст ошибки */
export function sizeDialog({ data, selection, item, apply }) {
  const subject = subjectOf({ data, selection, item });
  const { size, linked, clear } = subject;
  const keys = Object.keys(size);
  /** Точные значения: в полях видны миллиметры, а пропорция считается без округления. */
  let exact = { ...size };
  const inside = () => Boolean(clear && $("sizeClear")?.checked);
  const wallShare = (key) => (inside() && clear[key]) || 0;
  const areaOf = ({ w, d }) => (size.area * (w * d)) / (size.w * size.d);
  const show = (skip) => {
    for (const key of keys) if (key !== skip) $(`size-${key}`).value = round(exact[key] - (key === "area" ? 0 : wallShare(key)), key === "area" ? 2 : 3);
    const change = keys.filter((key) => Math.abs(exact[key] - size[key]) > 1e-6);
    render($("sizeChange"), change.length ? html`${change.map((key) => html`<span><b>${NAMES[key].split(",")[0]}</b> ${fmt(size[key])} → ${fmt(exact[key])}${size[key] > 0 &&
      `, ${fmt((exact[key] / size[key]) * 100, 1)} %`}</span>`)}` : html`<span>Размеры пока прежние</span>`);
  };
  const scaleBy = (factor) => {
    for (const key of linked) exact[key] = size[key] * factor;
    if ("area" in size) exact.area = areaOf(exact);
  };
  const typed = (key) => {
    const value = read(`size-${key}`, NAMES[key].split(",")[0]);
    if (key === "area") scaleBy(Math.sqrt(Math.max(0, value) / size.area));
    else {
      const next = value + wallShare(key);
      const locked = subject.fixed || $("sizeLock")?.checked;
      // Связаны чистые или осевые размеры — те, которые человек видит в полях.
      const factor = value / (exact[key] - wallShare(key));
      for (const other of linked) if (locked && linked.includes(key) && other !== key) exact[other] = (exact[other] - wallShare(other)) * factor + wallShare(other);
      exact[key] = next;
      if ("area" in size) exact.area = areaOf(exact);
    }
    show(key);
  };
  const anchors = () => [Number($("sizeAnchorX")?.value ?? -1), Number($("sizeAnchorY")?.value ?? -1)];
  return {
    title: `Размеры ${subject.title}`,
    action: "Применить",
    body: html`
      <div class="field-row">${keys.filter((key) => key !== "area").map((key) => number(`size-${key}`, NAMES[key], size[key], { min: 0 }))}</div>
      ${"area" in size && number("size-area", NAMES.area, size.area, { min: 0, step: 0.01 })}
      ${linked.length > 1 && !subject.fixed && check("sizeLock", "Сохранять пропорции", true)}
      ${clear && check("sizeClear", "Размеры между стенами, а не по осям")}
      ${linked.length > 0 && html`<div class="field"><span class="field__label" id="sizeStepsLabel">Быстро</span><div class="chips chips--even" role="group" aria-labelledby="sizeStepsLabel">
        ${STEPS.map((step) => html`<button type="button" class="chip" data-act="percent" data-id="${step}">${step} %</button>`)}<button type="button" class="chip" data-act="percent" data-id="100">Вернуть</button>
          </div></div>`}
      <p class="size-change" id="sizeChange" aria-live="polite"></p>
      ${subject.anchor && html`<div class="field-pair">${ends("sizeAnchorX", subject.anchor[0], subject.anchor[1])}${ends("sizeAnchorY", subject.anchor[2], subject.anchor[3])}</div>`}
      ${subject.line && ends("sizeAnchorX", subject.line, ["начало", "конец"])}
      ${subject.plan && select("sizeMode", "Соседние помещения", MODES, "push")}
      ${(subject.plan || subject.flat) && select("sizeFurniture", "Мебель", FURNITURE, "follow")}
      ${subject.extra}`,
    onReady: () => {
      show();
      const first = $(`size-${keys[0]}`);
      first.focus();
      first.select();
    },
    onInput: (input) => {
      if (input.id.startsWith("size-") && input.value.trim() && Number(input.value) > 0) typed(input.id.slice(5));
    },
    onChange: (input) => {
      if (input.id === "sizeClear" || input.id.startsWith("size-")) show();
    },
    onAct: ({ act, id }) => {
      if (act !== "percent") return;
      exact = { ...size };
      scaleBy(Number(id) / 100);
      show();
    },
    onConfirm: () => {
      const options = { anchor: anchors(), mode: $("sizeMode")?.value, furniture: $("sizeFurniture")?.value };
      for (const key of keys) {
        const shown = read(`size-${key}`, NAMES[key].split(",")[0]);
        if (key !== "sill" && shown <= 0) return `Поле «${NAMES[key].split(",")[0]}» должно быть больше нуля`;
      }
      const { area, ...sides } = exact;
      return apply((project) => subject.write(project, sides, options), selection);
    },
  };
}
