/** «Пирог» пола в разрезе: слои открыты уступами, чтобы было видно, что под чем лежит. */

/** Трубы или кабель змейкой: шаг по глубине, повороты дугой. */
function snake(k, slot, { x0, x1, d, y, r, step }) {
  const n = Math.max(2, Math.floor((d - 0.06) / step));
  const z0 = -((n - 1) * step) / 2;
  const points = [];
  for (let i = 0; i < n; i++) {
    const [from, to] = i % 2 ? [x0, x1] : [x1, x0];
    const z = z0 + i * step;
    points.push([from, y, z], [to, y, z]);
    if (i === n - 1) continue;
    const way = i % 2 ? 1 : -1;
    for (let j = 1; j < 8; j++) {
      const a = (j / 8) * Math.PI;
      points.push([to + way * Math.sin(a) * step * 0.5, y, z + (step / 2) * (1 - Math.cos(a))]);
    }
  }
  k.tube(slot, points, r, { sides: 12 });
  return points;
}
/** Кладочная сетка из прутков. */
function mesh(k, x0, x1, d, y) {
  for (let x = x0 + 0.02; x < x1; x += 0.05) k.tube("steel", [[x, y, -d / 2 + 0.01], [x, y, d / 2 - 0.01]], 0.0016, { sides: 6 });
  for (let z = -d / 2 + 0.02; z < d / 2; z += 0.05) k.tube("steel", [[x0 + 0.004, y + 0.003, z], [x1, y + 0.003, z]], 0.0016, { sides: 6 });
}

function waterPipe(k, p, { open, step, d, y, screed }) {
  const r = Math.min(0.008, screed * 0.24);
  const pipe = p.mesh === false ? y + r : y + r + 0.0062;
  const pitch = Math.min(p.pitch ?? 0.09, d / 2 - 0.04);
  snake(k, "pipered", { x0: open + Math.min(step * 0.9, pitch / 2 + 0.03), x1: open + step * 1.05, d, y: pipe, r, step: pitch });
}
function cableMat(k, p, { shell, step, d, y }) {
  k.box("mesh", [shell + step * 0.5, y + 0.0006, 0], [step * 0.94, 0.0008, d - 0.03], 0);
  snake(k, "pipered", { x0: shell + 0.05, x1: shell + step * 1.02, d: d - 0.02, y: y + 0.0024, r: 0.0019, step: p.pitch ? p.pitch * 0.6 : 0.08 });
}
function heatFilm(k, { shell, step, d, y }) {
  k.box("black", [shell + step * 0.52, y + 0.0002, 0], [step * 0.98, 0.0008, d - 0.03], 0);
  for (const z of [-1, 1]) k.box("copper", [shell + step * 0.52, y + 0.0008, z * (d / 2 - 0.03)], [step * 0.98, 0.0005, 0.012], 0);
  for (let x = shell + 0.02; x < shell + step - 0.005; x += 0.018) k.box("dark", [x, y + 0.0008, 0], [0.012, 0.0004, d - 0.1], 0);
}

/** Плитка либо доска. */
function covering(k, { w, d, y, top, cut }, tile) {
  const x0 = -w / 2 + cut;
  const wide = w / 2 - x0;
  const [nx, nz] = tile ? [Math.max(1, Math.round(wide / 0.2)), Math.max(1, Math.round(d / 0.2))] : [1, Math.max(2, Math.round(d / 0.14))];
  const gap = tile ? 0.002 : 0.0006;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.box("main", [x0 + (wide * (i + 0.5)) / nx, y, -d / 2 + (d * (j + 0.5)) / nz], [wide / nx - gap, top, d / nz - gap], 0.0008, { grain: "x" });
}

/**
 * heat: none, water (труба в стяжке), cable (мат в клее), film (плёнка под ламинатом).
 * finish: tile, board, none; insulate — утеплитель; mesh — сетка; damper — демпферная лента у стены.
 */
export function layers(k, { w, d, h }, p) {
  const heat = p.heat ?? "water";
  const film = heat === "film";
  const finish = film && p.finish !== "none" ? "board" : p.finish ?? "tile";
  const slab = h * 0.3;
  const foam = p.insulate === false ? 0 : h * 0.22;
  const top = finish === "none" ? 0 : 0.01;
  const glue = finish === "tile" ? 0.008 : 0.003;
  const screed = h - slab - foam - top - glue;
  // Каждый слой короче нижнего на один уступ.
  const levels = [slab, foam, screed, glue, top].filter(Boolean).length;
  const step = (w * 0.7) / Math.max(1, levels - 1);
  let [y, cut] = [0, 0];
  const layer = (slot, tall, options) => {
    k.box(slot, [cut / 2, y, 0], [w - cut, tall, d], 0.0015, { grain: "x", ...options });
    y += tall;
    cut += step;
    return -w / 2 + cut - step;
  };
  layer("base", slab);
  if (foam) {
    const x0 = layer("pipeblue", foam);
    // Плиты утеплителя с замком: стыки видны на открытой части.
    k.box("dark", [x0 + step * 0.5, y - 0.0012, 0], [0.0018, 0.0016, d - 0.004], 0);
  }
  const open = -w / 2 + cut - step;
  if (p.mesh !== false) mesh(k, open + 0.02, open + step * 1.02, d, y + 0.0016);
  if (heat === "water") waterPipe(k, p, { open, step, d, y, screed });
  const shell = layer("accent", screed);
  if (heat === "cable") cableMat(k, p, { shell, step, d, y });
  if (film) heatFilm(k, { shell, step, d, y });
  layer(finish === "tile" ? "print" : "paper", glue);
  if (top) covering(k, { w, d, y, top, cut }, finish === "tile");
  if (p.damper !== false) k.box("leaf", [w / 2 + 0.004, slab, 0], [0.008, h - slab + 0.012, d], 0.002);
}
