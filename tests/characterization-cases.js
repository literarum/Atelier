/**
 * Набор детерминированных сценариев доменной логики.
 * Один и тот же код прогоняется по исходному монолиту (так получен fixtures/golden.json)
 * и по модулям из src/services — результаты обязаны совпасть.
 */
const seeded = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const attempt = (fn) => {
  try {
    return { ok: JSON.parse(JSON.stringify(fn())) };
  } catch (error) {
    return { error: error.message };
  }
};
const dropTimestamp = (project) => {
  if (project.meta?.calibration) delete project.meta.calibration.at;
  return project;
};

export function cases(api, project = api.INITIAL) {
  const random = seeded(8);
  const between = (a, b) => Math.round((a + random() * (b - a)) * 1000) / 1000;
  const walls = api.generateWalls(project.rooms);
  const furniture = Array.from({ length: 60 }, (_, i) => {
    const preset = api.CATALOG[i % api.CATALOG.length];
    return {
      id: `t${i}`, type: preset.type, x: between(-0.5, 9.6), y: between(-1, 5.4),
      w: preset.w, d: preset.d, h: preset.h, rotation: Math.floor(random() * 24) * 15,
      color: preset.color, locked: false,
    };
  });
  return {
    walls,
    zones: api.zoneRows(project),
    area: [api.indoorArea(project.rooms), api.uniqueZones(project.rooms), api.clearFloor(project)],
    bounds: api.bounds(project.rooms),
    blocks: walls.map((wall) => api.wallBlocks(wall, project, 1)),
    sweeps: project.openings.filter((o) => o.kind === "door").map(api.doorSweep),
    openings: project.openings.map((o) => api.checkOpening(o, walls, project.openings)),
    openingErrors: [
      { width: 0.2 }, { at: 0.1 }, { sill: 0.3 }, { leafWidth: 0.9 }, { hinge: "middle" }, { coord: 1 },
    ].map((patch) => api.checkOpening({ ...project.openings[1], ...patch }, walls, project.openings)),
    nearest: Array.from({ length: 25 }, () => api.wallAtPoint(between(-1, 10), between(-1, 6), walls)),
    furniture: furniture.map((o) => ({
      corners: api.corners(o),
      footprint: api.footprint(o),
      inside: api.insideUnion(o, project.rooms),
      walls: walls.filter((wall) => api.wallCollision(o, wall, project)).length,
      doors: api.conflictsDoor(o, project).map((p) => p.id),
      overlap: furniture.filter((p) => p !== o && api.obbOverlap(o, p, 0.015)).map((p) => p.id),
    })),
    placement: api.CATALOG.flatMap((preset) => project.rooms.slice(0, 6).map((room) => {
      const o = { id: "new", type: preset.type, w: preset.w, d: preset.d, h: preset.h, rotation: 0 };
      return [api.findPlacement(o, room, project), o.x, o.y];
    })),
    calibration: [[9.3, 9.15], [9.3, 9.15, 5, 4.94], [100, 1], [Number.NaN, 1]].map((args) =>
      attempt(() => dropTimestamp(api.calibratedData(project, ...args)))),
    boundary: [["x", 3.02, 3.1], ["y", 4.94, 5.05], ["x", 3.02, 5.9], ["x", 1, 2], ["z", 0, 1]].map((args) =>
      attempt(() => api.shiftBoundary(project, ...args))),
    shades: ["#7c999a", "#000000", "bad"].flatMap((c) => [0.83, 1.1].map((k) => api.shade(c, k))),
  };
}
