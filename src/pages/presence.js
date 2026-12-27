/** Кто сейчас в проекте: имена и цвета, курсоры и выделение на плане, слежение за чужим экраном, чат и журнал правок. */
import { $ } from "../core/dom.js";
import { finite } from "../core/utils.js";
import { NAME_LENGTH } from "../services/comments.js";
import { lookAt, viewOf } from "../components/plan/plan-people.js";
import { showPeople } from "../components/people-bar.js";

const COLORS = ["#2f5bd0", "#b4560f", "#1f7a5c", "#8a3fa0", "#a83a3a", "#0f7285", "#7a6410", "#5c4bb8"];
const PULSE_MS = 60;
const MESSAGE = 500;
const LOG_LENGTH = 80;
const KINDS = new Set(["room", "object", "opening", "wall", "point", "annotation", "comment"]);

const short = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const numbers = (list, count) => Array.isArray(list) && list.length === count && list.every((v) => finite(v) && Math.abs(v) < 1e5);
/** Чужое сообщение приводится к известным полям: лишнего и испорченного на план не попадёт. */
const cleanPulse = ({ at, selection, view }) => ({
  at: numbers(at, 2) ? at : null,
  selection: selection && KINDS.has(selection.kind) && typeof selection.id === "string" ? { kind: selection.kind, id: selection.id } : null,
  view: numbers(view, 3) && view[2] >= 1 && view[2] <= 2000 ? view : null,
});

export class Presence {
  /** @param o {{studio, send(message, except?), changed()}} send — всем, кто на связи */
  constructor({ studio, send, changed }) {
    Object.assign(this, { studio, send, changed, people: new Map(), me: "", chat: [], log: [], following: "", unread: 0 });
    studio.store.subscribe((reason) => reason === "selection" && this.pulse());
    const release = () => this.following && this.follow(this.following);
    for (const type of ["pointerdown", "wheel"]) $("planCanvas").addEventListener(type, release, { passive: true });
  }
  get name() {
    return this.studio.preferences.personName || "Без имени";
  }
  get others() {
    return [...this.people.values()].filter((p) => p.id !== this.me);
  }
  get myself() {
    return this.people.get(this.me);
  }
  rename(name) {
    this.studio.savePreference("personName", short(name, NAME_LENGTH));
  }

  // --- список людей --------------------------------------------------------------

  /** Пригласивший ведёт список и раздаёт цвета. */
  add(id, name, host = false) {
    const used = new Set([...this.people.values()].map((p) => p.color));
    this.people.set(id, { id, name: short(name, NAME_LENGTH) || "Участник", color: COLORS.find((c) => !used.has(c)) ?? COLORS[this.people.size % COLORS.length], host, viewer: false });
    if (host) this.me = id;
    this.refresh();
  }
  remove(id) {
    this.people.delete(id);
    if (this.following === id) this.following = "";
    this.refresh();
  }
  /** Список от пригласившего: курсоры уже известных людей сохраняются. */
  receivePeople(list, me) {
    if (!Array.isArray(list) || list.length > 40) return;
    const valid = list.filter((p) => p && typeof p.id === "string" && COLORS.includes(p.color));
    this.people = new Map(valid.map((p) => [p.id, { ...this.people.get(p.id), id: p.id, name: short(p.name, NAME_LENGTH), color: p.color, host: p.host === true, viewer: p.viewer === true }]));
    this.me = me;
    this.refresh();
  }
  get list() {
    return [...this.people.values()].map(({ id, name, color, host, viewer }) => ({ id, name, color, host, viewer }));
  }
  clear() {
    clearTimeout(this.timer);
    Object.assign(this, { people: new Map(), me: "", chat: [], log: [], following: "", unread: 0, timer: 0 });
    this.refresh();
  }
  refresh() {
    showPeople({ people: [...this.people.values()], me: this.me, following: this.following, unread: this.unread });
    this.studio.plan.people = this.others;
    this.studio.plan.requestDraw();
    this.changed();
  }

  // --- курсор и экран ---------------------------------------------------------------

  point(at) {
    this.at = at && [at.x, at.y].map((v) => Math.round(v * 1000) / 1000);
    this.pulse();
  }
  /** Положение уходит не чаще шестнадцати раз в секунду: этого хватает для плавного курсора. */
  pulse() {
    if (this.people.size < 2 || this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = 0;
      const { selection } = this.studio.store;
      const state = { at: this.at ?? null, selection: selection?.id ? { kind: selection.kind, id: selection.id } : null, view: viewOf(this.studio.plan) };
      const text = JSON.stringify(state);
      if (text === this.lastPulse) return;
      this.lastPulse = text;
      this.send({ type: "pulse", who: this.me, ...state });
    }, PULSE_MS);
  }
  receivePulse(id, message) {
    const person = this.people.get(id);
    if (!person || id === this.me) return;
    Object.assign(person, cleanPulse(message));
    if (this.following === id && person.view) lookAt(this.studio.plan, person.view);
    this.studio.plan.requestDraw();
  }
  /** Слежение: план повторяет то, что видит другой. Любой собственный сдвиг плана его прекращает. */
  follow(id) {
    this.following = this.following === id ? "" : id;
    const person = this.people.get(this.following);
    if (person?.view) lookAt(this.studio.plan, person.view);
    if (person) this.studio.notify(`План следует за участником: ${person.name}`);
    this.refresh();
  }

  // --- чат и журнал --------------------------------------------------------------

  say(text) {
    const line = short(text, MESSAGE);
    if (!line) return;
    this.send({ type: "chat", who: this.me, text: line });
    this.receiveChat(this.me, line);
  }
  receiveChat(id, text) {
    const person = this.people.get(id);
    const line = short(text, MESSAGE);
    if (!person || !line) return;
    this.chat = [...this.chat, { id, name: person.name, color: person.color, text: line, at: Date.now() }].slice(-LOG_LENGTH);
    if (id !== this.me && !this.isShown?.()) {
      this.unread += 1;
      this.studio.notify(`${person.name}: ${line}`, { label: "Ответить", run: () => this.studio.commands.run("sync") });
    }
    this.refresh();
  }
  note(id, lines) {
    const person = this.people.get(id);
    if (person && Array.isArray(lines)) this.write(person, lines);
  }
  write(person, lines) {
    const texts = lines.slice(0, 5).map((text) => short(text, 200)).filter(Boolean);
    const at = Date.now();
    this.log = [...texts.map((text) => ({ name: person.name, color: person.color, text, at })).reverse(), ...this.log].slice(0, LOG_LENGTH);
    this.changed();
  }
}
