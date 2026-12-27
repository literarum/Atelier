/** Настройка автообзора: готовые уровни подробности и каждая мелочь отдельно. */
import { $ } from "../../core/dom.js";
import { html, render } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { TOUR_CHOICES, TOUR_FLAGS, TOUR_PRESETS, TOUR_RANGES } from "../../data/tour-options.js";
import { presetOf } from "../../services/tour.js";
import { zoneKey } from "../../services/zones.js";
import { check, select } from "./form-parts.js";

const duration = (s) => (s < 90 ? `${Math.max(5, Math.round(s / 5) * 5)} с` : `${Math.round(s / 60)} мин`);
const show = (key, v) => `${fmt(v, 2).replace(/,?0+$/, "") || "0"} ${TOUR_RANGES[key][4]}`;

/** @param o {{options, rooms, estimate(options) → {seconds, stops, missed}, start(options)}} */
export function tourDialog({ options, rooms, estimate, start }) {
  const state = structuredClone(options);
  const refresh = () => render($("dialogBody"), body(state, rooms, estimate(state)));
  return {
    title: "Автообзор квартиры",
    action: "Начать",
    wide: true,
    body: body(state, rooms, estimate(state)),
    onAct: ({ id }) => {
      Object.assign(state, TOUR_PRESETS.find(([key]) => key === id)[3], { skip: state.skip, start: state.start });
      refresh();
    },
    onInput: (input) => {
      const key = input.id.slice(5);
      if (!TOUR_RANGES[key]) return;
      state[key] = Number(input.value);
      $(`tour-${key}-out`).textContent = show(key, state[key]);
    },
    onChange: (input) => {
      const { room } = input.dataset;
      const key = input.id.slice(5);
      if (room) state.skip = input.checked ? state.skip.filter((id) => id !== room) : [...state.skip, room];
      else if (TOUR_RANGES[key]) state[key] = Number(input.value);
      else if (TOUR_CHOICES[key]) state[key] = key === "items" ? Number(input.value) : input.value;
      else state[key] = input.checked;
      refresh();
    },
    draft: false,
    onConfirm: () => {
      if (rooms.every((r) => state.skip.includes(zoneKey(r)))) throw Error("Выберите хотя бы одно помещение");
      return start(state);
    },
  };
}

function body(state, rooms, { seconds, stops, missed }) {
  const preset = presetOf(state);
  return html`
    <p>Камера сама пройдёт по квартире от первого лица. Проект при этом не меняется. На паузе можно осмотреться и пройтись самому.</p>
    <div class="tour-presets" role="group" aria-label="Подробность">${TOUR_PRESETS.map(([id, name, note]) => html`
      <button type="button" class="tour-preset" data-act="preset" data-id="${id}" aria-pressed="${String(id === preset)}"><strong>${name}</strong><small>${note}</small></button>`)}</div>
    <p class="tour-total" role="status"><strong>${stops}</strong> остановок, около <strong>${duration(seconds)}</strong>${preset === "own" && " · свои настройки"}</p>
    ${missed.length > 0 && html`<p class="notice notice--warning"><span>Не пройти: ${missed.join(", ")}. Проход закрыт мебелью или нет двери.</span></p>`}
    <div class="form-grid">${Object.entries(TOUR_CHOICES).map(([key, [label, list]]) => select(`tour-${key}`, label, list, state[key]))}</div>
    <div class="form-grid">${Object.entries(TOUR_RANGES).map(([key, [min, max, step, label]]) => html`<div class="light-panel__range">
      <div class="light-panel__line"><label for="tour-${key}">${label}</label><output id="tour-${key}-out" for="tour-${key}">${show(key, state[key])}</output></div>
      <input id="tour-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${state[key]}"></div>`)}</div>
    <div class="form-grid">${TOUR_FLAGS.map(([key, label]) => check(`tour-${key}`, label, state[key]))}</div>
    <h3>Помещения</h3>
    <div class="form-grid">${rooms.map((r) => html`<label class="check"><input type="checkbox" id="tour-room-${r.id}" data-room="${zoneKey(r)}" ${!state.skip.includes(zoneKey(r)) && html`checked`}>
      <span>${r.name}</span></label>`)}</div>`;
}
