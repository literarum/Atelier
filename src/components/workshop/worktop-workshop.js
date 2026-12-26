/** Мастерская столешниц: контур любой формы, вырезы, кромки, предупреждения и чертёж для изготовителя. */
import { html, icon } from "../../core/html.js";
import { fmt, millimetres, plural, round } from "../../core/utils.js";
import { SURFACE_MAP } from "../../data/surfaces.js";
import { CUT_KINDS, CUT_MAP, EDGE_PROFILES, SIDE_KINDS, WORKTOP_SHAPES, WORKTOP_THICKNESSES, newCut } from "../../data/worktop-options.js";
import { downloadText } from "../../services/download.js";
import { signedArea } from "../../services/polygon.js";
import { centred, contour, dropPoint, freeSpot, mirrored, presetWorktop, scaled, setSideLength, splitSide, worktopBox, worktopReport, worktopValid, worktopWarnings } from "../../services/worktop.js";
import { worktopCsv, worktopDxf, worktopSvg } from "../../services/workshop-files.js";
import { quoteSection } from "../budget/cost-parts.js";
import { materialRow } from "../inspector/fields.js";
import { PreviewPane, previewPane } from "./preview-pane.js";
import { Steps, actButton, actIcon, flagField, mmField, noticeList, numField, pickField, readSetting, stepButtons, tabsRow, textSetting } from "./workshop-parts.js";
import { WorktopCanvas, sizeOf } from "./worktop-canvas.js";

const TABS = [["shape", "Форма"], ["cuts", "Вырезы"], ["result", "Расчёт"]];
const NUDGE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const RADII = [0, 5, 20, 50, 100, 300];

/**
 * @param o {{dialog, title, action, fresh, spec, material: {id, color}, body, free, furnish(spec, material), pickMaterial(current, done), onSave(spec, material), onReset}}
 * body — габарит предмета под столешницей {w, d, marks} или null; free — столешница сама себе предмет, контур можно сдвигать от центра
 */
export function openWorktop(o) {
  new WorktopWorkshop(o).open();
}

class WorktopWorkshop {
  constructor(o) {
    Object.assign(this, { name: "", keep: true }, o, { tab: "shape", selected: null });
    this.steps = new Steps(structuredClone(o.spec));
    this.spec = this.steps.value;
  }
  open() {
    this.dialog.open({
      title: this.title,
      body: this.#body(),
      action: this.action,
      studio: true,
      isDirty: () => this.dirty,
      onReady: () => {
        const root = this.dialog.element;
        this.pane = new PreviewPane(root);
        this.canvas = new WorktopCanvas(root.querySelector("#worktopSvg"), {
          spec: () => this.spec,
          selected: () => this.selected,
          body: () => this.body,
          select: (target) => this.#select(target),
          split: (side) => this.#commit(splitSide(this.spec, side), { kind: "point", index: side + 1 }),
          change: (spec, final) => (final ? this.#commit(spec, this.selected) : this.#show(spec)),
        });
        root.querySelector("#worktopSvg").addEventListener("keydown", (event) => this.#key(event));
        this.pane.show(this.furnish(this.spec, this.material));
      },
      onClose: () => {
        this.pane?.close();
        this.canvas?.close();
      },
      onAct: (data) => this.#act(data),
      onChange: (input) => input.dataset.set && this.#set(...readSetting(input)),
      onConfirm: () => {
        if (!worktopValid(this.spec)) return PROBLEM;
        return this.onSave(this.spec, this.material, this.keep && (this.pane.snapshot() ?? true), this.name.trim());
      },
    });
  }

  // --- состояние ----------------------------------------------------------------

  /** Промежуточный вид во время перетаскивания: без записи в историю. */
  #show(spec) {
    if (!worktopValid(spec)) return;
    this.spec = spec;
    this.canvas.draw();
    this.pane.show(this.furnish(spec, this.material));
  }
  #commit(spec, selected = this.selected) {
    if (!worktopValid(spec)) throw Error(PROBLEM);
    if (spec !== this.steps.value) this.steps.push(spec);
    this.dirty = true;
    this.#restore(spec, selected);
  }
  #restore(spec, selected) {
    this.spec = spec;
    this.selected = selected;
    this.dialog.update(this.#body());
    this.canvas.fit();
    this.pane.show(this.furnish(spec, this.material));
  }
  #select(target) {
    this.selected = target;
    if (target) this.tab = target.kind === "cut" ? "cuts" : "shape";
    this.dialog.update(this.#body());
    this.canvas.draw();
  }
  #point(change) {
    const { index } = this.selected;
    return { ...this.spec, points: this.spec.points.with(index, { ...this.spec.points[index], ...change }) };
  }
  #cut(change) {
    const { index } = this.selected;
    return { ...this.spec, cuts: this.spec.cuts.with(index, { ...this.spec.cuts[index], ...change }) };
  }

  #act({ act, value }) {
    const { spec, selected } = this;
    const box = worktopBox(spec);
    if (act === "tab") {
      this.tab = value;
      this.selected = null;
      this.dialog.update(this.#body());
      this.canvas.draw();
    } else if (act === "undo" || act === "redo") this.#restore(this.steps.move(act === "undo" ? -1 : 1), null);
    else if (act === "preset") {
      const next = presetWorktop(value);
      // Форма вписывается в мебель, на которой лежит; отдельная столешница берёт обычные размеры заготовки.
      this.#commit({ ...(this.body ? scaled(next, this.body.w, this.body.d) : next), t: spec.t, edge: spec.edge }, null);
    } else if (act === "mirror") this.#commit(mirrored(spec), null);
    else if (act === "radius") this.#commit(this.#point({ r: Number(value) / 1000 }));
    else if (act === "radiusAll") this.#commit({ ...spec, points: spec.points.map((p) => ({ ...p, r: spec.points[selected.index].r })) });
    else if (act === "split") this.#commit(splitSide(spec, selected.index), { kind: "point", index: selected.index + 1 });
    else if (act === "remove") this.#remove();
    else if (act === "addCut") this.#addCut(value, box);
    else if (act === "copyCut") {
      const c = structuredClone(spec.cuts[selected.index]);
      this.#commit({ ...spec, cuts: [...spec.cuts, { ...c, x: round(c.x + c.w + 0.06) }] }, { kind: "cut", index: spec.cuts.length });
    } else if (act === "centreX") this.#commit(this.#cut({ x: round(box.x + box.w / 2) }));
    else if (act === "centreY") this.#commit(this.#cut({ y: round(box.y + box.d / 2) }));
    else if (act === "cutPoint") this.#commit(this.#cut({ points: longestSplit(spec.cuts[selected.index].points) }));
    else if (act === "pick") this.#select({ kind: "cut", index: Number(value) });
    else if (act === "svg") downloadText("stoleshnitsa.svg", worktopSvg(spec, this.title), "image/svg+xml");
    else if (act === "dxf") downloadText("stoleshnitsa.dxf", worktopDxf(spec), "application/dxf");
    else if (act === "csv") downloadText("stoleshnitsa.csv", worktopCsv(spec, this.material.id, this.title), "text/csv;charset=utf-8");
    else if (act === "reset") {
      this.onReset();
      this.dialog.close();
    } else if (act === "material") {
      this.pickMaterial(this.material, (material) => {
        this.material = material;
        this.#restore(this.spec, this.selected);
        this.dirty = true;
      });
    }
  }
  #addCut(kind, box) {
    const { spec } = this;
    if (spec.cuts.length >= 24) throw Error("Не больше 24 вырезов");
    const base = CUT_MAP.get(kind);
    // Мелочь ставят у стены, технику — по середине полосы шириной 60 см.
    const wish = [box.x + box.w / 2, box.y + (base.w < 0.1 ? 0.06 : Math.min(box.d, 0.6) / 2)];
    const c = newCut(kind, ...wish, { w: Math.min(base.w, round(box.w * 0.8)), d: Math.min(base.d, round(box.d * 0.8)) });
    [c.x, c.y] = freeSpot(spec, c, wish);
    if (kind === "free") c.points = [[-0.15, -0.15], [0.15, -0.15], [0.15, 0.15], [-0.15, 0.15]];
    this.#commit({ ...spec, cuts: [...spec.cuts, c] }, { kind: "cut", index: spec.cuts.length });
  }
  #remove() {
    const { spec, selected } = this;
    if (selected?.kind === "cut") this.#commit({ ...spec, cuts: spec.cuts.toSpliced(selected.index, 1) }, null);
    else if (selected?.kind === "point") {
      if (spec.points.length <= 3) throw Error("У контура должно остаться хотя бы три угла");
      this.#commit(dropPoint(spec, selected.index), null);
    }
  }
  #key(event) {
    const step = NUDGE[event.key];
    const { selected, spec } = this;
    const history = (event.ctrlKey || event.metaKey) && event.code === "KeyZ";
    if (!step && !history && !["Delete", "Backspace", "Escape"].includes(event.key)) return;
    if (event.key === "Escape" && !selected) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      if (history) this.#restore(this.steps.move(event.shiftKey ? 1 : -1), null);
      else if (event.key === "Escape") this.#select(null);
      else if (!step) this.#remove();
      else if (selected) {
        const [dx, dy] = step.map((v) => v * (event.shiftKey ? 0.001 : 0.01));
        const move = (q) => ({ ...q, x: round(q.x + dx, 4), y: round(q.y + dy, 4) });
        if (selected.kind === "cut") this.#commit({ ...spec, cuts: spec.cuts.with(selected.index, move(spec.cuts[selected.index])) });
        else {
          const ends = selected.kind === "point" ? [selected.index] : [selected.index, (selected.index + 1) % spec.points.length];
          this.#commit({ ...spec, points: spec.points.map((p, i) => (ends.includes(i) ? move(p) : p)) });
        }
      }
    } catch (error) {
      this.dialog.showError(error.message);
    }
  }
  #set(key, value) {
    const { spec, selected } = this;
    const box = worktopBox(spec);
    const need = (v) => {
      if (v === null) throw Error("Введите размер");
      return v;
    };
    if (key === "w") this.#commit(this.#keepPlace(scaled(spec, need(value), box.d), box));
    else if (key === "d") this.#commit(this.#keepPlace(scaled(spec, box.w, need(value)), box));
    else if (key === "t" || key === "skirt" || key === "splash" || key === "grain") this.#commit({ ...spec, [key]: Number(need(value)) });
    else if (key === "name" || key === "keep") this[key] = value;
    else if (key === "edge") this.#commit({ ...spec, edge: value });
    else if (key === "px") this.#commit(this.#point({ x: round(need(value) + box.x, 4) }));
    else if (key === "py") this.#commit(this.#point({ y: round(need(value) + box.y, 4) }));
    else if (key === "r") this.#commit(this.#point({ r: need(value) }));
    else if (key === "side" || key === "bulge") this.#commit(this.#point({ [key]: need(value) }));
    else if (key === "length") this.#commit(setSideLength(spec, selected.index, need(value)));
    else if (key === "kind") {
      const { w, d, r } = CUT_MAP.get(value);
      const { x, y, angle } = spec.cuts[selected.index];
      this.#commit({ ...spec, cuts: spec.cuts.with(selected.index, { ...newCut(value, x, y, { w, d, r, angle }), ...(value === "free" &&
        { points: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] }) }) });
    } else if (key === "cx") this.#commit(this.#cut({ x: round(need(value) + box.x, 4) }));
    else if (key === "cy") this.#commit(this.#cut({ y: round(need(value) + box.y, 4) }));
    else if (key === "cw" || key === "cd") {
      const c = spec.cuts[selected.index];
      const side = key === "cw" ? "w" : "d";
      const k = need(value) / c[side];
      const points = c.points?.map(([x, y]) => (side === "w" ? [round(x * k, 4), y] : [x, round(y * k, 4)]));
      this.#commit(this.#cut({ [side]: value, ...(points && { points, ...sizeOf(points) }) }));
    } else if (key === "cr") this.#commit(this.#cut({ r: need(value) }));
    else if (key === "angle") this.#commit(this.#cut({ angle: need(value) }));
    else if (key === "bare") this.#commit(this.#cut({ bare: !value || undefined }));
  }
  /** Растянутая столешница остаётся прижатой к стене и к левому краю. */
  #keepPlace(spec, before) {
    const box = worktopBox(spec);
    const [dx, dy] = [before.x - box.x, before.y - box.y];
    const move = (q) => ({ ...q, x: round(q.x + dx, 4), y: round(q.y + dy, 4) });
    const next = { ...spec, points: spec.points.map(move), cuts: spec.cuts.map(move) };
    return this.free ? centred(next)[0] : next;
  }

  // --- разметка -------------------------------------------------------------------

  #body() {
    const { spec, tab, selected } = this;
    return html`<div class="studio studio--shop">
      <div class="studio__main">
        <div class="studio__bar">${stepButtons(this.steps)}${actIcon("mirror", "flip", "Отразить слева направо")}
          <p class="hint">Тяните углы и стороны. Двойное нажатие на сторону добавляет угол<span class="keyboard-only">, стрелки двигают выбранное, Alt отключает шаг 10 мм</span>.</p></div>
        <svg id="worktopSvg" class="shop-canvas" tabindex="0" role="application" aria-label="Чертёж столешницы, вид сверху. Дальняя сторона вверху" data-live></svg>
        ${previewPane("Столешница в объёме")}
      </div>
      <div class="studio__side">
        ${tabsRow("tab", TABS, tab, "Раздел мастерской")}
        ${tab === "shape" && (selected?.kind === "point" ? this.#pointPanel() : selected?.kind === "side" ? this.#sidePanel() : this.#shapePanel())}
        ${tab === "cuts" && (selected?.kind === "cut" ? this.#cutPanel() : this.#cutsPanel())}
        ${tab === "result" && this.#resultPanel()}
        ${tab !== "result" && noticeList(worktopWarnings(spec, this.material.id))}
      </div></div>`;
  }
  #shapePanel() {
    const { spec } = this;
    const box = worktopBox(spec);
    const known = WORKTOP_THICKNESSES.some(([v]) => v === spec.t);
    const name = SURFACE_MAP.get(this.material.id).name;
    return html`<section><h3 class="label">Готовые формы</h3><div class="shapes">
        ${WORKTOP_SHAPES.map((s) => html`<button type="button" class="shape" data-act="preset" data-value="${s.id}" title="${s.name}">${miniature(s.spec)}<span>${s.name}</span></button>`)}</div></section>
      <section><h3 class="label">Размеры</h3><div class="field-pair">${mmField("w", "Ширина", box.w, { min: 50, max: 12000 })}${mmField("d", "Глубина", box.d, { min: 50, max: 12000 })}</div>
        <div class="field-pair">${pickField("t", "Толщина", [...(known ? [] : [[spec.t, `${fmt(spec.t * 1000, 0)} мм`]]), ...WORKTOP_THICKNESSES], spec.t)}${pickField("edge", "Кромка", EDGE_PROFILES, spec.edge)}</div>
        <div class="field-pair">${mmField("skirt", "Подворот кромки", spec.skirt, { max: 300 })}${mmField("splash", "Высота бортика", spec.splash, { max: 900 })}</div>
        ${numField("grain", "Направление рисунка, °", spec.grain)}
        <p class="hint">Подворот делает край толще, чем плита. Бортик появляется у сторон с обработкой «Бортик у стены».</p></section>
      <section><h3 class="label">Материал</h3><ul class="list">${materialRow("Столешница", "top", { ...this.material, name })}</ul></section>
      <section><h3 class="label">Стороны</h3><ol class="sides">${spec.points.map((p, i) => {
        const q = spec.points[(i + 1) % spec.points.length];
        return html`<li><span>${i + 1}</span><span>${millimetres(Math.hypot(q.x - p.x, q.y - p.y))} мм</span><span>${SIDE_KINDS.find(([key]) => key === p.side)[1]}</span></li>`;
      })}</ol></section>
      ${this.fresh && html`<section>${textSetting("name", "Название", this.name, "Например, столешница на кухню")}${flagField("keep", "Сохранить в каталоге, в разделе «Мои предметы»", this.keep)}</section>`}
      ${this.onReset && html`<section>${actButton("reset", "undo", "Вернуть обычную столешницу", {}, "btn--ghost")}</section>`}`;
  }
  #pointPanel() {
    const { spec, selected } = this;
    const box = worktopBox(spec);
    const p = spec.points[selected.index];
    return html`<section><h3 class="label">Угол ${selected.index + 1}</h3>
      <div class="field-pair">${mmField("px", "От левого края", p.x - box.x, { min: -15000 })}${mmField("py", "От дальнего края", p.y - box.y, { min: -15000 })}</div>
      ${mmField("r", "Радиус скругления", p.r, { max: 3000 })}
      <div class="chips">${RADII.map((v) => html`<button type="button" class="chip" data-act="radius" data-value="${v}" aria-pressed="${String(Math.abs(p.r * 1000 - v) < 0.1)}">R${v}</button>`)}</div>
      <div class="stack">${actButton("radiusAll", "polygon", "Такой радиус у всех углов")}${actButton("remove", "trash", "Убрать угол", { disabled: spec.points.length <= 3 }, "btn--danger-quiet")}</div></section>`;
  }
  #sidePanel() {
    const { spec, selected } = this;
    const p = spec.points[selected.index];
    const q = spec.points[(selected.index + 1) % spec.points.length];
    return html`<section><h3 class="label">Сторона ${selected.index + 1}</h3>
      ${mmField("length", "Длина", Math.hypot(q.x - p.x, q.y - p.y), { min: 10, max: 12000 })}${pickField("side", "Обработка", SIDE_KINDS, p.side)}
      ${mmField("bulge", "Прогиб дуги", p.bulge, { min: -4000, max: 4000 })}
      <p class="hint">Прогиб превращает прямую сторону в дугу: плюс — наружу, минус — внутрь.</p>
      <div class="stack">${actButton("split", "plus", "Добавить угол посередине")}</div></section>`;
  }
  #cutsPanel() {
    const { spec } = this;
    const box = worktopBox(spec);
    return html`<section><h3 class="label">Добавить</h3><div class="tiles">${CUT_KINDS.map((c) => html`<button type="button" class="tile" data-act="addCut" data-value="${c.id}">${icon(c.icon)}<span>${c.name}</span>
      </button>`)}</div></section>
      ${spec.cuts.length > 0 && html`<section><h3 class="label">В столешнице</h3><ul class="list">${spec.cuts.map((c,
        i) => html`<li><button type="button" class="row" data-act="pick" data-value="${i}"><span class="row__icon">${icon(CUT_MAP.get(c.kind).icon)}</span>
        <span class="row__text"><span class="row__title">${CUT_MAP.get(c.kind).name}</span><span class="row__meta">${fmt(c.w * 1000, 0)} × ${fmt(c.d * 1000, 0)} мм, слева ${fmt((c.x - box.x) * 1000,
          0)}</span></span><span class="row__action">${icon("chevron")}</span></button></li>`)}</ul></section>`}
      <p class="hint">Размеры типовые. Перед раскроем возьмите шаблон из паспорта мойки или варочной панели.</p>`;
  }
  #cutPanel() {
    const { spec, selected } = this;
    const c = spec.cuts[selected.index];
    const box = worktopBox(spec);
    const { shape, device } = CUT_MAP.get(c.kind);
    return html`<section><h3 class="label">Вырез ${selected.index + 1}</h3>
      ${pickField("kind", "Назначение", CUT_KINDS.map((k) => [k.id, k.name]), c.kind)}
      <div class="field-pair">${mmField("cw", "Ширина", c.w, { min: 10, max: 4000 })}${mmField("cd", "Глубина", c.d, { min: 10, max: 4000 })}</div>
      <div class="field-pair">${mmField("cx", "Центр от левого края", c.x - box.x, { min: -8000 })}${mmField("cy", "Центр от дальнего края", c.y - box.y, { min: -8000 })}</div>
      <div class="field-pair">${shape !== "oval" && mmField("cr", "Радиус углов", c.r, { max: 1000 })}${numField("angle", "Поворот, °", c.angle ?? 0)}</div>
      ${device && flagField("bare", "Показывать прибор в вырезе", !c.bare)}
      <div class="stack">${actButton("centreX", "align-center", "По центру ширины")}${actButton("centreY", "align-middle", "По центру глубины")}
        ${shape === "free" && c.points && actButton("cutPoint", "plus", "Добавить точку")}${actButton("copyCut", "copy", "Дублировать")}${actButton("remove", "trash", "Удалить вырез", {},
          "btn--danger-quiet")}</div></section>`;
  }
  #resultPanel() {
    const { spec, material } = this;
    const r = worktopReport(spec, material.id);
    const rows = [
      ["Габарит", `${millimetres(r.box.w)} × ${millimetres(r.box.d)} мм`], ["Площадь без вырезов", `${fmt(r.area)} м²`], ["Масса, примерно", `${fmt(r.weight, 0)} кг`],
      ...SIDE_KINDS.filter(([key]) => r.lengths[key] > 0.001).map(([key, name]) => [name, `${fmt(r.lengths[key])} м`]),
      ...(r.cuts ? [[plural(r.cuts, ["Вырез", "Вырезы", "Вырезы"]), `${r.cuts} шт., рез ${fmt(r.holesLength)} м`]] : []),
      ["Заготовка", `${r.sheet.name} ${r.sheet.size.map(millimetres).join(" × ")} мм`],
    ];
    const notes = worktopWarnings(spec, material.id);
    return html`<section><h3 class="label">Расчёт</h3><dl class="stats">${rows.map(([name, value]) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`)}</dl>
        ${notes.length ? noticeList(notes) : html`<p class="notice notice--ok">${icon("check")}<span>Замечаний к форме и вырезам нет.</span></p>`}</section>
      ${quoteSection("Стоимость столешницы", this.quote(spec, material.id))}
      <section><h3 class="label">Изготовителю</h3><div class="stack">${actButton("svg", "vector", "Чертёж SVG, масштаб 1:10")}${actButton("dxf", "vector", "Чертёж DXF для станка")}${actButton("csv", "download",
        "Спецификация CSV")}</div>
        <p class="hint">Формат заготовки и плотность — ориентир: у поставщика они могут быть другими. Кромку и вырезы под технику сверьте с мастером.</p></section>`;
  }
}
const PROBLEM = "Так контур пересёк бы сам себя или стал слишком мал";

/** Силуэт готовой формы для кнопки. */
function miniature(spec) {
  const { ring } = contour(spec.points);
  const box = worktopBox(spec);
  const path = `${ring.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(3)} ${y.toFixed(3)}`).join("")}Z`;
  const side = Math.max(box.w, box.d * 1.6) * 1.08;
  return html`<svg viewBox="${box.x + box.w / 2 - side / 2} ${box.y + box.d / 2 - side / 3.2} ${side} ${side / 1.6}" aria-hidden="true"><path d="${path}"></path></svg>`;
}
/** Точка посередине самой длинной стороны выреза. */
function longestSplit(points) {
  const length = (i) => Math.hypot(points[(i + 1) % points.length][0] - points[i][0], points[(i + 1) % points.length][1] - points[i][1]);
  const at = points.reduce((best, _, i) => (length(i) > length(best) ? i : best), 0);
  const next = points[(at + 1) % points.length];
  const list = points.toSpliced(at + 1, 0, [round((points[at][0] + next[0]) / 2, 4), round((points[at][1] + next[1]) / 2, 4)]);
  return signedArea(list) ? list : points;
}
