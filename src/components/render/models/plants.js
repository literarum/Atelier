/** Горшки и растения. */
import { curve } from "../geometry.js";

const TAU = Math.PI * 2;
/** Повторяемая псевдослучайность: растение при каждом открытии одно и то же. */
const dice = (seed) => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 374761393) >>> 0) / 4294967296;

/** Кашпо: форма зависит от kind. */
function pot(k, kind, r, h, slot = "main") {
  const profiles = {
    cone: [[0, 0], [r * 0.66, 0], [r * 0.68, 0.004], [r * 0.985, h - 0.004], [r * 0.98, h], [r * 0.9, h], [r * 0.88, h - 0.03]],
    ball: [[0, 0], [r * 0.5, 0], [r * 0.54, 0.004], [r * 0.95, h * 0.4], [r, h * 0.6], [r * 0.88, h * 0.94], [r * 0.86, h], [r * 0.78, h], [r * 0.78, h - 0.03]],
    cylinder: [[0, 0], [r * 0.98, 0], [r, 0.004], [r, h - 0.003], [r * 0.985, h], [r * 0.91, h], [r * 0.9, h - 0.03]],
    terracotta: [[0, 0], [r * 0.62, 0], [r * 0.64, 0.003], [r * 0.88, h * 0.76], [r * 0.985, h * 0.765], [r, h * 0.99], [r * 0.99, h], [r * 0.87, h], [r * 0.85, h - 0.03]],
  };
  k.lathe(slot, [0, 0, 0], profiles[kind] ?? profiles.cone, { sides: 64, smooth: kind === "ball" ? 5 : 0 });
  k.lathe("soil", [0, h - 0.026, 0], [[r * 0.89, 0], [r * 0.6, 0.006], [0, 0.009]], { sides: 32 });
}

/** Лист: изогнутая пластина с продольной складкой. */
function leaf(k, length, width, { bend = 0.6, fold = 0.25, cut = 0, wave = 0, slot = "leaf", tip = 1.5 } = {}) {
  // Узкому и мелкому листу частая сетка не нужна: на пальме их сотни.
  const grid = cut ? [40, 6] : width < 0.02 ? [9, 2] : length < 0.07 ? [8, 4] : [12, 4];
  k.sheet(
    slot,
    [0, 0, 0],
    (u, v) => {
      const s = (v - 0.5) * 2;
      let half = (width / 2) * Math.sin(Math.PI * Math.min(1, u ** 0.8 * 0.985 + 0.012)) ** (u > 0.5 ? tip * 0.62 : 0.72);
      if (cut) half *= 1 - cut * Math.max(0, Math.sin(u * 26)) ** 3 * Math.min(1, Math.abs(s) * 1.6);
      const a = bend * u;
      const out = (length * Math.sin(a)) / (bend || 1);
      return [s * half, (length * (1 - Math.cos(a))) / -(bend || 1) + Math.abs(s) * half * fold + wave * Math.sin(u * 18 + s) * Math.abs(s), out];
    },
    ...grid,
    [length, width],
  );
}

export const spray = (k, n, seed, build) => {
  const r = dice(seed);
  for (let i = 0; i < n; i++) build(i, r);
};

/** Кашпо на деревянной подставке: четыре стойки, крестовина под дном и обруч у верха. */
function onStand(k, o, { stand: _stand, ...p }) {
  // У ампельного чаша и без подставки висит на высоте: стойки доходят до неё, шнуры не нужны.
  const hung = p.kind === "hanging";
  const lift = hung ? o.h * 0.45 : Math.min(0.2, o.h * 0.2);
  const inner = hung ? o : { ...o, h: o.h - lift };
  const potH = p.potH ?? Math.min(inner.h * 0.3, 0.34);
  const potR = p.potR ?? Math.min(o.w * 0.31, potH * 0.62);
  const r = potR + 0.014;
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * TAU;
    k.cyl("legs", [Math.cos(a) * r, 0, Math.sin(a) * r], 0.0095, lift + potH * 0.72, { sides: 20 });
  }
  for (const turn of [45, -45]) k.at([0, lift - 0.022, 0], () => k.box("legs", [0, 0, 0], [r * 2, 0.02, 0.022], 0.003, { grain: "x" }), { ry: turn });
  k.at([0, hung ? 0 : lift, 0], () => plant(k, inner, { ...p, potH, potR, cords: false }));
}

export function plant(k, o, p) {
  if (p.stand) return onStand(k, o, p);
  const { w, h } = o;
  const r = w / 2;
  const potH = p.potH ?? Math.min(h * 0.3, 0.34);
  const potR = p.potR ?? Math.min(r * 0.62, potH * 0.62);
  if (p.kind === "hanging") {
    k.at([0, h * 0.45, 0], () => pot(k, "ball", potR, potH));
    if (p.cords !== false) for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      k.tube("cord", [[Math.cos(a) * potR * 0.92, h * 0.45 + potH * 0.9, Math.sin(a) * potR * 0.92], [0, h, 0]], 0.0018, { sides: 6 });
    }
    spray(k, 22, 5, (i, rnd) => {
      const a = i * 2.4;
      const long = h * (0.25 + 0.3 * rnd());
      const path = [
        [Math.cos(a) * potR * 0.4, h * 0.45 + potH - 0.024, Math.sin(a) * potR * 0.4],
        [Math.cos(a) * potR * 1.1, h * 0.45 + potH * 1.05, Math.sin(a) * potR * 1.1],
        [Math.cos(a) * potR * 1.35, h * 0.45 + potH - long * 0.5, Math.sin(a) * potR * 1.35],
        [Math.cos(a) * potR * 1.25, Math.max(0.01, h * 0.45 + potH - long), Math.sin(a) * potR * 1.25],
      ];
      k.curve("stem", path, 0.0016, { steps: 4, sides: 5 });
      const stalk = curve(path, 4);
      for (let j = 0; j < 7; j++) {
        const t = 0.12 + j * 0.13;
        const q = stalk[Math.round((0.36 + 0.64 * t) * 12)];
        k.at(q, () => leaf(k, 0.05, 0.038, { bend: 0.9, tip: 1.2 }), { ry: (-a * 180) / Math.PI + 90 + (j % 2 ? 55 : -55), rx: 40 });
      }
    });
    return;
  }
  pot(k, p.pot ?? "cone", potR, potH);
  const top = potH - 0.02;
  const tall = h - top;
  switch (p.kind) {
    case "ficus":
    case "olive":
    case "tree": {
      const small = p.kind === "olive";
      const trunk = [[0, top, 0], [0.02, top + tall * 0.2, 0.01], [-0.015, top + tall * 0.42, -0.01], [0.005, top + tall * 0.73, 0]];
      k.curve("bark", trunk, (t) => 0.016 * (1.25 - 0.5 * t) * Math.max(0.8, h / 1.6));
      spray(k, 15, 11, (i, rnd) => {
        const a = i * 2.39996;
        const y = top + tall * (0.42 + 0.3 * (i / 15));
        const reach = r * (0.55 + 0.42 * rnd()) * Math.cos((i / 15 - 0.35) * 1.4);
        const end = [Math.cos(a) * reach, y + tall * (0.16 + 0.14 * rnd()), Math.sin(a) * reach];
        const mid = [end[0] * 0.5, y + tall * 0.07, end[2] * 0.5];
        // Ветка начинается внутри ствола: он слегка изогнут.
        const bow = Math.min(1, Math.max(0, ((y - 0.02 - top) / tall - 0.42) / 0.31));
        const branch = [[-0.015 + 0.02 * bow, y - 0.02, -0.01 * (1 - bow)], mid, end];
        const along = curve(branch, 12);
        k.curve("bark", branch, (t) => 0.0062 - 0.0036 * t, { steps: 6, sides: 8 });
        for (let j = 0; j < (small ? 26 : 13); j++) {
          const t = 0.25 + 0.75 * rnd();
          // Лист держится черешком за ветку: точка на ветке, рядом с ней — основание листа.
          const from = along[Math.round(t * 24)];
          const q = from.map((v) => v + (rnd() - 0.5) * r * 0.24);
          k.tube("stem", [from, q], 0.0011, { sides: 3 });
          k.at(q, () => leaf(k, small ? 0.055 : 0.17 * Math.max(0.8, h / 1.8), small ? 0.014 : 0.105, { bend: 0.5 + rnd() * 0.6 }), { ry: rnd() * 360, rx: -30 + rnd() * 75, rz: rnd() * 30 - 15 });
        }
      });
      break;
    }
    case "monstera":
    case "banana": {
      const banana = p.kind === "banana";
      const n = banana ? 9 : 13;
      spray(k, n, 23, (i, rnd) => {
        const a = i * 2.39996;
        const lift = 0.42 + 0.5 * (1 - i / n) + 0.08 * rnd();
        const reach = r * (0.2 + 0.55 * (i / n)) * (banana ? 0.34 : 0.72);
        const end = [Math.cos(a) * reach, top + tall * lift * 0.82, Math.sin(a) * reach];
        k.curve("stem", [[Math.cos(a) * 0.02, top, Math.sin(a) * 0.02], [end[0] * 0.3, top + tall * lift * 0.5, end[2] * 0.3], end], (t) => (banana ? 0.013 : 0.0062) * (1.2 - 0.6 * t), { steps: 8, sides: 9 });
        const size = Math.min(r * (banana ? 1.05 : 0.72), tall * 0.4);
        k.at(end, () => leaf(k, size, size * (banana ? 0.36 : 0.9), { bend: banana ? 1.3 : 0.9, cut: banana ? 0.15 : 0.62, fold: 0.18, wave: 0.004 }), { ry: 90 - (a * 180) / Math.PI, rx: -38 + (i / n) * 34 });
      });
      break;
    }
    case "palm":
      spray(k, 11, 31, (i, rnd) => {
        const a = (i * 2.39996 * 180) / Math.PI;
        const lift = 0.62 + 0.36 * (1 - i / 11);
        const path = [[0, top, 0], [0, top + tall * lift * 0.55, r * 0.12], [0, top + tall * lift * 0.92, r * 0.45], [0, top + tall * lift * 0.8, r * (0.85 + 0.12 * rnd())]];
        k.at(
          [0, 0, 0],
          () => {
            k.curve("stem", path, (t) => 0.0062 - 0.0045 * t, { steps: 8, sides: 7 });
            const stalk = curve(path, 26);
            for (let j = 0; j < 26; j++) {
              const q = stalk[Math.round((0.34 + (j / 26) * 0.66) * 78)];
              for (const s of [-1, 1]) k.at(q, () => leaf(k, r * 0.5 * Math.sin(Math.PI * (0.15 + 0.8 * (j / 26))) + 0.03, 0.017, { bend: 1.1, fold: 0.5 }), { ry: s * (58 - j * 0.9), rx: -8 });
            }
          },
          { ry: a },
        );
      });
      break;
    case "sansevieria":
      spray(k, 14, 41, (i, rnd) => {
        const a = i * 2.4;
        const long = tall * (0.62 + 0.38 * rnd());
        k.at(
          [Math.cos(a) * potR * 0.45 * Math.sqrt(i / 14), top, Math.sin(a) * potR * 0.45 * Math.sqrt(i / 14)],
          () =>
            k.sheet(
              "leaf",
              [0, 0, 0],
              (u, v) => {
                const s = (v - 0.5) * 2;
                const half = 0.034 * Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.775)) ** 0.7;
                const twist = u * 1.1 + i;
                return [Math.cos(twist) * s * half, long * u, Math.sin(twist) * s * half + 0.012 * (1 - s * s) + 0.04 * u * u];
              },
              24,
              6,
              [long, 0.07],
            ),
          { rx: 10 * Math.sin(a), rz: -10 * Math.cos(a) },
        );
      });
      break;
    case "cactus": {
      const column = (x, z, y0, height, rad) =>
        k.sheet(
          "leaf",
          [x, y0, z],
          (u, v) => {
            const a = v * TAU;
            const q = rad * (0.9 + 0.1 * Math.cos(a * 12)) * Math.min(1, Math.sqrt(Math.max(0, 1 - ((u * height - height + rad) / rad) ** 2 * (u * height > height - rad ? 1 : 0))));
            return [Math.cos(a) * q, u * height, Math.sin(a) * q];
          },
          44,
          72,
          [height, rad * TAU],
        );
      const rad = Math.min(r * 0.42, tall * 0.13);
      column(0, 0, top, tall, rad);
      if (tall > 0.35) {
        k.curve(
          "leaf",
          [[0, top + tall * 0.36, 0], [rad * 1.7, top + tall * 0.38, 0], [rad * 2.1, top + tall * 0.5, 0], [rad * 2.1, top + tall * 0.74, 0]],
          rad * 0.52,
          { sides: 24 },
        );
        k.curve(
          "leaf",
          [[0, top + tall * 0.5, 0], [-rad * 1.6, top + tall * 0.52, 0], [-rad * 1.95, top + tall * 0.6, 0], [-rad * 1.95, top + tall * 0.86, 0]],
          rad * 0.46,
          { sides: 24 },
        );
        k.ball("leaf", [rad * 2.1, top + tall * 0.74, 0], rad * 0.52, { sides: 24 });
        k.ball("leaf", [-rad * 1.95, top + tall * 0.86, 0], rad * 0.46, { sides: 24 });
      }
      break;
    }
    case "grass":
    case "succulent": {
      const n = p.kind === "grass" ? 90 : 46;
      spray(k, n, 53, (i, rnd) => {
        const a = i * 2.39996;
        const q = Math.sqrt(i / n) * potR * 0.8;
        k.at(
          [Math.cos(a) * q, top - 0.006, Math.sin(a) * q],
          () =>
            p.kind === "grass"
              ? k.at([0, 0, 0], () => leaf(k, tall * (0.7 + 0.5 * rnd()), 0.008, { bend: 0.22 + rnd() * 0.4 }), { rx: -78 })
              : k.at([0, 0, 0], () => leaf(k, tall * 0.95, 0.032, { bend: -0.5, fold: 0.55, tip: 1 }), { rx: -86 + 74 * Math.sqrt(i / n) }),
          { ry: 90 - (a * 180) / Math.PI },
        );
      });
      break;
    }
    case "flowers":
    default: {
      spray(k, 24, 61, (i, rnd) => {
        const a = i * 2.39996;
        const reach = r * 0.8 * Math.sqrt((i + 1) / 24);
        const end = [Math.cos(a) * reach, top + tall * (0.96 - 0.32 * (reach / r) ** 2) - rnd() * 0.04, Math.sin(a) * reach];
        k.curve("stem", [[Math.cos(a) * 0.012, top, Math.sin(a) * 0.012], [end[0] * 0.4, top + tall * 0.5, end[2] * 0.4], end], 0.0021, { steps: 5, sides: 6 });
        k.at(
          end,
          () => {
            const size = Math.min(0.045, r * 0.24) * (0.8 + rnd() * 0.4);
            for (let j = 0; j < 12; j++) k.at([0, 0, 0], () => leaf(k, size, size * 0.62, { bend: -0.9, slot: i % 3 ? "bloom" : "bloom2", tip: 0.9 }), { ry: j * 137.5, rx: -70 + j * 4.5 });
          },
          { rx: 24 * Math.sin(a), rz: -24 * Math.cos(a) },
        );
        k.at([end[0] * 0.4, top + tall * 0.5, end[2] * 0.4], () => leaf(k, 0.09, 0.03, { bend: 0.8 }), { ry: 90 - (a * 180) / Math.PI, rx: -40 });
      });
    }
  }
}
