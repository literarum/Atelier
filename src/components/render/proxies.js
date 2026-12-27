/** Упрощённая квартира для расчёта света: комната → раскрашенные плоскости и блоки. */
import { COLORS } from "../../core/constants.js";
import { SURFACE_MAP } from "../../data/surfaces.js";
import { ceilingHeight } from "../../services/ceiling.js";
import { floorLevel } from "../../services/zones.js";
import { boxProxy, tint } from "./room-light.js";
import { cornerReach, flat, openTips, wallFaces, wallGeometry } from "./shell.js";
import { barriers } from "./barriers.js";

const TABLES = new Set(["table", "nesting", "cornerdesk", "vanity"]);
const AIRY = new Set(["rug", "garland", "electric", "device", "picture", "shower", "curtain", "pendant", "chair", "stool", "plant", "coatrack", "faucet", "towelrail", "bike", "gym"]);
export const LIGHTS = new Set(["pendant", "ceilinglamp", "floorlamp", "tablelamp", "sconce", "garland"]);

export function proxiesOf(stage, closed) {
  const { data } = stage;
  const { settings: s } = data;
  const shells = new Map([[stage.outside, []]]);
  const put = (room, geometry) => {
    if (!shells.has(room)) shells.set(room, []);
    shells.get(room).push(geometry);
  };
  for (const r of data.rooms) {
    const room = stage.roomOf.get(r.id);
    put(room, tint(flat([r], floorLevel(r), true, [0, 0]), r.color, 0.9));
    if (closed && room !== stage.outside) put(room, tint(flat([r], ceilingHeight(s, r), false, [0, 0]), r.ceiling?.color ?? "#f4f3ef"));
  }
  const faces = new Map(wallFaces(data).map((f) => [`${f.wall.id}:${f.side}`, f]));
  const solid = s.walls ? stage.walls.filter((w) => !w.balconyExterior) : [];
  const reach = cornerReach(solid, s);
  for (const wall of solid) {
    const g = wallGeometry(wall, stage.openings, s, s.wallHeight, { reach: reach.get(wall), tips: openTips(solid, wall) });
    let inner = stage.outside;
    for (const side of [-1, 1]) {
      const face = faces.get(`${wall.id}:${side}`);
      const room = (face && stage.roomOf.get(face.room.id)) ?? stage.outside;
      if (room !== stage.outside) inner = room;
      put(room, tint(g.faces[side], face?.finish.color ?? COLORS.wall, 0.95));
    }
    put(inner, tint(g.body, COLORS.wall));
  }
  for (const { userData } of stage.groups.openings?.children ?? []) if (userData.plug) put(stage.outside, tint(userData.plug(), "#000000", 0));
  for (const [room, geometry] of barriers(stage)) put(room, geometry);
  for (const { item, spec, room } of stage.items.values()) {
    if (item.h === undefined || AIRY.has(spec.model[0]) || LIGHTS.has(spec.model[0])) continue;
    const main = spec.mats[spec.main ?? "main"];
    const color = main?.color ?? SURFACE_MAP.get(main?.id ?? main)?.color ?? item.color;
    put(room, boxProxy(item, color, TABLES.has(spec.model[0]) ? "top" : "solid"));
  }
  return shells;
}
