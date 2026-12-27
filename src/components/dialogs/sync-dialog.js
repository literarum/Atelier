/** Окно совместной работы: общий файл, приглашение, участники, чат и журнал правок. */
import { html, icon } from "../../core/html.js";
import { NAME_LENGTH } from "../../services/comments.js";
import { avatar } from "../people-bar.js";
import { act, check } from "./form-parts.js";

const time = (at) => new Date(at).toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" });
const ROLES = [["edit", "Правит"], ["view", "Только смотрит"]];
const code = (id, label, value) => html`<div class="field"><label for="${id}">${label}</label><textarea id="${id}" rows="3" readonly>${value}</textarea></div>`;
const codeInput = (id, label) => html`<div class="field"><label for="${id}">${label}</label><textarea id="${id}" rows="3" autocomplete="off" spellcheck="false"></textarea></div>`;

const roleText = (p) => (p.host ? "Автор приглашения" : p.viewer ? "Только смотрит" : "Правит проект");
const iconAct = (name, id, iconName, label, title, pressed) => html`<button type="button" class="btn btn--icon ${pressed === undefined ? "btn--ghost" : "btn--toggle"}"
  data-act="${name}" data-value="${id}" ${pressed !== undefined && html`aria-pressed="${String(pressed)}"`} aria-label="${label}" title="${title}">${icon(iconName)}</button>`;
const rolePicker = (p) => html`<span class="field"><select data-role="${p.id}" aria-label="Права: ${p.name}">
  ${ROLES.map(([key, name]) => html`<option value="${key}" ${(key === "view") === p.viewer && html`selected`}>${name}</option>`)}</select></span>`;
const personRow = (p, { me, role, following }) => {
  const ruled = role === "host" && !p.host;
  return html`<li class="person">${avatar(p)}
    <span class="row__text"><span class="row__title">${p.name}${p.id === me && " (вы)"}</span><span class="row__meta">${roleText(p)}</span></span>
    ${ruled && rolePicker(p)}
    ${p.id !== me && iconAct("follow", p.id, "eye", `Следить за экраном: ${p.name}`, "Следить за экраном", following === p.id)}
    ${ruled && iconAct("kick", p.id, "close", `Отключить: ${p.name}`, "Отключить")}</li>`;
};

const together = (o) => html`
  <h3>Сейчас в проекте</h3>
  <ul class="people-list">${o.people.map((p) => personRow(p, o))}</ul>
  <p class="hint">${o.viewer ? "Вам открыт просмотр: правки проекта не сохранятся, чат и курсор работают." : "Курсоры и выделение остальных видны на плане. Правки приходят сразу, у каждого своя отмена."}</p>
  <h3>Чат</h3>
  <ol class="chat" id="syncChat" aria-live="polite">${o.chat.length ? o.chat.map((m) => html`<li class="${m.id === o.me && "chat__mine"}"><span class="row__meta">${m.name}, ${time(m.at)}</span><p>${m.text}</p></li>`)
    : html`<li class="hint">Сообщений пока нет. Замечания к месту на плане удобнее ставить инструментом «Замечание».</li>`}</ol>
  <div class="chat__form field"><input id="syncMessage" type="text" maxlength="500" autocomplete="off" placeholder="Сообщение" aria-label="Сообщение">${act("say", "comment", "Отправить")}</div>
  <details class="fold" data-fold="log"><summary>Журнал правок${icon("chevron")}</summary><div class="fold__body">
    ${o.log.length ? html`<ul class="log">${o.log.map((m) => html`<li><span class="row__meta">${time(m.at)}, ${m.name}</span> ${m.text}</li>`)}</ul>` : html`<p class="hint">Правок ещё не было.</p>`}</div></details>
  ${act("peerStop", "close", o.role === "host" ? "Закончить для всех" : "Отключиться")}`;

const joining = (o) => html`
  <h3>${o.peers ? "Пригласить ещё" : "Напрямую, без сервера"}</h3>
  <p>${o.peers ? "Для каждого участника нужен свой код." : "Один создаёт приглашение и отправляет его любым мессенджером, второй открывает и отправляет ответ обратно. Работает, пока у обоих открыта страница."}</p>
  ${check("syncInternet", "Через интернет, а не только в одной сети Wi-Fi", o.internet)}
  <p class="hint">Для этого браузер спросит ваш сетевой адрес у публичного сервера Google (STUN). Сам проект на сервер не попадает. Некоторые сети прямое соединение не пропускают.</p>
  ${!o.invite && html`<div class="button-row">${act("peerInvite", "users", "Пригласить")}</div>`}
  ${o.invite && html`${code("syncInvite", "1. Отправьте код или ссылку", o.invite)}<div class="button-row">${act("copyInvite", "copy", "Скопировать код")}${o.site && act("copyLink", "share", "Скопировать ссылку")}</div>
    ${codeInput("syncAnswer", "2. Вставьте ответ")}${act("peerFinish", "check", "Соединить")}`}
  ${!o.invite && !o.peers && html`${codeInput("syncJoin", "Или вставьте полученное приглашение")}${act("peerJoin", "check", "Ответить на приглашение")}`}
  ${o.answer && !o.peers && html`${code("syncReply", "Отправьте этот ответ обратно",
    o.answer)}${act("copyAnswer", "copy", "Скопировать")}<p class="hint">Соединение установится, когда второй участник вставит ответ.</p>`}`;

/** @param o {{file, peers, role, invite, answer, internet, supportsFile, name, people, me, viewer, following, chat, log, site}} */
export const syncBody = (o) => html`
  <div class="field"><label for="syncName">Ваше имя для остальных</label><input id="syncName" type="text" maxlength="${NAME_LENGTH}" autocomplete="off" value="${o.name}" placeholder="Например, Аня"></div>
  ${o.peers > 0 && html`<p class="notice">${icon("users")}<span>${o.role === "host" ? `Подключено участников: ${o.peers}.` : "Вы подключены к общему проекту."}</span></p>${together(o)}`}
  ${(o.role === "host" || !o.peers) && joining(o)}
  <h3>Через общую папку</h3>
  ${o.file ? html`<p>Подключён файл «${o.file}». Правки записываются в него и подхватываются с других устройств раз в несколько секунд.</p>${act("fileStop", "close", "Отключить файл")}`
    : o.supportsFile ? html`<p>Положите файл проекта в папку, которую синхронизирует Яндекс Диск, Google Drive или другой сервис, и подключите его на каждом компьютере.</p>
      <div class="button-row">${act("fileCreate", "plus", "Создать файл")}${act("fileOpen", "folder", "Подключить готовый")}</div>`
      : html`<p>Этот браузер не умеет держать файл открытым: нужен Chrome или Edge на компьютере. Можно передавать проект файлом JSON, замечания на плане в нём сохраняются.</p>`}
  <p class="hint">Если двое изменят одно и то же свойство одного предмета, останется одна из правок; разные свойства объединятся. Постоянной синхронизации с входом в аккаунт нет: для неё нужен сервер.</p>`;
