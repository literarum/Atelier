/** Автообзор: какие комнаты и предметы показать, где встать и куда смотреть. Движение и действия выполняет 3D. */
import { clamp, fmt } from "../core/utils.js";
import { itemName } from "../data/catalog.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { TOUR_CHOICES, TOUR_FLAGS, TOUR_PRESETS, TOUR_RANGES, TOUR_USUAL } from "../data/tour-options.js";
import { POINT_KINDS } from "../data/utilities.js";
import { ceilingHeight } from "./ceiling.js";
import { costOf } from "./cost.js";
import { modelOf } from "./furnish.js";
import { contains } from "./geometry.js";
import { openingCenter, pointAt } from "./lines.js";
import { openingName } from "./openings.js";
import { RouteGrid } from "./route.js";
import { roomSlots } from "./slots.js";
import { activeOpenings } from "./walls.js";
import { isBalcony, mainPart, zoneArea, zoneKey, zoneParts } from "./zones.js";

const kinds = new Map(POINT_KINDS.map((k) => [k.id, k]));
const mm = (v) => Math.round(v * 1000);
const DEGREE = Math.PI / 180;

/** Настройки из сохранённых данных: неверное значение заменяется обычным. */
export function tourOptions(saved = {}) {
  const out = { ...TOUR_USUAL };
  for (const [key, [min, max]] of Object.entries(TOUR_RANGES)) if (Number.isFinite(saved[key])) out[key] = clamp(saved[key], min, max);
  for (const [key, [, list]] of Object.entries(TOUR_CHOICES)) if (list.some(([id]) => id === saved[key])) out[key] = saved[key];
  for (const [key] of TOUR_FLAGS) if (typeof saved[key] === "boolean") out[key] = saved[key];
  if (Array.isArray(saved.skip)) out.skip = saved.skip.filter((id) => typeof id === "string");
  return out;
}
export const presetOf = (options) => TOUR_PRESETS.find(([, , , set]) => Object.keys(set).every((key) => key === "skip" || key === "start" || set[key] === options[key]))?.[0] ?? "own";

/** Насколько предмет заметен: 1 — крупный, 2 — обычный, 3 — мелочь. */
export function weightOf(o) {
  const [w, d, h] = [o.w, o.d, o.h].map((v) => v || 0.01);
  const flat = Math.max(w * h, d * h, w * d * 0.6);
  return w * d * h > 0.18 || flat > 0.9 ? 1 : flat > 0.09 || w * d * h > 0.02 ? 2 : 3;
}

/**
 * @param free (x, y, radius) → можно ли там стоять при открытых дверях
 * @param parts (key) → {fronts, run}: сколько дверец у предмета и включается ли он
 * @returns {{stops, grid, seconds}}
 */
export function planTour(data, options, { free, parts, selected = null }) {
  const grid = new RouteGrid(data.rooms, free);
  const prices = pricesOf(data);
  const skip = new Set(options.skip);
  const zones = [...new Set(data.rooms.map(zoneKey))].map((key) => data.rooms.find((r) => zoneKey(r) === key))
    .map((r) => mainPart(data.rooms, r)).filter((r) => !skip.has(zoneKey(r)) && (options.balcony || !isBalcony(r)));
  const first = options.start === "here" && selected ? mainPart(data.rooms, selected) : null;
  let from = first ? [first.x + first.w / 2, first.y + first.d / 2] : entry(data) ?? centre(zones[0] ?? data.rooms[0]);
  const stops = [];
  const seen = new Set();
  const left = new Set(zones);
  while (left.size) {
    const { cost } = grid.spread(from);
    const near = (room) => Math.min(...zoneParts(data.rooms, room).map((r) => distanceTo(grid, cost, r)));
    const next = first && left.has(first) && left.size === zones.length ? first : [...left].map((r) => [near(r), r]).sort((a, b) => a[0] - b[0])[0];
    const room = Array.isArray(next) ? next[1] : next;
    left.delete(room);
    // В закрытую мебелью комнату не войти: о ней говорится только в сообщении.
    if (Array.isArray(next) && !Number.isFinite(next[0])) continue;
    const list = roomStops({ data, options, grid, cost, room, from, parts, prices, seen });
    stops.push(...list);
    if (list.length) from = list.at(-1).eye;
  }
  const seconds = stops.reduce((sum, s, i) => sum + stopSeconds(s, options) + Math.hypot(...[0, 1].map((k) => s.eye[k] - (stops[i - 1]?.eye ?? s.eye)[k])) * 1.25 / options.pace, 0);
  return { stops, grid, seconds: seconds * (options.light === "both" ? 2 : 1), missed: zones.filter((r) => !stops.some((s) => s.room === zoneKey(r))).map((r) => r.name) };
}
const centre = (r) => [r.x + r.w / 2, r.y + r.d / 2];

/** Место сразу за входной дверью. */
function entry(data) {
  for (const o of activeOpenings(data)) {
    if (o.kind !== "door") continue;
    const sides = [-0.7, 0.7].map((v) => pointAt(o, o.at, v));
    const inside = sides.filter(([x, y]) => data.rooms.some((r) => contains(r, x, y)));
    if (inside.length === 1) return inside[0];
  }
  return null;
}
function distanceTo(grid, cost, r) {
  let best = Infinity;
  for (let i = 0; i < 25; i++) {
    const at = [r.x + (r.w * ((i % 5) + 0.5)) / 5, r.y + (r.d * (Math.floor(i / 5) + 0.5)) / 5];
    const [c, l] = [Math.round((at[0] - grid.x) / 0.1), Math.round((at[1] - grid.y) / 0.1)];
    best = Math.min(best, cost[l * grid.columns + c] ?? Infinity);
  }
  return best;
}
export const stopSeconds = (stop, { dwell }) => (stop.kind === "around" ? stop.seconds : dwell * stop.weight + stop.acts.reduce((s, a) => s + (a === "run" ? dwell + 1.5 : dwell * 0.6 + 1.6), 0));

function pricesOf(data) {
  const prices = new Map();
  for (const line of costOf(data).lines) {
    if (!line.ref || line.off || !line.sum) continue;
    const key = `${line.ref.kind}:${line.ref.id}`;
    prices.set(key, (prices.get(key) ?? 0) + line.sum);
  }
  return prices;
}

const meta = (...list) => list.filter(Boolean).join(" · ");
const priceOf = (prices, key) => (prices.has(key) ? `${fmt(prices.get(key), 0)} ₽` : "");

/** Какие створки открыть у предмета и включить ли его. */
function actsOf(own, options) {
  const fronts = options.fronts === "none" || !own.fronts ? [] : options.fronts === "whole" ? ["open"] : Array.from({ length: own.fronts }, (_, i) => i);
  return options.run && own.run ? [...fronts, "run"] : fronts;
}
function objectTargets({ data, options, parts, prices }, inside, height) {
  if (!data.settings.furniture || !options.items) return [];
  return data.objects.filter((o) => inside([o.x, o.y]) && weightOf(o) <= options.items).map((o) => {
    const z = o.z ?? 0;
    const acts = actsOf(parts(`object:${o.id}`), options);
    const lamp = z > 1.7;
    const turn = o.rotation * DEGREE;
    return {
      kind: "object", id: o.id, at: [o.x, o.y], look: [o.x, clamp(z + o.h * 0.55, 0.05, height), o.y], acts, weight: [1.2, 0.9, 0.6][weightOf(o) - 1],
      ideal: clamp(Math.max(o.w * 0.8, o.h * 0.7) + 0.55, 0.75, 2.4) + (lamp ? 0.5 : o.d / 2) + (acts.length ? 0.35 : 0), facing: lamp || modelOf(o)[0] === "table" ? null : [-Math.sin(turn), Math.cos(turn)],
      title: itemName(o), meta: meta(`${mm(o.w)} × ${mm(o.d)} × ${mm(o.h)} мм`, z > 0.05 && z + o.h >= 0.02 ? `низ на ${mm(z)} мм` : "", priceOf(prices, `object:${o.id}`)),
    };
  });
}
/** Что сделать с окном или дверью: открыть целиком, каждую створку по очереди или только посмотреть. */
function openingActs(fronts, window, mode) {
  if (!fronts || (window && mode === "look")) return [];
  return window && mode === "each" ? Array.from({ length: fronts }, (_, i) => i) : ["open"];
}
function openingTargets({ data, options, parts, prices, seen }, inside) {
  const targets = [];
  for (const o of activeOpenings(data)) {
    const window = o.kind === "window";
    const key = `opening:${o.id}`;
    if (seen.has(key) || (window ? options.windows === "none" : options.doors !== "stop")) continue;
    const middle = openingCenter(o);
    const side = [-0.3, 0.3].map((v) => pointAt(o, o.at, v)).find(inside);
    if (!side) continue;
    seen.add(key);
    targets.push({
      kind: "opening", id: o.id, at: side, look: [middle[0], o.sill + o.height * 0.5, middle[1]], acts: openingActs(parts(key).fronts, window, options.windows), weight: 0.8, ideal: 1.35,
      facing: [0, 1].map((k) => (side[k] - middle[k]) / 0.3), title: openingName(o), meta: meta(`${mm(o.width)} × ${mm(o.height)} мм`, priceOf(prices, key)),
    });
  }
  return targets;
}
function pointTargets({ data, options, seen }, inside) {
  if (!options.points || !data.settings.utilities) return [];
  const targets = [];
  for (const p of data.points) {
    const face = [Math.sin(p.rotation * DEGREE) * -0.12, Math.cos(p.rotation * DEGREE) * 0.12];
    const kind = kinds.get(p.kind);
    if (!kind || !(inside([p.x, p.y]) || inside([p.x + face[0], p.y + face[1]])) || seen.has(`point:${p.id}`)) continue;
    seen.add(`point:${p.id}`);
    const height = p.height ?? kind.height ?? 0.3;
    targets.push({ kind: "point", id: p.id, at: [p.x + face[0], p.y + face[1]], look: [p.x, height, p.y], acts: [], weight: 0.5, ideal: 0.95, facing: [face[0] / 0.12, face[1] / 0.12],
      title: p.name || kind.name, meta: meta(`${mm(height)} мм от пола`, p.note) });
  }
  return targets;
}
/** Обзор комнаты с порога и показ отделки. */
function overview({ data, options, room }, own, door, height) {
  const zone = zoneKey(room);
  const aim = centre(room);
  const stops = [];
  if (options.around > 0) stops.push({
    kind: "around", id: room.id, room: zone, eye: door, look: [aim[0], 1.35, aim[1]], sweep: sweepOf(own, door), seconds: options.around, acts: [], weight: 1, title: room.name,
    meta: meta(`${fmt(zoneArea(data.rooms, room))} м²`, isBalcony(room) ? "" : `потолок ${fmt(height)} м`),
  });
  if (!options.finishes) return stops;
  for (const [target, look] of [["floor", [aim[0], 0, aim[1]]], ["finish", null], ["ceiling", [aim[0], height, aim[1]]]]) {
    if (isBalcony(room) && target === "ceiling") continue;
    const row = roomSlots(room).find((r) => r.target === target);
    stops.push({ kind: "finish", id: room.id, room: zone, eye: door, look: look ?? wallAhead(own, door, aim), acts: [], weight: 0.8, title: `${row.label}: ${room.name}`, meta: SURFACE_MAP.get(row.id)?.name ?? "" });
  }
  return stops;
}
/** Ближайшее следующее: комната обходится без метаний из угла в угол. */
function inOrder(targets, from, spot) {
  const stops = [];
  let here = from;
  while (targets.length) {
    const near = (t) => Math.hypot(t.at[0] - here[0], t.at[1] - here[1]);
    const i = targets.reduce((best, t, k) => (near(t) < near(targets[best]) ? k : best), 0);
    const [{ ideal, facing, at: _at, ...stop }] = targets.splice(i, 1);
    const eye = spot([stop.look[0], stop.look[2]], ideal, facing);
    if (!eye) continue;
    stops.push({ ...stop, eye });
    here = eye;
  }
  return stops;
}
function roomStops(job) {
  const { data, options, grid, cost, room, from } = job;
  const own = zoneParts(data.rooms, room);
  const door = nearestSpot(grid, cost, own, from);
  if (!door) return [];
  const inside = ([x, y]) => own.some((r) => contains(r, x, y));
  const height = ceilingHeight(data.settings, room);
  const targets = [...objectTargets(job, inside, height), ...openingTargets(job, inside), ...pointTargets(job, inside)];
  const spot = (look, ideal, facing) => standAt({ grid, cost, inside, look, ideal: ideal * options.near, facing });
  return [...overview(job, own, door, height), ...inOrder(targets, door, spot).map((stop) => ({ ...stop, room: zoneKey(room) }))];
}

/** Первая достижимая клетка комнаты с шагом внутрь от порога. */
function nearestSpot(grid, cost, parts, from) {
  let best = null;
  for (let i = 0; i < cost.length; i++) {
    if (!Number.isFinite(cost[i])) continue;
    const [x, y] = grid.point(i);
    const part = parts.find((r) => contains(r, x, y));
    if (!part) continue;
    const edge = Math.min(x - part.x, part.x + part.w - x, y - part.y, part.y + part.d - y);
    const rank = cost[i] + Math.max(0, Math.min(0.55, part.w / 3, part.d / 3) - edge) * 60 + (grid.cells[i] === 1 ? 4 : 0) + Math.hypot(x - from[0], y - from[1]);
    if (!best || rank < best.rank) best = { rank, at: [x, y] };
  }
  return best?.at ?? null;
}
/** Куда повернуть голову, чтобы увидеть всю комнату: углы от левого к правому. */
function sweepOf(parts, [x, y]) {
  const [cx, cy] = centre(parts.reduce((a, b) => (b.w * b.d > a.w * a.d ? b : a)));
  const middle = Math.atan2(cx - x, -(cy - y));
  const turns = parts.flatMap((r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.d], [r.x + r.w, r.y + r.d]]).filter(([a, b]) => Math.hypot(a - x, b - y) > 0.9).map(([a, b]) => {
    const turn = Math.atan2(a - x, -(b - y)) - middle;
    return Math.atan2(Math.sin(turn), Math.cos(turn));
  });
  return [middle, clamp(Math.min(...turns, -0.3) * 0.85, -2.4, 0), clamp(Math.max(...turns, 0.3) * 0.85, 0, 2.4)];
}
const wallAhead = (parts, eye, aim) => {
  const [dx, dy] = [aim[0] - eye[0], aim[1] - eye[1]];
  const length = Math.hypot(dx, dy) || 1;
  let t = length;
  while (t < 12 && parts.some((r) => contains(r, eye[0] + (dx / length) * t, eye[1] + (dy / length) * t))) t += 0.1;
  return [eye[0] + (dx / length) * t, 1.3, eye[1] + (dy / length) * t];
};
/** Лучшее место перед предметом: спереди, не вплотную и не за стеной. */
function standAt({ grid, cost, inside, look, ideal, facing }) {
  let best = null;
  const [cx, cy] = [Math.round((look[0] - grid.x) / 0.1), Math.round((look[1] - grid.y) / 0.1)];
  for (let dy = -32; dy <= 32; dy++) for (let dx = -32; dx <= 32; dx++) {
    const [c, l] = [cx + dx, cy + dy];
    if (c < 0 || l < 0 || c >= grid.columns || l >= grid.rows) continue;
    const i = l * grid.columns + c;
    if (!Number.isFinite(cost[i])) continue;
    const at = grid.point(i);
    if (!inside(at)) continue;
    const [ox, oy] = [at[0] - look[0], at[1] - look[1]];
    const distance = Math.hypot(ox, oy);
    if (distance < 0.25) continue;
    const front = facing ? (ox * facing[0] + oy * facing[1]) / distance : 0.6;
    const rank = Math.abs(distance - ideal) * (distance < ideal ? 1.4 : 1) + (1 - front) * 0.9 + (grid.cells[i] === 1 ? 0.12 : 0);
    if (best && rank >= best.rank) continue;
    if (![0.25, 0.5, 0.75].every((k) => inside([look[0] + ox * k, look[1] + oy * k]))) continue;
    best = { rank, at };
  }
  return best?.at ?? null;
}
