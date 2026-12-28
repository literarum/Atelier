/** Прогулка целиком: камера, устройства ввода, экранные элементы и действия с тем, на что смотрит человек. */
import { cssToken } from "../../core/dom.js";
import { hasDoor } from "../../services/sections.js";
import { curtainOf } from "../../services/curtains.js";
import { contains } from "../../services/geometry.js";
import { project as onLine } from "../../services/lines.js";
import { planTour } from "../../services/tour.js";
import { showable } from "../render/pose.js";
import { Tour } from "./tour.js";
import { TourHud } from "./tour-hud.js";
import { WalkCamera } from "./walk-camera.js";
import { WalkControls } from "./walk-controls.js";
import { WalkHud } from "./walk-hud.js";

const REACH = 2.6;
const TAP_REACH = 40;
const LOCK_SPEED = 0.42;
/** Подсказка обновляется несколько раз в секунду: чаще глаз не заметит, а точный поиск стоит времени. */
const PROMPT_MS = 140;
const LAMP_WORDS = ["Включить", "Выключить"];
const PART_WORDS = ["Открыть", "Закрыть"];
const CLOTH_WORDS = ["Задёрнуть", "Раздвинуть"];

export class WalkMode {
  /**
   * @param view {{store, canvas, engine, actions, moved(), invalidate()}}
   * @param options сохранённые настройки прогулки
   */
  constructor(view, options) {
    this.view = view;
    this.camera = new WalkCamera();
    this.camera.setOptions(options);
    this.controls = new WalkControls(this.camera, () => view.moved());
    this.hud = new WalkHud({
      teleport: (x, z) => this.teleport(x, z),
      change: (next) => this.#change(next),
      photo: () => view.actions.photo(),
      interact: () => this.interact(),
      select: () => this.#selectAhead(),
      lock: () => this.lock(),
    });
    this.tourHud = new TourHud({
      pause: () => this.#pauseTour(),
      next: () => this.#jump(() => this.tour.next()),
      back: () => this.#jump(() => this.tour.next(-1)),
      room: () => this.#jump(() => this.tour.room()),
      stop: () => this.stopTour(),
      rate: (value) => {
        this.tour.rate = value;
        // Клавиши обзора снова слышит холст, а не список скоростей.
        view.canvas.focus({ preventScroll: true });
      },
    });
    this.tour = null;
    this.active = false;
    /** Подключённый геймпад не присылает событий, поэтому кадры идут, пока он есть. */
    this.polling = false;
    this.target = null;
    this.checked = 0;
    document.addEventListener("pointerlockchange", () => this.#onLock());
    document.addEventListener("mousemove", (event) => {
      if (!this.locked) return;
      this.camera.look(-event.movementX * LOCK_SPEED, -event.movementY * LOCK_SPEED);
      view.moved();
    });
    document.addEventListener("mousedown", (event) => {
      if (!this.locked || event.button !== 0) return;
      event.preventDefault();
      this.interact();
    });
  }
  get locked() {
    return this.active && document.pointerLockElement === this.view.canvas;
  }
  #change(options) {
    this.camera.setOptions(options);
    this.view.actions.saveWalk({ ...this.camera.options });
    this.view.moved();
  }

  enter(data, room) {
    this.camera.enter(data, room);
    this.setActive(true);
  }
  setActive(active) {
    this.stopTour();
    if (this.locked && !active) document.exitPointerLock();
    this.active = active;
    this.controls.setActive(active);
    this.hud.setActive(active, this.camera.options);
    this.target = null;
    this.hud.showPrompt(null);
    this.checked = 0;
  }
  /** Захват мыши: взгляд следует за ней без нажатия. Браузер может отказать — тогда остаётся протягивание. */
  async lock() {
    if (this.locked) {
      document.exitPointerLock();
      return;
    }
    this.view.canvas.focus({ preventScroll: true });
    try {
      await this.view.canvas.requestPointerLock?.();
    } catch {
      this.view.actions.notify("Браузер не дал захватить мышь. Осматривайтесь, протягивая по виду");
    }
  }
  #onLock() {
    this.hud.showLock(this.locked);
  }

  // --- автообзор ------------------------------------------------------------

  /** Маршрут для настроек: по нему видно, сколько займёт обзор. */
  planTour(options) {
    const { store, engine } = this.view;
    const camera = new WalkCamera();
    camera.setOptions(this.camera.options);
    camera.setProject(store.data);
    return planTour(store.data, options, {
      free: (x, z, radius) => camera.isFree(x, z, radius),
      parts: (key) => {
        const { fronts, run } = showable(engine.stage?.motions.get(key));
        return { fronts: fronts.length, run: run.length > 0 };
      },
      selected: store.selection?.kind === "room" ? store.selected : null,
    });
  }
  startTour(options) {
    const plan = this.planTour(options);
    if (!plan.stops.length) throw Error("Нечего показывать: добавьте помещения или уберите мебель из проходов");
    const { view } = this;
    this.stopTour();
    this.tour = new Tour({ camera: this.camera, stage: () => view.engine.stage, data: () => view.store.data, moved: () => view.moved() }, plan, options, {
      onStop: (stop, index, total) => {
        this.tourHud.caption(stop, index, total, options.captions);
        if (stop.kind === "around") view.actions.announce(`${stop.title}. ${stop.meta}`);
      },
      onEnd: () => {
        this.stopTour();
        view.actions.notify("Автообзор закончен. Можно пройтись самому");
      },
      light: () => view.invalidate(),
    });
    this.tourHud.show(this.tour);
    this.hud.showPrompt(null);
    view.canvas.focus({ preventScroll: true });
    view.moved();
  }
  stopTour() {
    if (!this.tour) return;
    this.tour.finish();
    this.tour = null;
    this.tourHud.show(null);
    this.view.invalidate();
    this.view.moved();
  }
  /** Человек взял управление на себя. */
  takeOver() {
    if (this.tour && !this.tour.paused) this.#pauseTour();
  }
  /** Переход к другой остановке снимает паузу: иначе нажатие выглядело бы как несработавшее. */
  #jump(move) {
    if (this.tour.paused) this.#pauseTour();
    move();
  }
  #pauseTour() {
    this.tour.pause();
    this.tourHud.paused(this.tour.paused);
  }

  /** Кадр прогулки. @returns {boolean} продолжается ли движение */
  frame(seconds, now) {
    const { data } = this.view.store;
    this.camera.setProject(data, this.#shutDoors(data));
    if (this.tour && !this.tour.paused) {
      this.polling = true;
      return this.tour.frame(seconds);
    }
    const { input } = this.controls;
    this.polling = Boolean(input.pad);
    if (input.use) this.interact();
    // Длинный кадр делится на короткие шаги: на медленном устройстве скорость прежняя, а стены не проскочить.
    const steps = Math.ceil(seconds / 0.04);
    let moving = Boolean(input.looking);
    for (let i = 0; i < steps; i++) moving = this.camera.glide(seconds / steps, input) || moving;
    if (now - this.checked > PROMPT_MS) {
      this.checked = now;
      this.#lookAhead();
    }
    return moving;
  }
  drawMap() {
    this.hud.drawMap(this.view.store.data, this.camera, {
      room: cssToken("--surface-3"), soft: cssToken("--accent-soft"), ink: cssToken("--ink-2"), glass: cssToken("--line-strong"),
      accent: cssToken("--accent"), cone: `${cssToken("--accent")}40`, surface: cssToken("--surface"),
    });
  }
  #shutDoors(data) {
    const { stage } = this.view.engine;
    return stage ? data.openings.filter((o) => hasDoor(o) && !stage.isOpen(`opening:${o.id}`)).map((o) => o.id) : [];
  }

  // --- действия -----------------------------------------------------------

  #lookAhead() {
    this.target = this.view.engine.pickPart(0, 0, REACH);
    let action = this.#actionFor(this.target);
    // Полотно распахнутой двери стоит в стороне, поэтому закрыть её можно и глядя в проём.
    const doorway = action ? null : this.#doorway(this.target?.distance ?? REACH);
    if (doorway) {
      this.target = doorway;
      action = this.#actionFor(doorway);
    }
    this.hud.showPrompt(action?.text ?? "", Boolean(this.target) && ["object", "opening", "point", "wall"].includes(this.target.tag?.kind));
  }
  /** Дверной проём, через который смотрит человек. */
  #doorway(limit) {
    const { camera, view } = this;
    if (!view.engine.stage) return null;
    let best = null;
    for (const o of view.store.data.openings) {
      if (o.kind !== "door" || !view.engine.stage.motions.has(`opening:${o.id}`)) continue;
      const [from, ahead] = [onLine(o, camera.x, camera.z), onLine(o, camera.x + Math.sin(camera.yaw), camera.z - Math.cos(camera.yaw))];
      const distance = from.across / (from.across - ahead.across);
      if (!(distance > 0 && distance < limit)) continue;
      const along = from.along + (ahead.along - from.along) * distance;
      if (Math.abs(along - o.at) < o.width / 2 && (!best || distance < best.distance)) best = { tag: { kind: "opening", id: o.id }, part: null, distance };
    }
    return best;
  }
  /** Что можно сделать с частью предмета: открыть, закрыть, включить. */
  #actionFor(hit) {
    const { store, engine } = this.view;
    const { tag, part } = hit ?? {};
    if (!tag || !engine.stage) return null;
    const { stage } = engine;
    const key = `${tag.kind}:${tag.id}`;
    if (tag.kind === "opening") {
      if (!stage.motions.has(key)) return null;
      const chosen = store.data.openings.find((o) => o.id === tag.id)?.kind === "window" ? part ?? 0 : null;
      return this.#swing(key, chosen, "opening");
    }
    if (tag.kind === "point") return this.#roomSwitch(tag.id);
    if (tag.kind !== "object") return null;
    if (part !== null && stage.motions.has(key)) return this.#swing(key, part);
    const entry = stage.items.get(key);
    if (!entry?.lights.length) return null;
    const on = store.data.settings.lamps && !entry.item.off;
    return { text: LAMP_WORDS[Number(on)], run: () => this.#setLamps([tag.id], !on) };
  }
  #swing(key, part) {
    const { stage } = this.view.engine;
    const list = stage.motions.get(key);
    const open = (part === null ? list : [list[part]]).some((m) => m.goal > 0.5);
    const item = stage.items.get(key)?.item;
    const cloth = item && curtainOf(item);
    return {
      // У раздвинутой шторы ход механизма её закрывает, у задёрнутой — открывает.
      text: cloth ? CLOTH_WORDS[Number(cloth.to < cloth.from !== open)] : PART_WORDS[Number(open)],
      run: () => {
        const opened = stage.toggle(key, part);
        this.view.actions.announce(opened ? "Открыто" : "Закрыто");
      },
    };
  }
  /** Выключатель управляет всеми светильниками своего помещения. */
  #roomSwitch(id) {
    const { store, engine } = this.view;
    const point = store.data.points.find((p) => p.id === id);
    if (!point || !/^(switch|dimmer)/.test(point.kind)) return null;
    const room = engine.stage.items.get(`point:${id}`)?.room;
    const lamps = [...engine.stage.items.values()].filter((e) => e.lights.length && e.room === room).map((e) => e.item);
    if (!lamps.length) return null;
    const on = store.data.settings.lamps && lamps.some((o) => !o.off);
    return { text: `${LAMP_WORDS[Number(on)]} свет`, run: () => this.#setLamps(lamps.map((o) => o.id), !on) };
  }
  #setLamps(ids, on) {
    const { actions, store } = this.view;
    const chosen = new Set(ids);
    // Когда общий свет выключен, зажигается только то, до чего дотронулись.
    const alone = on && !store.data.settings.lamps;
    actions.commit((project) => {
      project.settings.lamps = true;
      for (const o of project.objects) {
        if (chosen.has(o.id)) setOff(o, !on);
        else if (alone && this.view.engine.stage.items.get(`object:${o.id}`)?.lights.length) setOff(o, true);
      }
    }, { mergeKey: "lamps" });
    actions.announce(on ? "Свет включён" : "Свет выключен");
  }
  /** @returns {boolean} было ли что сделать */
  interact() {
    this.#lookAhead();
    return this.#run(this.#actionFor(this.target));
  }
  #run(action) {
    if (!action) return false;
    action.run();
    this.checked = 0;
    this.view.moved();
    return true;
  }
  #selectAhead() {
    const { tag } = this.target ?? {};
    if (!tag) return;
    if (this.locked) document.exitPointerLock();
    this.view.actions.select({ kind: tag.kind, id: tag.id ?? tag.ids[0] });
  }

  /** Нажатие по виду: дверь откроется, к точке пола можно подойти, предмет — выбрать. */
  tap(nx, ny) {
    this.takeOver();
    const hit = this.view.engine.pickPart(nx, ny, TAP_REACH);
    if (!hit?.tag) return;
    if (hit.distance < REACH * 1.6 && this.#run(this.#actionFor(hit))) return;
    if (hit.tag.kind === "room" && hit.point[1] < 0.2) {
      this.camera.goTo(hit.point[0], hit.point[2]);
      this.view.moved();
      return;
    }
    this.view.actions.select({ kind: hit.tag.kind, id: hit.tag.id ?? hit.tag.ids[0] });
  }
  teleport(x, z) {
    if (this.camera.teleport(x, z)) {
      this.view.moved();
      const room = this.view.store.data.rooms.find((r) => contains(r, this.camera.x, this.camera.z));
      if (room) this.view.actions.announce(`Вы здесь: ${room.name}`);
    } else this.view.actions.notify("Сюда не встать: место занято или снаружи квартиры");
  }

  /** @returns {boolean} относится ли клавиша к прогулке */
  press(event, code) {
    if (this.tour) {
      const act = { Space: () => this.#pauseTour(), ArrowRight: () => this.#jump(() => this.tour.next()), ArrowLeft: () => this.#jump(() => this.tour.next(-1)),
        KeyR: () => this.#jump(() => this.tour.room()) }[code];
      if (act) {
        event.preventDefault();
        if (!event.repeat) act();
        return true;
      }
      this.takeOver();
    }
    const rooms = this.view.store.data.rooms.filter((r) => r.label !== false);
    const run = {
      KeyE: () => this.interact(), Enter: () => this.#selectAhead(), KeyF: () => this.lock(), KeyM: () => this.hud.toggleMap(), KeyH: () => this.hud.toggleAll(),
      KeyP: () => this.view.actions.photo(), KeyL: () => this.view.actions.toggleLamps(),
    }[code];
    const number = /^Digit([1-9])$/.exec(event.code)?.[1];
    if (number && rooms[number - 1]) {
      this.camera.enter(this.view.store.data, rooms[number - 1]);
      this.view.actions.announce(`Вы здесь: ${rooms[number - 1].name}`);
      this.view.moved();
    } else if (run && !event.repeat) run();
    else if (!run) return this.controls.press(event);
    event.preventDefault();
    return true;
  }
}

function setOff(object, off) {
  if (off) object.off = true;
  else delete object.off;
}
