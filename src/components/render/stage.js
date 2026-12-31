/** Сцена квартиры: держит модели, стены и лампы в согласии с проектом и меняет только то, что изменилось. */
import { DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, Scene, Vector3 } from "../../../vendor/three.js";
import { COLORS } from "../../core/constants.js";
import { objectShare, shareOf, shownObjects } from "../../services/layers.js";
import { ceilingHeight, ceilingLamps } from "../../services/ceiling.js";
import { PLAIN_CEILING, PLAIN_FLOOR, finishOf } from "../../services/finish.js";
import { furnish } from "../../services/furnish.js";
import { bounds, contains } from "../../services/geometry.js";
import { openingMats } from "../../services/slots.js";
import { frame, middleOf, pointAt } from "../../services/lines.js";
import { activeOpenings, activeWalls, allWalls, onWall, placeOn, roomsBeside, wallThickness } from "../../services/walls.js";
import { isSwinging, standsOpen } from "../../services/openings.js";
import { floorLevel, isBalcony, isOutdoor, shellOf, zoneKey, zoneParts } from "../../services/zones.js";
import { geometriesOf } from "./detail.js";
import { isCut } from "../scene/scene-walls.js";
import { buildCeiling } from "./ceiling.js";
import { buildModel } from "./models/index.js";
import { buildDoor } from "./models/doors.js";
import { buildRailing } from "./models/railing.js";
import { buildBlock } from "./models/window-block.js";
import { buildWindow } from "./models/windows.js";
import { buildLanding } from "./landing.js";
import { NetworkLayer } from "./network.js";
import { advance, linked, reveal } from "./pose.js";
import { RoomLight } from "./room-light.js";
import { CUT_HEIGHT, cornerPosts, cornerReach, flat, openTips, shutEnds, wallFaces, wallGeometry } from "./shell.js";
import { applySight, faceStrip, faded, groundShadow, inUse, meshesOf, placeGround, plasterOf, pointSpec, pose, release } from "./stage-parts.js";
import { trims } from "./trims.js";
import { roomUniforms, twinUniforms } from "./material-patch.js";
import { LIGHTS, proxiesOf } from "./proxies.js";

const DEGREE = Math.PI / 180;
const casterMaterial = new MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: DoubleSide, shadowSide: DoubleSide });

export class Stage {
  constructor(library, sky) {
    Object.assign(this, { library, sky, scene: new Scene(), models: new Map(), items: new Map(), rooms: new Map(), motions: new Map(), pending: [], keys: {}, lampsOn: false, tick: 0 });
    this.outside = { id: "outside", outside: true, uniforms: roomUniforms(), env: null, lamps: [], update() {}, setLamps: RoomLight.prototype.setLamps };
    this.outside.uniforms.skyGain.value = 1;
    this.groups = Object.fromEntries(["shell", "openings", "items", "casters", "ghosts"].map((name) => [name, new Group()]));
    this.scene.add(...Object.values(this.groups));
    this.network = new NetworkLayer(this.scene);
    this.dome = sky.mesh(true);
    this.ground = groundShadow();
    this.scene.add(this.dome, this.ground);
  }

  /** Приводит сцену к проекту. @returns {{light: boolean}} нужно ли пересчитать свет */
  sync(data, view) {
    this.data = data;
    this.view = view;
    this.walls = activeWalls(data);
    this.openings = activeOpenings(data);
    this.area = { ...bounds(data.rooms.filter((r) => r.kind !== "balcony").length ? data.rooms.filter((r) => r.kind !== "balcony") : data.rooms), h: data.settings.wallHeight };
    this.#rooms(data);
    const { settings: s } = data;
    const share = (id) => shareOf(s, id, "scene");
    const frameKey = JSON.stringify([data.rooms, data.walls, this.openings, s.wallHeight, s.wallThickness, s.phase, s.materials, s.walls, s.openings, share("walls"), share("openings")]);
    const look = JSON.stringify([frameKey, view.cutSides, [...view.hidden], view.closed, view.ceiling]);
    if (this.keys.look !== look) {
      this.#shell(data, view);
      this.#openings(data, view);
      this.keys.look = look;
    }
    this.#items(data);
    this.network.sync(data);
    const lightKey = [frameKey, view.closed, ...data.objects.map((o) => `${o.type}${o.x},${o.y},${o.z ?? 0},${o.w},${o.d},${o.h},${o.rotation},${o.color}`), s.furniture, JSON.stringify(s.layers)].join("|");
    const changed = this.keys.light !== lightKey;
    this.keys.light = lightKey;
    this.dome.visible = view.sky;
    this.ground.visible = !view.sky;
    if (!view.sky) placeGround(this.ground, bounds(data.rooms));
    return { light: changed };
  }

  #rooms(data) {
    const seen = new Set();
    this.roomOf = new Map();
    for (const r of data.rooms) {
      const key = zoneKey(r);
      if (isOutdoor(r)) {
        this.roomOf.set(r.id, this.outside);
        continue;
      }
      if (!seen.has(key)) {
        seen.add(key);
        const parts = zoneParts(data.rooms, r);
        const wall = data.settings.wallThickness / 2;
        if (!this.rooms.has(key)) this.rooms.set(key, new RoomLight(key, parts, ceilingHeight(data.settings, r), wall));
        this.rooms.get(key).update(parts, ceilingHeight(data.settings, r), wall);
      }
      this.roomOf.set(r.id, this.rooms.get(key));
    }
    for (const [key, room] of this.rooms) {
      if (seen.has(key)) continue;
      room.dispose();
      this.rooms.delete(key);
    }
  }
  roomAt(x, z) {
    const room = this.data.rooms.find((r) => contains(r, x, z));
    return (room && this.roomOf.get(room.id)) ?? this.outside;
  }

  #mesh(group, geometry, material, { cast = true, receive = true, tag = null, sight = null } = {}) {
    const mesh = new Mesh(geometry, material);
    Object.assign(mesh, { castShadow: cast, receiveShadow: receive });
    Object.assign(mesh.userData, { own: true, tag, ...(sight && { sight }) });
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    return mesh;
  }
  #reset(name) {
    release(this.groups[name]);
    this.groups[name] = new Group();
    this.scene.add(this.groups[name]);
    return this.groups[name];
  }

  #shell(data, view) {
    const { settings: s } = data;
    const group = this.#reset("shell");
    const casters = this.#reset("casters");
    const ghosts = this.#reset("ghosts");
    this.#floors(data, view, group, casters);
    const seen = s.walls ? shareOf(s, "walls", "scene") : 0;
    if (!seen) return;
    this.#walls(data, view, { group, casters, veiled: (room) => faded(room, seen) });
    if (s.phase === "plan") this.#ghosts(data, ghosts);
  }
  /** Полы, перекрытия и потолки. */
  #floors(data, view, group, casters) {
    const { settings: s } = data;
    const { library } = this;
    const mains = new Map();
    for (const r of data.rooms) if (!mains.has(zoneKey(r)) || r.label !== false) mains.set(zoneKey(r), r);
    for (const [key, room] of mains) {
      const parts = zoneParts(data.rooms, room);
      const light = this.roomOf.get(room.id);
      const box = bounds(parts);
      const outdoor = isOutdoor(room);
      const origin = [box.x + s.wallThickness / 2, box.y + s.wallThickness / 2];
      const [id, options] = finishOf(room.floor ?? "plain", room.color, s.materials ? room.lay : null);
      const floor = s.materials ? library.surface(light, id, { ...options, large: true }) : library.surface(light, PLAIN_FLOOR, { color: room.color });
      const tag = { kind: "room", ids: parts.map((p) => p.id), zone: key };
      this.#mesh(group, flat(parts, floorLevel(room), true, origin), floor, { cast: false, tag });
      if (outdoor) {
        if (view.ceiling && shellOf(room).roof === "slab") this.#mesh(group, flat(parts, s.wallHeight, false, origin), library.surface(light, ...finishOf(room.ceiling?.type ?? PLAIN_CEILING,
          room.ceiling?.color)), { cast: false, tag });
        continue;
      }
      this.#slab(group, parts);
      if (view.closed) this.#mesh(casters, flat(parts, s.wallHeight + 0.02, true, origin), casterMaterial, { receive: false });
      if (view.ceiling) this.#ceiling(data, room, parts, light, group, tag);
    }
  }
  #ceiling(data, room, parts, light, group, tag) {
    const { library } = this;
    const { type = PLAIN_CEILING, color, lay } = room.ceiling ?? {};
    const [id, options] = finishOf(type, color, lay);
    const { surface, parts: details } = buildCeiling(data, room, parts);
    this.#mesh(group, surface, library.surface(light, id, { ...options, large: true }), { cast: false, tag });
    const looks = { main: { id, color: options.color }, track: "coated.black", spot: "coated.white" };
    for (const [slot, geometry] of details) this.#mesh(group, geometry, library.part(light, slot, looks[slot]), { cast: false, tag });
  }
  #walls(data, view, { group, casters, veiled }) {
    const { settings: s } = data;
    const { library } = this;
    const cap = library.surface(veiled(this.outside), "paintmatt.white", { color: COLORS.wall });
    const faces = new Map(wallFaces(data).map((f) => [`${f.wall.id}:${f.side}`, f]));
    const solid = this.walls.filter((w) => !w.balconyExterior);
    const cutHere = (w) => isCut(w, this.area, view.cutSides) || view.hidden.has(w.id);
    const heights = new Map(solid.map((w) => [w, cutHere(w) ? CUT_HEIGHT : s.wallHeight]));
    const reach = cornerReach(solid, s);
    for (const wall of this.walls) {
      if (wall.balconyExterior) {
        this.#railing(wall, data, group);
        continue;
      }
      const height = heights.get(wall);
      const cut = height === CUT_HEIGHT;
      const beside = roomsBeside(wall, data);
      const inner = veiled(this.roomOf.get((!isOutdoor(beside.a) && beside.a?.id) || beside.b?.id) ?? this.outside);
      const origins = Object.fromEntries([-1, 1].map((side) => [side, faces.get(`${wall.id}:${side}`)?.spans[0][0]]));
      const g = wallGeometry(wall, this.openings, s, height, { origins, reach: reach.get(wall), tips: openTips(solid, wall), shut: shutEnds(heights, wall, s, reach.get(wall)) });
      const tag = { kind: "wall", id: wall.id };
      for (const side of [-1, 1]) this.#side(wall, side, faces.get(`${wall.id}:${side}`), g.faces[side], { s, view, group, veiled, cut, tag });
      this.#mesh(group, g.body, view.ceiling && !cut ? library.surface(inner, "paintmatt.white", { color: COLORS.wall }) : cap, { cast: !view.closed, tag });
      if (view.closed) {
        const full = wallGeometry(wall, this.openings, { ...s }, s.wallHeight + 0.03);
        for (const geometry of [full.faces[-1], full.faces[1], full.body]) this.#mesh(casters, geometry, casterMaterial, { receive: false });
      }
    }
    const jointed = solid.some((w) => w.axis === "s");
    const posts = (!view.closed || jointed) && cornerPosts([...heights.keys()], s, (w) => heights.get(w));
    if (posts) this.#mesh(group, posts, cap, { cast: !view.closed });
    if (view.closed) {
      const full = cornerPosts([...heights.keys()], s, () => s.wallHeight + 0.03, true);
      if (full) this.#mesh(casters, full, casterMaterial, { receive: false });
    }
  }
  /** Одна сторона стены: отделка, плинтус, карниз и подсветка. */
  #side(wall, side, face, geometry, { s, view, group, veiled, cut, tag }) {
    const { library } = this;
    const own = (face && this.roomOf.get(face.room.id)) ?? this.outside;
    const light = veiled(own);
    const { type, color, lay } = face?.finish ?? { type: "paint", color: COLORS.wall };
    const [id, options] = face ? finishOf(type, color, lay) : ["paintmatt.white", { color: COLORS.wall }];
    this.#mesh(group, geometry, library.surface(light, id, options), { cast: !view.closed, tag });
    if (!face || cut || own === this.outside) return;
    const sight = faceStrip(wall, side, s);
    for (const [slot, trim] of trims(face, face.room, s, ceilingHeight(s, face.room), view.ceiling)) {
      const material = ["glow", "dark", "opal"].includes(slot) ? library.slot(light, slot) : library.part(light, slot, face.room[`${slot}Material`] ?? "enamelmatt.white");
      this.#mesh(group, trim, material, { sight, cast: false, tag });
    }
  }
  /** Ограждение открытого балкона. */
  #railing(wall, data, group) {
    const { a, b } = roomsBeside(wall, data);
    const { rail, railH } = shellOf(a ?? b);
    const long = wall.end - wall.start;
    const model = this.#model(["rail", long, rail, railH], () => buildRailing(long, rail, railH));
    const [x, z] = pointAt(wall, middleOf(wall));
    this.#place(group, model, { room: this.outside, matrix: this.#wallMatrix(wall, x, z), mats: { railing: "coated.graphite", plinth: "enamelmatt.white" }, tag: { kind: "wall", id: wall.id } });
  }
  /** Перекрытие снизу: без него квартира, если смотреть вровень с полом, просвечивает. */
  #slab(group, parts) {
    const material = this.library.surface(this.outside, "paintmatt.white", { color: "#cfcdc6" });
    this.#mesh(group, flat(parts, -0.02, false, [0, 0]), material, { cast: false });
  }
  /** Снесённые стены видны прозрачными, новые — с зелёной кромкой. */
  #ghosts(data, group) {
    const ghost = (color) => new MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false });
    for (const wall of allWalls(data)) {
      if (wall.balconyExterior || !wall.status) continue;
      const gone = wall.status === "demolish";
      const g = wallGeometry(wall, data.openings, { ...data.settings, wallThickness: data.settings.wallThickness + (gone ? 0 : 0.006) }, gone ? data.settings.wallHeight : data.settings.wallHeight + 0.004);
      const material = ghost(gone ? "#d05050" : "#37a37c");
      for (const geometry of [g.faces[-1], g.faces[1], g.body]) this.#mesh(group, geometry, material, { cast: false, receive: false, tag: { kind: "wall", id: wall.id } });
    }
  }

  #wallMatrix(wall, x, z) {
    return new Matrix4().makeRotationY(-frame(wall).radians).setPosition(x, 0, z);
  }
  #openings(data, view) {
    const group = this.#reset("openings");
    this.motions.forEach((m, key) => key.startsWith("opening:") && this.motions.delete(key));
    const seen = data.settings.openings && data.settings.walls ? shareOf(data.settings, "openings", "scene") : 0;
    // Закрытые двери срезанных стен не видны, но свет по-прежнему держат: он не должен зависеть от того, откуда смотрят на макет.
    this.shut = [];
    for (const o of this.openings) {
      const wall = this.walls.find((w) => !w.balconyExterior && onWall(o, w));
      if (!wall) continue;
      const beside = roomsBeside(wall, data);
      const [x, z] = pointAt(wall, placeOn(wall, o));
      const matrix = this.#wallMatrix(wall, x, z);
      /** Дверь, за которой нет комнаты: на лестницу или на улицу. */
      const outer = o.kind === "door" && !(beside.a && beside.b);
      const away = !seen || isCut(wall, this.area, view.cutSides) || view.hidden.has(wall.id);
      if (!away) this.#opening(group, o, { wall, beside, outer, matrix, x, z, seen, closed: view.closed });
      else if (outer || (o.kind === "door" && !standsOpen(o, beside))) this.shut.push({ o, matrix });
    }
  }
  /** Одна дверь или окно в видимой стене. */
  #opening(group, source, { wall, beside, outer, matrix, x, z, seen, closed }) {
    const { data } = this;
    const t = wallThickness(wall, data.settings);
    // Дверь на лестницу всегда с порогом: пол комнаты кончается посреди стены, и под полотном зияла бы щель.
    const o = outer && !source.fit?.threshold ? { ...source, fit: { ...source.fit, threshold: "wood" } } : source;
    const indoor = (r) => r && !isOutdoor(r) && !(o.glazing === undefined && isBalcony(r));
    const inside = indoor(beside.b) ? 1 : -1;
    const { id: _id, at: _at, coord: _coord, axis: _axis, angle: _angle, confidence: _c, mats: _m, ...shape } = o;
    const model = this.#model([o.kind, shape, t, inside], () => (o.kind === "door" ? buildDoor(o, t) : (o.sections ? buildBlock : buildWindow)(o, t, inside)));
    const landing = closed && outer && buildLanding(wall, o, t, beside.a ? 1 : -1, data.rooms);
    const holder = this.#place(group, model, {
      room: faded(this.#pair(wall, o, t, this.#facing(o, inside, beside), beside, landing?.userData?.room), seen),
      matrix,
      mats: { reveal: plasterOf(o, beside), ...openingMats(o) },
      tag: o.glazing ? { kind: "wall", id: o.glazing } : { kind: "opening", id: o.id },
      key: `opening:${o.id}`,
      open: standsOpen(o, beside) ? 1 : 0,
      cast: true,
    });
    holder.userData.sight = { x, y: z, w: o.width + 0.3, d: isSwinging(o) ? 2 * o.width + t : t + 0.6, rotation: frame(wall).radians / DEGREE };
    if (landing) group.add(landing);
  }
  /** Комната, чей свет падает на проём: у двери — та, куда она открывается, у окна — внутренняя. */
  #facing(o, inside, beside) {
    const lit = (r) => this.roomOf.get(r?.id) ?? this.outside;
    const own = o.kind === "door" ? lit(o.flip ? beside.b : beside.a) : this.outside;
    return own === this.outside ? lit(inside > 0 ? beside.b : beside.a) : own;
  }

  /** Свет проёма между двумя комнатами: каждая его сторона освещена своей. */
  #pair(wall, o, thickness, main, beside, yard = this.outside) {
    const [a, b] = [beside.a, beside.b].map((r) => (r && this.roomOf.get(r.id)) ?? yard);
    const other = main === a ? b : a;
    if (other === main) return main;
    const { across } = frame(wall);
    const out = main === a ? 1 : -1;
    const normal = [across[0] * out, 0, across[1] * out];
    // Граница света — плоскость закрытого полотна: откосы и коробка по обе стороны от него освещены по-разному.
    const leaf = isSwinging(o) ? (o.flip ? 1 : -1) * (thickness / 2 - 0.02) : 0;
    const [x, z] = pointAt(wall, middleOf(wall), leaf);
    return { id: `${main.id}+${other.id}@${wall.id}:${leaf}`, main, env: main.env, uniforms: twinUniforms(main.uniforms, other.uniforms, [...normal, normal[0] * x + normal[2] * z], thickness * 0.6 + 0.05) };
  }

  /** Модель из кэша; build вызывается, когда такой ещё не было. */
  #model(key, build) {
    const id = JSON.stringify(key);
    let entry = this.models.get(id);
    if (!entry) this.models.set(id, (entry = { model: build() }));
    entry.used = ++this.tick;
    return entry.model;
  }
  #place(group, model, { room, matrix, mats, tag, key, open = 0, cast = true, shades = false }) {
    const holder = new Group();
    holder.matrixAutoUpdate = false;
    holder.matrix.copy(matrix);
    holder.userData.tag = tag;
    const add = (parent, parts) => {
      for (const [slot, geometry] of parts) {
        const material = this.library.part(room, slot, mats[slot]);
        const mesh = new Mesh(geometry, material.userData.mirror ? this.library.mirror(room) : material);
        const see = material.transparent || material.userData.glow;
        mesh.castShadow = cast && !see;
        // Погашенный экран или светодиод — обычный предмет: без тени солнце светило бы на него сквозь стены.
        mesh.receiveShadow = true;
        mesh.renderOrder = material.transparent ? 2 : 0;
        Object.assign(mesh.userData, { tag, slot });
        mesh.matrixAutoUpdate = false;
        parent.add(mesh);
      }
    };
    add(holder, model.still);
    const saved = key && this.motions.get(key);
    const moving = model.moving.map((part, i) => {
      const node = new Group();
      node.matrixAutoUpdate = false;
      node.userData.part = i;
      add(node, part.parts);
      holder.add(node);
      const wanted = part.motion.closed ? 0 : open;
      const state = saved?.[i]?.state ?? wanted;
      // Дверь открыли или закрыли в её свойствах: полотно доходит до нового положения само.
      const entry = { node, part, state, goal: saved && saved.asked === open ? saved[i]?.goal ?? state : wanted };
      pose(entry);
      return entry;
    });
    reveal(moving);
    Object.assign(holder.userData, { mats, motions: moving });
    // Дверь и штора пропускают или задерживают свет: когда они встали на место, свет комнат считается заново.
    moving.asked = open;
    if (moving.length) moving.shades = key?.startsWith("opening:") || shades;
    if (key && moving.length) this.motions.set(key, moving);
    group.add(holder);
    return holder;
  }

  #items(data) {
    const { settings: s } = data;
    const wanted = new Map();
    for (const o of shownObjects(data, "scene")) wanted.set(`object:${o.id}`, { item: o, kind: "object", share: objectShare(s, o, "scene") });
    const points = s.utilities ? shareOf(s, "utilities", "scene") : 0;
    if (points) for (const p of data.points) wanted.set(`point:${p.id}`, { item: p, kind: "point", share: points });
    for (const [key, entry] of this.items) {
      if (wanted.has(key)) continue;
      release(entry.holder);
      this.items.delete(key);
      this.motions.delete(key);
    }
    this.pending = [];
    for (const [key, { item, kind, share }] of wanted) {
      const spec = kind === "object" ? furnish(item) : pointSpec(item, s.wallHeight);
      if (!spec) continue;
      const matrix = new Matrix4().makeRotationY(-item.rotation * DEGREE).setPosition(item.x, spec.y ?? item.z ?? 0, item.y).scale(new Vector3(item.mirror ? -1 : 1, 1, 1));
      const room = this.roomAt(item.x + (spec.lean?.[0] ?? 0), item.y + (spec.lean?.[1] ?? 0));
      const id = JSON.stringify([spec.model, spec.size]);
      const look = JSON.stringify([id, spec.mats, room.id, share]);
      const old = this.items.get(key);
      if (old?.look === look) {
        old.holder.matrix.copy(matrix);
        if (old.item.open !== item.open) this.motions.get(key)?.forEach((m) => (m.goal = Number(item.open ?? 0)));
        old.item = item;
        continue;
      }
      const job = { key, id, look, spec, matrix, room, kind, item, share };
      if (this.models.has(id)) this.#put(job);
      else this.pending.push(job);
    }
  }
  #put({ key, id, look, spec, matrix, room, kind, item, share }) {
    const old = this.items.get(key);
    if (old) release(old.holder);
    const model = this.#model(JSON.parse(id), () => buildModel(spec.size, spec.model));
    const holder = this.#place(this.groups.items, model, { room: faded(room, share), matrix, mats: spec.mats, tag: { kind, id: item.id }, key, open: Number(item.open ?? 0), cast: !LIGHTS.has(spec.model[0]),
      shades: spec.model[0] === "curtain" });
    this.items.set(key, { holder, look, model, lights: model.lights, item, spec, room });
  }
  /** Оставляет в кадре видимые предметы. @param sees проверка из services/sight.js; null — видны все. @returns {boolean} изменился ли набор */
  show(sees) {
    return applySight(this, sees);
  }
  /** Собирает отложенные модели до истечения времени. @returns сколько осталось */
  work(milliseconds) {
    const end = performance.now() + milliseconds;
    while (this.pending.length && performance.now() < end) this.#put(this.pending.shift());
    return this.pending.length;
  }

  /** Источники света мебели в координатах квартиры: один на предмет. */
  lamps() {
    const list = [];
    for (const { holder, lights, item, room } of this.items.values()) {
      if (!lights.length || item.off) continue;
      const n = lights.length;
      const center = [0, 1, 2].map((i) => lights.reduce((sum, l) => sum + l.position[i], 0) / n);
      const m = holder.matrix.elements;
      const position = [0, 1, 2].map((r) => m[r] * center[0] + m[4 + r] * center[1] + m[8 + r] * center[2] + m[12 + r]);
      list.push({ id: item.id, room, position, power: lights.reduce((sum, l) => sum + l.power, 0), kelvin: lights[0].kelvin, down: lights.every((l) => l.down) });
    }
    const seen = new Set();
    for (const r of this.data.rooms) {
      if (seen.has(zoneKey(r)) || !r.over) continue;
      seen.add(zoneKey(r));
      const room = this.roomOf.get(r.id);
      ceilingLamps(this.data, r).forEach((lamp, i) => list.push({ id: `over:${zoneKey(r)}:${i}`, room, ...lamp }));
    }
    return list;
  }

  proxies(closed) {
    return proxiesOf(this, closed);
  }

  /** Сетки выбранного элемента для контура. */
  meshesOf(selection) {
    return meshesOf(this.scene, selection);
  }

  // --- створки ------------------------------------------------------------

  /** Открывает или закрывает часть предмета. @returns {boolean | null} открыта ли она теперь */
  toggle(key, part = null) {
    const list = this.motions.get(key);
    if (!list) return null;
    const chosen = part === null ? list : linked(list, part);
    const goal = chosen.every((m) => m.goal < 0.5) ? 1 : 0;
    chosen.forEach((m) => (m.goal = goal));
    return goal === 1;
  }
  /** Двигает створки. @returns {number} 0 — всё стоит, 1 — только крутится, 2 — створки в ходу */
  animate(seconds) {
    let busy = 0;
    for (const list of this.motions.values()) {
      let moved = false;
      for (const m of list) {
        const { state } = m;
        busy = Math.max(busy, advance(m, seconds));
        if (m.state === state) continue;
        pose(m);
        moved = true;
      }
      if (moved) reveal(list);
      if (list.shades && moved && list.every((m) => m.state === m.goal)) this.settled = true;
    }
    return busy;
  }
  isOpen(key) {
    const list = this.motions.get(key)?.filter((m) => !m.part.motion.inside);
    const doors = list?.filter((m) => m.part.motion.door);
    return (doors?.length ? doors : list)?.some((m) => m.goal > 0.5) ?? true;
  }

  /** Включает свечение плафонов и экранов. */
  setGlow(lamps, screens) {
    for (const material of this.library.materials.values()) if (material.userData.glow) material.emissiveIntensity = material.userData.glow * (material.userData.lamp ? lamps : screens);
  }
  /** Освобождает модели и материалы, которых больше нет в сцене. */
  sweep() {
    const { materials, geometries } = inUse(this.scene);
    this.library.sweep(materials);
    const idle = [...this.models].filter(([, { model }]) => !geometriesOf(model).some((g) => geometries.has(g)));
    for (const [key, { model }] of idle.sort((a, b) => a[1].used - b[1].used).slice(0, Math.max(0, idle.length - 24))) {
      geometriesOf(model).forEach((g) => g.dispose());
      this.models.delete(key);
    }
  }
  dispose() {
    Object.values(this.groups).forEach(release);
    this.models.forEach(({ model }) => geometriesOf(model).forEach((g) => g.dispose()));
    this.rooms.forEach((r) => r.dispose());
    this.ground.geometry.dispose();
    this.ground.material.dispose();
  }
}
