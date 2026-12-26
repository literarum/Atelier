/** Окно «Обновления»: установленная версия, проверка, загрузка и установка на компьютер. */
import { html, icon } from "../../core/html.js";
import { CHANGES, RELEASED, VERSION } from "../../data/release.js";
import { act, check } from "./form-parts.js";

const day = (date) => new Date(`${date}T12:00:00`).toLocaleDateString("ru", { day: "numeric", month: "long", year: "numeric" });
const time = (at) => new Date(at).toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" });
const STATES = {
  idle: ["info", () => "Нажмите «Проверить», чтобы узнать о новой версии."],
  checking: ["sync", () => "Проверяю…"],
  latest: ["check", (s) => `Установлена последняя версия. Проверено в ${time(s.at)}.`],
  loading: ["download", (s) => `Загружаю обновление: ${Math.round(s.progress * 100)} %. Можно продолжать работу.`],
  ready: ["check", () => "Обновление загружено. Проект сохранится, страница откроется заново."],
  file: ["download", (s) => `Вышла версия ${s.release.version}. Скачайте новый файл и замените им старый.`],
  offline: ["warning", (s) => `Проверить не удалось: ${s.error}. Приложение работает и без сети.`],
};

/** @param state {{name, at, progress, release, error, auto, standalone, installable, installed, offline}} */
export const updateDialog = (state, actions) => ({
  title: "Обновления и установка",
  action: "Закрыть",
  body: updateBody(state),
  onAct: ({ act: name }) => actions[name](),
  onChange: ({ id, checked }) => id === "autoUpdate" && actions.auto(checked),
});

export function updateBody(state) {
  const [iconName, text] = STATES[state.name];
  const { release } = state;
  return html`
    <div class="release"><span class="release__mark" aria-hidden="true">a.</span><div><strong>ATELIER 8, версия ${VERSION}</strong><p>от ${day(RELEASED)}</p></div></div>
    <div class="notice" role="status">${icon(iconName)}<p>${text(state)}</p></div>
    ${state.name === "loading" && html`<progress class="bar" max="1" value="${state.progress}" aria-label="Загрузка обновления"></progress>`}
    ${release?.newer && html`<h3>Новое в версии ${release.version}</h3><ul class="release__list">${release.changes.map((line) => html`<li>${line}</li>`)}</ul>`}
    <div class="button-row">
      ${state.name === "ready" && act("apply", "check", "Обновить сейчас", { modifier: "btn--primary" })}
      ${state.name === "file" && act("download", "download", "Скачать новую версию", { modifier: "btn--primary" })}
      ${state.name === "file" && act("backup", "file", "Сначала сохранить проект")}
      ${!["ready", "loading", "checking"].includes(state.name) && act("check", "sync", "Проверить")}
    </div>
    ${check("autoUpdate", "Проверять обновления автоматически", state.auto)}
    <h3>На этом компьютере</h3>
    ${state.standalone ? html`<p>Открыта автономная версия: весь редактор в одном файле. Проекты хранятся в этом браузере.</p>`
      : html`<p>${state.installed ? "Приложение установлено и открыто в своём окне." :
        state.offline ? "Файлы приложения сохранены: редактор откроется и без интернета." : "После первой полной загрузки редактор откроется и без интернета."}</p>
      <div class="button-row">
        ${state.installable && act("install", "download", "Установить как приложение")}
        ${act("download", "file", "Скачать одним файлом")}
        ${state.offline && act("repair", "history", "Загрузить файлы заново")}
      </div>
      ${!state.installable && !state.installed && html`<p class="hint">В Safari на Mac: «Файл», «Добавить в Dock».
        На iPhone и iPad: «Поделиться», «На экран Домой». В Chrome и Edge — значок установки в адресной строке.</p>`}`}
    <h3>История</h3>
    ${CHANGES.map(([version, lines], i) => html`<details class="release__past" ${i === 0 && html`open`}><summary>Версия ${version}</summary>
      <ul class="release__list">${lines.map((line) => html`<li>${line}</li>`)}</ul></details>`)}`;
}
