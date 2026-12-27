/**
 * Сколько розеток нужно помещению и где их ставить нельзя: СП 256.1325800.2016, раздел 15.
 * Для своей квартиры это ориентир, а не запрет: нормы написаны для проектов зданий.
 */
import { sum } from "../core/utils.js";
import { modelOf } from "./furnish.js";
import { facesOf, wallFaces } from "./faces.js";
import { pointAt } from "./lines.js";
import { wallThickness } from "./walls.js";
import { isBalcony, mainPart, zoneArea, zoneKey } from "./zones.js";

/** Гнёзд в блоке. На кухне считают каждое, в жилой комнате сдвоенная розетка — одна. */
const GANGS = { socket2: 2, socket3: 3, socket4: 4 };
const KINDS = [["bath", /с\/у|сануз|ванн|душ|туалет|уборн/i], ["kitchen", /кух/i], ["hall", /прихож|коридор|холл/i], ["store", /кладов|гардероб|постирочн|тамбур|котельн/i]];
export const roomKind = (room) => (isBalcony(room) ? "balcony" : (KINDS.find(([, words]) => words.test(room.name)) ?? ["living"])[0]);

/** Наименьшее число розеток: комната — одна на 3 м периметра, коридор — одна на 10 м², кухня — четыре. */
function wanted(data, room) {
  const kind = roomKind(room);
  if (kind === "kitchen") return [4, "для кухни"];
  if (kind === "hall") return [Math.ceil(zoneArea(data.rooms, room) / 10 - 0.001), "по одной на 10 м² коридора"];
  if (kind !== "living") return [0, ""];
  return [Math.ceil(sum(facesOf(wallFaces(data), room), (f) => f.length) / 3 - 0.001), "по одной на 3 м периметра, сдвоенная считается за одну"];
}
/** @param sockets точки-розетки с их помещением: [{point, room}] @returns [{room, need, have, why}] по каждой зоне, где есть норма */
export function socketNorms(data, sockets) {
  return data.rooms.filter((r) => mainPart(data.rooms, r) === r).flatMap((room) => {
    const [need, why] = wanted(data, room);
    const own = sockets.filter((s) => s.room && zoneKey(s.room) === zoneKey(room));
    const have = sum(own, ({ point }) => (roomKind(room) === "kitchen" ? GANGS[point.kind] ?? 1 : 1));
    return need ? [{ room, need, have, why }] : [];
  });
}

/** Мойки и раковины: середина, половина ширины и направление вдоль стены. */
function sinks(data) {
  return data.objects.flatMap((o) => {
    const [name] = modelOf(o);
    if (name === "basin" || name === "sink") return [{ o, at: 0, half: o.w / 2 }];
    if (name !== "kitchenrun") return [];
    let left = -o.w / 2;
    return (o.modules ?? []).flatMap((m) => {
      left += m.w;
      return m.kind === "sink" ? [{ o, at: left - m.w / 2, half: m.w / 2 }] : [];
    });
  });
}
/** Розетка прямо над мойкой или под ней: пункт 15.30. */
export function atSink(data, p) {
  return sinks(data).some(({ o, at, half }) => {
    const a = (o.rotation * Math.PI) / 180;
    const [dx, dy] = [p.x - o.x, p.y - o.y];
    const across = -dx * Math.sin(a) + dy * Math.cos(a);
    return Math.abs(dx * Math.cos(a) + dy * Math.sin(a) - at) < half - 0.001 && Math.abs(across) < o.d / 2 + 0.12;
  });
}

/** От розеток, выключателей и щита до газовой трубы — не меньше полуметра: ПУЭ, п. 7.1.50. */
const GAS = 0.5;
/** Газовый вывод ближе допустимого; труба идёт по высоте, поэтому расстояние считается в плане. roomOf — чтобы не считать газ за стеной. */
export const nearGas = (data, p, roomOf = () => null) =>
  data.points.some((g) => g.kind === "gas" && Math.hypot(g.x - p.x, g.y - p.y) < GAS - 0.001 && roomOf(data, g)?.id === roomOf(data, p)?.id);

/** Свободные места у стен помещения: не в проёме и не в углу. @returns [{x, y, room}] */
export function wallSpots(data, room, step = 0.3) {
  return facesOf(wallFaces(data), room).flatMap((f) => f.spans.flatMap(([a, b]) => {
    const list = [];
    for (let s = a + 0.25; s <= b - 0.25 + 1e-6; s += step) {
      if (f.openings.some((o) => Math.abs(o.at - s) < o.width / 2 + 0.15)) continue;
      const [x, y] = pointAt(f.wall, s, (f.side * wallThickness(f.wall, data.settings)) / 2);
      list.push({ x, y, room: f.room });
    }
    return list;
  }));
}
