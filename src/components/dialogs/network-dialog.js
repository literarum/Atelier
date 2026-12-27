/** Инженерные сети: линии щита, точки, трубы и крепёж. Расчёт — services/wiring.js и mounting.js. */
import { html, icon } from "../../core/html.js";
import { fmt, millimetres } from "../../core/utils.js";
import { itemName } from "../../data/catalog.js";
import { AREAS, BREAKERS, CIRCUIT_COLORS, LAYS, NEARBY_NAMES, PIPE_COLORS, ROUTES, SLABS } from "../../data/electric-options.js";
import { mountRows } from "../../services/mounting.js";
import { pointSchedule } from "../../services/utilities.js";
import { missingPoints, pipePlan, wiringOf, wiringPlan } from "../../services/wiring.js";
import { act, check, number, select, table } from "./form-parts.js";

const TABS = [["cables", "Кабели"], ["points", "Точки"], ["pipes", "Трубы"], ["mounts", "Крепления"]];
const mark = (color, n) => html`<span class="line-mark"><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" rx="3" fill="${color}"></rect></svg>${n}</span>`;
const notices = (list) => list.length > 0 && html`<div class="findings">${list.map((w) => (w.id || w.object
  ? html`<button type="button" class="row" data-act="show" data-kind="${w.id ? "point" : "object"}" data-id="${w.id ?? w.object}"><span class="row__text">${w.text}</span>
    <span class="row__action">${icon("chevron")}</span></button>`
  : html`<p class="notice notice--warning">${icon("warning")}<span>${w.text}</span></p>`))}</div>`;

/** @param actions {{data(), setWiring(patch), setLine(key, patch), setLayer(key, on), addPoints(list), show(ref), csv(), refresh(body)}} */
export function networkDialog(actions, start = "cables") {
  let tab = start;
  let line = "";
  const body = () => {
    const data = actions.data();
    return html`<div class="segment segment--wide" role="group" aria-label="Раздел сетей">${TABS.map(([key, name]) => html`
        <button type="button" data-act="tab" data-id="${key}" aria-pressed="${key === tab}">${name}</button>`)}</div>
      ${VIEWS[tab](data, line)}`;
  };
  return {
    title: "Инженерные сети",
    action: "Закрыть",
    wide: true,
    body: body(),
    onAct: ({ act: name, id, kind }) => {
      if (name === "tab") tab = id;
      if (name === "add") actions.addPoints(missingPoints(actions.data()));
      if (name === "csv") return actions.csv();
      if (name === "show") return actions.show({ kind, id });
      return actions.refresh(body());
    },
    onChange: ({ id, value, checked }) => {
      if (id === "netRoute") actions.setWiring({ route: value });
      if (id === "netSpare") actions.setWiring({ spare: Number(value) / 100 });
      if (id === "netLevel") actions.setWiring({ level: Number(value) / 1000 });
      if (id === "netLay") actions.setWiring({ lay: value });
      if (id === "netNear") actions.setWiring({ near: Number(value) });
      if (id === "netLine") line = value;
      if (id === "netSlab") actions.setLayer("slab", value || undefined);
      const edit = { netKw: "kw", netBreaker: "breaker", netArea: "area" }[id];
      if (edit) actions.setLine(line, { [edit]: Number(value) > 0 ? Number(value) : undefined });
      if (id === "netWiring") actions.setLayer("wiring", checked);
      if (id === "netMounts") actions.setLayer("mounts", checked);
      actions.refresh(body());
    },
  };
}

const VIEWS = { cables, points, pipes, mounts };
/** Правка выбранной линии: по шильдику прибора или по проекту электрика. */
function lineEditor(lines, key) {
  const real = lines.filter((l) => l.breaker);
  const l = real.find((v) => v.key === key);
  const pick = (id, label, list, unit, own) => select(id, label, [["", "Подобрать"], ...list.map((n) => [n, `${fmt(n)} ${unit}`])], own ?? "");
  return html`${select("netLine", "Настроить линию", [["", "Выберите линию"], ...real.map((v) => [v.key, v.name])], key)}
    ${l && html`<div class="field-pair">${number("netKw", "Мощность по шильдику, кВт", l.edited.kw ?? "", { min: 0, step: 0.1, placeholder: fmt(l.usualKw, 2) })}
      ${pick("netBreaker", "Автомат", BREAKERS, "А", l.edited.breaker)}${pick("netArea", "Сечение", AREAS, "мм²", l.edited.area)}</div>`}`;
}
function cables(data, line) {
  const plan = wiringPlan(data);
  const { route, spare, level, lay, near } = wiringOf(data);
  const total = plan.lines.reduce((v, l) => v + l.length, 0);
  const lack = missingPoints(data).length;
  return html`
    ${lack > 0 && html`<div class="notice">${icon("info")}<p>Для расставленной техники, света и дверей не хватает точек: ${lack}.
      Программа поставит их у приборов, выключатели — у дверей, щит — у входа. Затем их можно передвинуть.</p></div>
      ${act("add", "plus", "Добавить недостающее")}`}
    ${plan.lines.length > 0 && html`<dl class="stats"><div><dt>Линий</dt><dd>${plan.lines.length}</dd></div><div><dt>Кабеля всего</dt><dd>${fmt(total, 0)} м</dd></div>
        <div><dt>Мощность техники</dt><dd>${fmt(plan.load, 1)} кВт</dd></div><div><dt>Мест в щите</dt><dd>${plan.slots}</dd></div></dl>
      ${table("Линии щита", ["№", "Линия", "Точек", "Мощность", "Ток", "Автомат", "Кабель", "Выдержит", "Длина", "Потери"], plan.lines.map((l, i) => [
        mark(CIRCUIT_COLORS[i % CIRCUIT_COLORS.length], i + 1), l.name, l.points.length, l.breaker ? `${fmt(l.kw, 2)} кВт` : "—", l.breaker ? `${fmt(l.amps, 1)} А` : "—",
        l.breaker ? `${l.breaker} А${l.kind === "light" ? "" : ", УЗО 30 мА"}` : "—", l.cable, l.holds ? `${fmt(l.holds, 1)} А` : "—", l.length ? `${fmt(l.length, 1)} м` : "нет щита", l.drop ? `${fmt(l.drop,
          1)} %` : "—",
      ]))}
      ${lineEditor(plan.lines, line)}`}
    ${notices(plan.warnings)}
    ${check("netWiring", "Показать кабели и трубы на плане и в 3D", data.settings.wiring)}
    <div class="field-pair">${select("netLay", "Как проложен кабель", LAYS, lay)}${select("netNear", "Соседние кабели", NEARBY_NAMES, near)}</div>
    <div class="field-pair">${select("netRoute", "Где вести кабель", ROUTES, route)}${number("netSpare", "Запас на разделку, %", Math.round(spare * 100), { min: 0, step: 5 })}
      ${route === "ceiling" && number("netLevel", "Трасса ниже потолка, мм", Math.round(level * 1000), { min: 20, step: 10 })}</div>
    ${act("csv", "upload", "Скачать таблицу CSV")}
    <p class="hint">Сечение подобрано так, чтобы автомат отключился раньше, чем перегреется кабель: токи из таблицы B.52.2 ГОСТ Р 50571.5.52, медь, 30 °C, 230 В.
      Мощность — обычная для такой техники: точную с шильдика впишите в настройках линии.
      Трасса идёт по прямым углам и не учитывает арматуру и пустоты плит. 
      Число розеток сверяется с СП 256.1325800 (раздел 15), расстояние до ванны — с ГОСТ Р 50571.7.701, до газа — с ПУЭ, п. 7.1.50. Это заготовка для разговора с электриком, а не проект.</p>`;
}
function points(data) {
  const { rows, counts } = pointSchedule(data);
  if (!rows.length) return html`<p>Точек пока нет. Поставьте их инструментом «Точка» или кнопкой на вкладке «Кабели».</p>`;
  return html`${table("Количество точек", ["Точка", "Количество"], counts.map(([name, n]) => [name, `${n} шт.`]))}
    ${table("Точки по помещениям", ["№", "Точка", "Помещение", "Высота", "Заметка"], rows.map((r) => [r.number, r.name, r.room, `${fmt(r.height)} м`, r.note]))}`;
}
function pipes(data) {
  const { rows, warnings } = pipePlan(data);
  if (!rows.length) return html`<p>Поставьте на плане точки «Холодная вода», «Горячая вода» и «Канализация», а также «Стояк». Программа посчитает длину труб и нужный уклон.</p>`;
  return html`${table("Трубы", ["", "Система", "Диаметр", "Точек", "Длина", "Перепад"], rows.map((r) => [
    mark(PIPE_COLORS[r.kind], ""), r.name, `${r.size} мм`, r.points.length, r.length ? `${fmt(r.length, 1)} м` : "нет стояка", r.fall ? `${millimetres(r.fall)} мм` : "—",
  ]))}
    ${notices(warnings)}
    ${notices(rows.filter((r) => r.fall > 0.15).map((r) => ({ id: r.points[0].id, text: `${r.name}: перепад ${millimetres(r.fall)} мм. Такая труба поднимет пол, прибор лучше поставить ближе к стояку.` })))}
    <p class="hint">Уклон канализации: 3 см на метр для трубы 50 мм и 2 см для 110 мм, СП 30.13330.2020.</p>`;
}
function mounts(data) {
  const rows = mountRows(data);
  if (!rows.length) return html`<p>На стенах и потолке пока ничего не висит.</p>`;
  return html`${check("netMounts", "Показать точки крепления на плане и в 3D", data.settings.mounts)}
    ${select("netSlab", "Плита перекрытия", SLABS, data.settings.slab ?? "")}
    ${table("Крепления", ["Предмет", "Куда", "Вес", "Точек", "На точку", "Крепёж", "Высота"], rows.map(({ o, mount }) => [
      itemName(o), { ceiling: "Плита", wall: "Стена", tip: "Стена, от опрокидывания" }[mount.kind], `≈ ${fmt(mount.mass, 0)} кг`, mount.points.length, `≈ ${fmt(mount.each, 0)} кг`, mount.fastener,
        `${millimetres(mount.height)} мм`,
    ]))}
    <p class="hint">Вес оценён по габаритам вместе с содержимым: точный указан в паспорте. Несущая способность зависит от стены и дюбеля, поэтому тяжёлое проверяйте по таблице производителя крепежа.</p>`;
}
