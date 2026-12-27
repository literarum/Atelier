/** Автообзор от первого лица: идёт по маршруту, поворачивает голову, открывает дверцы и включает приборы. */
import { clamp } from "../../core/utils.js";
import { openingCenter } from "../../services/lines.js";
import { activeOpenings } from "../../services/walls.js";
import { zoneKey } from "../../services/zones.js";
import { contains } from "../../services/geometry.js";
import { Vector3 } from "../../../vendor/three.js";
import { showable } from "../render/pose.js";

const TURN = Math.PI * 2;
const DOOR_NEAR = 1.5;
const DOOR_WAIT = 0.75;
const EVENING = 22;
const NOON = 12;
const wrap = (a) => a - TURN * Math.round(a / TURN);
const smooth = (t) => t * t * (3 - 2 * t);

export class Tour {
  /**
   * @param host {{camera, stage(), data(), moved()}} @param plan результат planTour
   * @param events {{onStop(stop, index, total), onEnd(finished), announce(text), light()}}
   */
  constructor(host, plan, options, events) {
    Object.assign(this, { host, plan, options, events, index: 0, rate: 1, paused: false, evening: options.light === "evening", spin: [0, 0], velocity: 0, touched: new Map(), lit: null, look: null });
    this.doors = activeOpenings(host.data()).filter((o) => o.kind === "door").map((o) => ({ key: `opening:${o.id}`, at: openingCenter(o) }));
    const { camera } = host;
    const [first] = plan.stops;
    [camera.x, camera.z] = first.eye;
    camera.yaw = this.#toward(first.look)[0];
    camera.pitch = 0;
    camera.halt();
    this.#begin(0);
  }
  get stop() {
    return this.plan.stops[this.index];
  }
  #begin(index) {
    this.index = index;
    this.script = this.#show(this.stop);
    this.step = null;
    this.clock = 0;
    this.velocity = 0;
  }
  next(by = 1) {
    this.#release();
    const { length } = this.plan.stops;
    if (this.index + by >= length) this.#complete();
    else this.#begin(Math.max(0, this.index + by));
    this.host.moved();
  }
  /** К следующей комнате. */
  room(by = 1) {
    const { stops } = this.plan;
    const here = this.stop.room;
    let i = this.index;
    while (stops[i] && stops[i].room === here) i += by;
    if (by < 0) while (i > 0 && stops[i - 1]?.room === stops[i]?.room) i--;
    this.next(clamp(i, 0, stops.length - 1) - this.index || by);
  }
  pause(paused = !this.paused) {
    this.paused = paused;
    this.host.camera.halt();
    // После паузы человек мог отойти: дорога к остановке строится заново.
    if (!paused) this.#begin(this.index);
    this.host.moved();
  }

  /** @returns {boolean} изменился ли вид */
  frame(seconds) {
    if (this.paused || this.ended) return false;
    const { camera } = this.host;
    const before = [camera.x, camera.z, camera.yaw, camera.pitch, camera.crouch];
    const t = Math.min(0.1, seconds) * this.rate;
    if (this.stop.room !== this.zone) this.#enter(this.stop.room);
    this.clock += t;
    while (!this.step || this.step(t)) {
      const { value, done } = this.script.next();
      this.clock = 0;
      this.step = done ? null : value;
      if (!done) break;
      if (this.index + 1 < this.plan.stops.length) this.#begin(this.index + 1);
      else {
        this.#complete();
        return true;
      }
    }
    this.#head(t);
    return Math.abs(camera.x - before[0]) + Math.abs(camera.z - before[1]) + Math.abs(camera.yaw - before[2]) + Math.abs(camera.pitch - before[3]) + Math.abs(camera.crouch - before[4]) > 0.0004;
  }
  #complete() {
    if (this.options.light === "both" && !this.evening) {
      this.evening = true;
      this.events.light();
      this.#begin(0);
    } else if (this.options.loop) {
      this.evening = this.options.light === "evening";
      this.events.light();
      this.#begin(0);
    } else {
      this.ended = true;
      this.events.onEnd(true);
    }
  }
  /** Возвращает створки в прежнее положение. */
  finish() {
    this.ended = true;
    for (const [m, goal] of this.touched) m.goal = goal;
    this.touched.clear();
    this.host.camera.crouch = 0;
  }

  // --- сценарий остановки -------------------------------------------------

  *#show(stop) {
    const wait = (length) => () => this.clock >= length;
    const { dwell } = this.options;
    yield* this.#go(stop.eye, stop.look);
    this.events.onStop(stop, this.index, this.plan.stops.length);
    if (stop.kind === "around") {
      yield* this.#around(stop);
      return;
    }
    this.look = stop.look;
    yield () => this.#settled || this.clock > 2.5;
    yield wait(dwell * stop.weight * (stop.acts.length ? 0.5 : 1));
    if (stop.acts.length) yield* this.#act(stop);
  }
  *#around({ sweep: [middle, left, right], seconds }) {
    const path = [[0, 0], [0.32, left], [0.72, right], [1, 0]];
    yield () => {
      const t = clamp(this.clock / seconds, 0, 1);
      const i = Math.max(1, path.findIndex(([at]) => t <= at));
      const [[t0, a0], [t1, a1]] = [path[i - 1], path[i]];
      const turn = a0 + (a1 - a0) * smooth((t - t0) / (t1 - t0));
      this.look = null;
      this.aim = [middle + turn, -0.13 + Math.sin(t * Math.PI * 2) * 0.05];
      return t >= 1;
    };
  }
  *#act(stop) {
    const { dwell } = this.options;
    const list = this.#motions(`${stop.kind}:${stop.id}`);
    if (!list) return;
    const { fronts, inner, run } = showable(list);
    const wait = (length) => () => this.clock >= length;
    const moved = (parts, goal) => () => parts.every((m) => Math.abs(m.state - goal) < 0.05) || this.clock > 2.5;
    for (const act of stop.acts) {
      if (act === "run") {
        this.#set(run, 1);
        yield wait(dwell + 1.2);
        this.#set(run, 0);
        yield wait(0.3);
        continue;
      }
      const parts = act === "open" ? fronts.flat() : fronts[act] ?? [];
      if (!parts.length) continue;
      if (act !== "open") {
        this.look = this.#middle(parts) ?? stop.look;
        yield () => this.#settled || this.clock > 1.2;
      }
      this.#set(parts, 1);
      yield moved(parts, 1);
      if (act !== "open") this.look = this.#middle(parts) ?? stop.look;
      const pulled = act === "open" || fronts.length === 1 ? inner.flat() : [];
      if (pulled.length && this.options.fronts === "each") {
        this.#set(pulled, 1);
        yield moved(pulled, 1);
      }
      yield wait(dwell * 0.6);
      if (this.options.keepOpen) continue;
      if (pulled.length) {
        this.#set(pulled, 0);
        yield moved(pulled, 0);
      }
      this.#set(parts, 0);
      yield wait(act === "open" ? 0.5 : 0.25);
    }
    this.look = stop.look;
  }

  // --- движение -------------------------------------------------------------

  *#go(to, look) {
    const { camera } = this.host;
    const path = this.plan.grid.path([camera.x, camera.z], to);
    if (path.length < 2) {
      this.look = look;
      return;
    }
    path[0] = [camera.x, camera.z];
    const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
    const total = lengths.reduce((a, b) => a + b, 0);
    const pointAt = (s) => {
      let i = 0;
      let rest = clamp(s, 0, total);
      while (i < lengths.length - 1 && rest > lengths[i]) rest -= lengths[i++];
      const k = lengths[i] ? rest / lengths[i] : 0;
      return [0, 1].map((v) => path[i][v] + (path[i + 1][v] - path[i][v]) * k);
    };
    let done = 0;
    yield (t) => {
      const rest = total - done;
      const ahead = pointAt(done + 0.9);
      const shut = this.#openAhead(done, pointAt, rest);
      // Разгон и торможение — как у человека; перед закрытой дверью и на повороте шаг короче.
      const facing = Math.abs(wrap(Math.atan2(ahead[0] - camera.x, -(ahead[1] - camera.z)) - camera.yaw));
      const wanted = shut ? 0 : Math.min(this.options.pace, Math.sqrt(2.2 * Math.max(0, rest)) + 0.04) * clamp(1.5 - facing, 0.12, 1);
      this.velocity += (wanted - this.velocity) * (1 - Math.exp(-4 * t));
      done = Math.min(total, done + this.velocity * t);
      const at = pointAt(done);
      const grip = 1 - Math.exp(-9 * t);
      camera.x += (at[0] - camera.x) * grip;
      camera.z += (at[1] - camera.z) * grip;
      if (rest < 1.1 || total < 0.8) this.look = look;
      else {
        this.look = null;
        this.aim = [Math.atan2(ahead[0] - camera.x, -(ahead[1] - camera.z)), -0.07];
      }
      return rest < 0.03;
    };
  }
  /** Открывает двери на пути. @returns {boolean} стоять ли перед ещё закрытой */
  #openAhead(done, pointAt, rest) {
    const { camera } = this.host;
    let wait = false;
    for (const door of this.doors) {
      const list = this.#motions(door.key);
      if (!list) continue;
      const near = Math.hypot(door.at[0] - camera.x, door.at[1] - camera.z);
      let crossing = false;
      for (let s = 0; s <= Math.min(rest, DOOR_NEAR); s += 0.1) {
        const [x, z] = pointAt(done + s);
        if (Math.hypot(x - door.at[0], z - door.at[1]) < 0.38) crossing = true;
      }
      if (crossing) {
        this.#set(list, 1);
        door.passed = true;
        if (near < DOOR_WAIT && list.some((m) => m.state < 0.7)) wait = true;
      } else if (door.passed && near > DOOR_NEAR && !this.options.keepOpen) {
        door.passed = false;
        this.#set(list, 0);
      }
    }
    return wait;
  }
  #toward([x, y, z]) {
    const { eye } = this.host.camera;
    const [dx, dy, dz] = [x - eye[0], y - eye[1], z - eye[2]];
    return [Math.atan2(dx, -dz), clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.2, 1.1)];
  }
  get #settled() {
    const { camera } = this.host;
    const [yaw, pitch] = this.look ? this.#toward(this.look) : this.aim;
    return Math.abs(wrap(yaw - camera.yaw)) < 0.05 && Math.abs(pitch - camera.pitch) < 0.05;
  }
  /** Голова поворачивается с разгоном и торможением (критически затухающая пружина). */
  #head(t) {
    const { camera } = this.host;
    const goal = this.look ? this.#toward(this.look) : this.aim;
    if (!goal) return;
    const w = 3.2 * this.options.gaze;
    const limit = 1.9 * this.options.gaze;
    ["yaw", "pitch"].forEach((axis, i) => {
      const off = i ? camera[axis] - goal[i] : wrap(camera[axis] - goal[i]);
      this.spin[i] = clamp(this.spin[i] + (-2 * w * this.spin[i] - w * w * off) * t, -limit, limit);
      camera[axis] += this.spin[i] * t;
    });
    // К нижним ящикам человек наклоняется.
    const low = this.look && this.look[1] < 0.55 && ["object", "point"].includes(this.stop.kind) && this.velocity < 0.3 && this.stop.acts.length ? 0.55 : 0;
    camera.crouch += (low - camera.crouch) * (1 - Math.exp(-2.5 * t));
    if (Math.abs(low - camera.crouch) < 0.004) camera.crouch = low;
  }

  // --- вещи и свет ----------------------------------------------------------

  #motions(key) {
    return this.host.stage()?.motions.get(key);
  }
  #set(parts, goal) {
    for (const m of parts) {
      if (!this.touched.has(m)) this.touched.set(m, m.goal);
      m.goal = goal;
    }
  }
  #release() {
    const { stop } = this;
    if (this.options.keepOpen || !stop) return;
    for (const m of this.#motions(`${stop.kind}:${stop.id}`) ?? []) if (this.touched.has(m)) m.goal = this.touched.get(m);
  }
  /** Середина дверцы или ящика в координатах квартиры. */
  #middle(parts) {
    const sum = new Vector3();
    let n = 0;
    for (const { node } of parts) {
      node.updateWorldMatrix(true, true);
      node.traverse((mesh) => {
        if (!mesh.isMesh) return;
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        sum.add(mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld));
        n += 1;
      });
    }
    return n ? sum.divideScalar(n).toArray() : null;
  }
  #enter(zone) {
    this.zone = zone;
    if (!this.options.lamps || this.evening) return;
    const data = this.host.data();
    const parts = data.rooms.filter((r) => zoneKey(r) === zone);
    this.lit = new Set(data.objects.filter((o) => parts.some((r) => contains(r, o.x, o.y))).map((o) => o.id));
    this.events.light();
  }
  /** Проект с освещением обзора: сам проект не меняется. */
  shown(data) {
    const { light, lamps } = this.options;
    if (light === "project" && !lamps) return data;
    if (this.from === data && this.shownZone === this.zone && this.shownEvening === this.evening) return this.view;
    Object.assign(this, { from: data, shownZone: this.zone, shownEvening: this.evening });
    const settings = { ...data.settings };
    if (this.evening) Object.assign(settings, { sky: "clear", sun: true, lamps: true, hour: EVENING });
    else if (light !== "project") Object.assign(settings, { sky: "clear", sun: true, hour: NOON, lamps: false });
    // При выключенном солнце лампы означали бы ночь за окном, а обзор идёт днём.
    else if (!settings.sky && !settings.sun && !settings.lamps) Object.assign(settings, { sun: true, hour: NOON });
    let { objects } = data;
    if (!this.evening && lamps && this.lit) {
      settings.lamps = true;
      objects = objects.map((o) => (this.lit.has(o.id) ? o : { ...o, off: true }));
    }
    this.view = { ...data, settings, objects };
    return this.view;
  }
}
