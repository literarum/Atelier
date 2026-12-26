/** Обмер помещения рулеткой: обход по стенам или стены с диагоналями. */
import { $ } from "../../core/dom.js";
import { html, render } from "../../core/html.js";
import { fmt, round } from "../../core/utils.js";
import { createPolygonRoom } from "../../services/editing.js";
import { bounds, outline } from "../../services/geometry.js";
import { boxOf, edgesOf } from "../../services/polygon.js";
import { applySurvey, clearOutline, contourByDiagonals, contourByTurns, controlGap, placeContour } from "../../services/survey.js";
import { act, number, read, text } from "./form-parts.js";

const MAX_WALLS = 24;
const isRight = (points) => edgesOf(points).every(([a, b]) => Math.abs(a[0] - b[0]) < 0.001 || Math.abs(a[1] - b[1]) < 0.001);

/** Начальные стены: у существующего помещения — его нынешняя форма. */
function startingWalls(room, data) {
  if (!room) return Array.from({ length: 4 }, () => ({ length: "", turn: "right" }));
  const points = clearOutline(room, data);
  return edgesOf(points).map(([a, b], i) => {
    const c = points[(i + 2) % points.length];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    return { length: round(Math.hypot(b[0] - a[0], b[1] - a[1])), turn: cross >= 0 ? "right" : "left" };
  });
}

/** @param room измеряемое помещение или null для нового */
export function surveyDialog(room, data, apply, refresh) {
  const state = { mode: room && !isRight(outline(room)) ? "diagonals" : "turns", walls: startingWalls(room, data), diagonals: [], control: "" };
  const collect = () => {
    state.walls = state.walls.map((wall, i) => ({ length: $(`wall-${i}`).value, turn: $(`turn-${i}`)?.value ?? wall.turn }));
    state.diagonals = Array.from({ length: Math.max(0, state.walls.length - 3) }, (_, i) => $(`diagonal-${i}`)?.value ?? state.diagonals[i] ?? "");
    state.control = $("control")?.value ?? state.control;
  };
  const contour = () => {
    const lengths = state.walls.map((_, i) => read(`wall-${i}`, `Стена ${i + 1}`));
    return state.mode === "turns"
      ? contourByTurns(lengths.map((length, i) => ({ length, turn: state.walls[i].turn })))
      : contourByDiagonals(lengths, state.walls.slice(3).map((_, i) => read(`diagonal-${i}`, `Диагональ 1–${i + 3}`)));
  };
  const preview = () => {
    let content = html`<p class="hint">Заполните размеры, и здесь появится форма помещения.</p>`;
    try {
      const result = contour();
      content = html`${sketch(result.points)}<p>${resultText(result, state)}</p>`;
    } catch (error) {
      if (state.walls.every((w) => w.length !== "")) content = html`<p class="dialog__problem">${error.message}</p>`;
    }
    render($("surveyPreview"), content);
  };
  const redraw = () => {
    refresh(surveyBody(state, room));
    preview();
  };
  return {
    title: room ? `Обмер: ${room.name}` : "Обмер помещения",
    action: room ? "Применить обмер" : "Создать помещение",
    wide: true,
    body: surveyBody(state, room),
    onReady: () => {
      preview();
      $("dialogBody").oninput = ({ target }) => {
        if (target.type !== "number") return;
        collect();
        preview();
      };
    },
    onClose: () => ($("dialogBody").oninput = null),
    onChange: (input) => {
      collect();
      if (input.name === "surveyMode") state.mode = input.value;
      if (input.name === "surveyMode") redraw();
      else preview();
    },
    onAct: ({ act: action, id }) => {
      collect();
      if (action === "add" && state.walls.length < MAX_WALLS) state.walls.push({ length: "", turn: "right" });
      if (action === "removeWall" && state.walls.length > 3) state.walls.splice(Number(id), 1);
      redraw();
    },
    onConfirm: () => {
      collect();
      const result = contour();
      if (room) return apply((project) => applySurvey(project, room.id, result), { kind: "room", id: room.id });
      const created = createPolygonRoom([[0, 0], [1, 0], [1, 1], [0, 1]], $("surveyName").value.trim() || undefined);
      return apply((project) => {
        const area = bounds(project.rooms);
        const [ox, oy] = project.rooms.length ? [area.x + area.w + 1, area.y] : [0, 0];
        const box = boxOf(result.points);
        placeContour(created, result.points.map(([x, y]) => [x - box.x + ox, y - box.y + oy]), project);
        created.survey = { points: result.points.map((p) => p.map((v) => round(v, 4))), gap: round(result.gap, 4), at: new Date().toISOString() };
        project.rooms.push(created);
      }, { kind: "room", id: created.id });
    },
  };
}

const surveyBody = ({ mode, walls, diagonals, control }, room) => html`
  ${!room && text("surveyName", "Название", "Комната", 80)}
  <fieldset class="choice"><legend class="visually-hidden">Способ обмера</legend>
    ${[["turns", "Все углы прямые", "Измерьте каждую стену по порядку"], ["diagonals", "Есть косые углы", "Понадобятся ещё диагонали"]].map(([key, name, note]) => html`
      <label><input type="radio" name="surveyMode" value="${key}" ${key === mode && html`checked`}><span><strong>${name}</strong><small>${note}</small></span></label>`)}
  </fieldset>
  <p>${mode === "turns"
    ? "Встаньте лицом к стене 1 и обходите комнату по часовой стрелке. Меряйте между стенами, не по осям. После каждой стены укажите, куда она поворачивает."
    : "Измерьте стены по часовой стрелке, затем расстояния от угла 1 до каждого дальнего угла. Угол 1 — начало стены 1."}</p>
  <div class="survey">
    <div>${walls.map((wall, i) => html`<div class="survey__wall">
      ${number(`wall-${i}`, `Стена ${i + 1}, м`, wall.length, { min: 0.01 })}
      ${mode === "turns" && html`<div class="field"><label for="turn-${i}">Дальше<span class="visually-hidden"> после стены ${i + 1}</span></label><select id="turn-${i}">
        <option value="right" ${wall.turn === "right" && html`selected`}>направо</option><option value="left" ${wall.turn === "left" && html`selected`}>налево</option></select></div>`}
      ${act("removeWall", "close", html`<span class="visually-hidden">Удалить стену ${i + 1}</span>`, { id: i, modifier: "btn--icon", disabled: walls.length <= 3 })}</div>`)}
      ${act("add", "plus", "Добавить стену", { disabled: walls.length >= MAX_WALLS })}
      ${mode === "diagonals" && walls.length > 3 && html`<h3 class="label">Диагонали от угла 1</h3>
        ${walls.slice(3).map((_, i) => number(`diagonal-${i}`, `До угла ${i + 3}, м`, diagonals[i] ?? "", { min: 0.01 }))}
        ${walls.length === 4 && number("control", "Контрольная 2–4, м (необязательно)", control, { min: 0.01 })}`}
    </div>
    <div id="surveyPreview" class="survey__preview" aria-live="polite"></div>
  </div>
  ${room && html`<p class="hint">Общие стены сдвинутся вместе с соседними помещениями. Мебель останется на месте.</p>`}`;

function resultText({ points, gap, suspicious }, { control, mode }) {
  const box = boxOf(points);
  const area = Math.abs(edgesOf(points).reduce((sum, [a, b]) => sum + a[0] * b[1] - b[0] * a[1], 0) / 2);
  const parts = [`Площадь ${fmt(area)} м², габарит ${fmt(box.w)} × ${fmt(box.d)} м.`];
  if (mode === "turns") parts.push(gap < 0.0005 ? "Размеры сходятся." : `Невязка ${fmt(gap * 100, 1)} см распределена по стенам.${suspicious ? " Это много: перепроверьте длины." : ""}`);
  if (mode === "diagonals" && points.length === 4 && Number(control) > 0) {
    const difference = controlGap(points, Number(control));
    parts.push(`Контрольная диагональ расходится на ${fmt(difference * 100, 1)} см.${difference > 0.03 ? " Проверьте размеры." : ""}`);
  }
  return parts.join(" ");
}

function sketch(points) {
  const box = boxOf(points);
  const size = Math.max(box.w, box.d);
  const k = 100 / size;
  const at = ([x, y]) => [(x - box.x) * k + 14, (y - box.y) * k + 14];
  const [w, h] = [box.w * k + 28, box.d * k + 28];
  return html`<svg class="survey__sketch" viewBox="0 0 ${round(w, 1)} ${round(h, 1)}" role="img" aria-label="Форма помещения по обмеру">
    <polygon points="${points.map((p) => at(p).map((v) => round(v, 1)).join(",")).join(" ")}"></polygon>
    ${edgesOf(points).map(([a, b], i) => {
      const [[x1, y1], [x2, y2]] = [at(a), at(b)];
      const length = Math.hypot(x2 - x1, y2 - y1) || 1;
      return html`<text x="${round((x1 + x2) / 2 + ((y2 - y1) / length) * 7, 1)}" y="${round((y1 + y2) / 2 - ((x2 - x1) / length) * 7 + 2.5, 1)}">${i + 1}</text>`;
    })}
    ${points.map((p, i) => i === 0 && html`<circle cx="${round(at(p)[0], 1)}" cy="${round(at(p)[1], 1)}" r="2.5"></circle>`)}</svg>`;
}
