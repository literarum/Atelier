/** Шторы: ткань на карнизе, подъёмные и вертикальные системы. Полотна ездят: собранные закрывают окно, закрытые собираются. */
import { ellipse } from "../geometry.js";

const TAU = Math.PI * 2;
/** Шаг складки и крепление к карнизу у каждого вида верха. */
const HEADS = { rings: 0.095, eyelets: 0.12, hooks: 0.085, tabs: 0.13, clips: 0.11, wave: 0.08, pleats: 0.12 };

/** Наконечники штанги, вдоль +x. */
const ENDS = {
  ball: (k) => k.ball("metal", [0.014, 0, 0], 0.022, { sides: 32, rows: 20 }),
  cap: (k) => k.cyl("metal", [0, 0, 0], 0.0165, 0.022, { turn: [0, 0, -90], bevel: 0.003 }),
  cone: (k) => k.lathe("metal", [0, 0, 0], [[0.0125, 0], [0.019, 0.006], [0.012, 0.014], [0.021, 0.024], [0.013, 0.05], [0, 0.06]], { turn: [0, 0, -90], sides: 28, smooth: 2 }),
  cage(k) {
    for (let i = 0; i < 6; i++) k.at([0, 0, 0], () => k.curve("metal", [[0, 0.006, 0], [0.016, 0.022, 0.004], [0.04, 0.02, 0.008], [0.058, 0.004, 0]], 0.0018, { sides: 6 }), { rx: i * 60 });
    k.ball("metal", [0.06, 0, 0], 0.006, { sides: 16, rows: 10 });
  },
  leaf: (k) => k.sheet("metal", [0, 0, 0], (u, v) => [0.07 * u, (v - 0.5) * 0.045 * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.04)), 0.004 * Math.cos((v - 0.5) * 6)], 12, 6),
};
/** Кронштейн: пластина на стене, вынос и ложемент с винтом. */
function bracket(k, x, y, z, wall) {
  k.box("metal", [x, y - 0.045, wall + 0.003], [0.026, 0.075, 0.006], 0.002);
  for (const s of [-0.03, 0.018]) k.cyl("steel", [x, y + s, wall + 0.006], 0.0036, 0.0018, { turn: [90, 0, 0], sides: 14 });
  k.tube("metal", [[x, y - 0.006, wall + 0.004], [x, y - 0.018, z - 0.004]], 0.0058, { sides: 14 });
  k.tube("metal", ellipse(0.0152, 0.0152, 24).slice(0, 15).map(([a, b]) => [x, y - b * 0.99, z + a]), 0.003, { sides: 8 });
}
function rod(k, w, y, z, wall, end, r = 0.0125) {
  k.tube("metal", [[-w / 2, y, z], [w / 2, y, z]], r, { sides: 28 });
  k.at([w / 2, y, z], () => ENDS[end]?.(k));
  k.at([-w / 2, y, z], () => ENDS[end]?.(k), { ry: 180 });
  const n = w > 2.2 ? 3 : 2;
  for (let i = 0; i < n; i++) bracket(k, -w / 2 + 0.12 + ((w - 0.24) * i) / (n - 1), y, z, wall);
}
/** Крепления одного полотна: n складок от from до to; y — ось штанги, top — верх ткани. */
const FIXINGS = {
  rings(k, x, y, z, top) {
    k.tube("metal", ellipse(0.021, 0.021, 28).map(([a, b]) => [x, y - 0.0065 + a, z + b]), 0.0022, { closed: true, sides: 8 });
    k.tube("metal", ellipse(0.0045, 0.0045, 12).map(([a, b]) => [x + b, y - 0.033 + a, z]), 0.0009, { closed: true, sides: 5 });
    k.curve("steel", [[x, y - 0.036, z], [x + 0.004, y - 0.041, z], [x, top - 0.012, z - 0.006]], 0.0009, { steps: 5, sides: 5 });
  },
  clips(k, x, y, z, top) {
    k.tube("metal", ellipse(0.021, 0.021, 28).map(([a, b]) => [x, y - 0.0065 + a, z + b]), 0.0022, { closed: true, sides: 8 });
    k.box("metal", [x, top - 0.014, z], [0.009, y - 0.027 - top + 0.014, 0.007], 0.0015);
  },
  eyelets: (k, x, y, z) => k.lathe("metal", [x, y, z], [[0.0205, -0.0025], [0.028, -0.003], [0.029, 0], [0.028, 0.003], [0.0205, 0.0025], [0.0195, 0]], { turn: [0, 0, 90], sides: 36 }),
  tabs(k, x, y, z, top) {
    const r = 0.0165;
    const loop = [...Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI) * r, Math.sin((i / 12) * Math.PI) * r]), [-r * 0.5, top - y - 0.01], [r * 0.5, top - y - 0.01]];
    k.sheet("main", [x, y, z], (u, v) => {
      const t = u * (loop.length - 1);
      const i = Math.min(loop.length - 2, Math.floor(t));
      return [(v - 0.5) * 0.045, loop[i][1] + (loop[i + 1][1] - loop[i][1]) * (t - i), loop[i][0] + (loop[i + 1][0] - loop[i][0]) * (t - i)];
    }, 28, 1, [0.12, 0.045]);
  },
  /** Крючок в тесьме: сталь видна между бегунком и тканью. */
  hooks(k, x, y, z, top) {
    k.box("plate", [x, y - 0.004, z], [0.006, 0.01, 0.009], 0.002);
    k.box("plate", [x, y - 0.03, z], [0.012, 0.014, 0.022], 0.002);
    k.curve("steel", [[x, y - 0.003, z], [x, y - 0.012, z + 0.004], [x, y - 0.018, z], [x, top - 0.02, z - 0.005], [x + 0.004, top - 0.024, z - 0.012], [x + 0.008, top - 0.026, z - 0.004]], 0.0011, { steps: 5,
      sides: 5 });
  },
};
FIXINGS.wave = FIXINGS.hooks;
FIXINGS.pleats = FIXINGS.hooks;

/** Полотно в складках. gather — стянуто подхватом на этой высоте. */
function drape(k, slot, { from, to, top, low, z, amp, pitch, head, gather, side = 0 }) {
  const n = Math.max(3, Math.round((to - from) / pitch));
  const wide = to - from;
  k.sheet(slot, [0, 0, 0], (u, v) => {
    const a = v * n * TAU;
    const y = top - (top - low) * u;
    // У каждого верха своя складка: «волна» ровная, «бантик» собран в защип, свободная расходится книзу.
    const loose = head === "wave" ? 1 : head === "pleats" ? 0.35 + 0.8 * Math.min(1, u * 9) + 0.2 * u : 0.72 + 0.5 * u;
    const swing = head === "wave" || head === "eyelets" ? 0 : 0.35 * Math.sin(u * 4 + v * 9);
    let x = from + wide * v + Math.sin(a * 2) * pitch * 0.1;
    let depth = Math.sin(a + swing) * amp * loose + 0.004 * Math.sin(u * 7 + v * 31);
    if (gather) {
      // Подхват собирает ткань к краю окна, выше и ниже она расходится.
      const pull = Math.exp(-(((y - gather) / (y > gather ? 0.75 : 0.28)) ** 2));
      const edge = side < 0 ? from : to;
      const sag = y > gather ? pull * Math.min(1, u * 4) : pull * 0.92; // у карниза ткань держат кольца
      x = x + (edge + (x - edge) * 0.22 - x) * sag;
      depth *= 1 - 0.25 * sag;
    }
    return [x, y, z + depth];
  }, gather ? 34 : 12, n * 14, [top - low, wide * 1.9]);
  // Подгиб низа: утяжелённая кромка.
  return n;
}
/** Подхват: лента с кистью или металлический крюк. */
function holdback(k, kind, x, y, z, wall, side) {
  if (kind === "hook") {
    k.lathe("metal", [x, y, wall], [[0, 0], [0.021, 0], [0.021, 0.005], [0.006, 0.01], [0.006, z - wall + 0.05]], { turn: [90, 0, 0], sides: 28 });
    k.curve("metal", [[x, y, z + 0.05], [x - side * 0.03, y - 0.006, z + 0.062], [x - side * 0.07, y + 0.01, z + 0.055]], 0.006, { sides: 12 });
    return;
  }
  k.sheet(kind === "rope" ? "accent" : "main", [x - side * 0.055, y, z], (u, v) => {
    const a = v * TAU;
    return [Math.cos(a) * 0.075, (u - 0.5) * (kind === "rope" ? 0.02 : 0.075) + 0.02 * Math.cos(a) * side, Math.sin(a) * 0.058];
  }, 3, 36, [0.075, 0.42]);
  if (kind === "rope") k.at([x - side * 0.055, y - 0.018, z + 0.062], () => {
    k.ball("accent", [0, 0, 0], 0.015, { sides: 18, rows: 12 });
    k.lathe("accent", [0, -0.12, 0], [[0, 0], [0.021, 0], [0.017, 0.06], [0.008, 0.115]], { sides: 22 });
  });
}
/** Ламбрекен: жёсткий, волнами или с фестонами. */
function pelmet(k, kind, w, h, d) {
  const tall = Math.min(0.36, h * 0.14);
  const n = Math.max(2, Math.round(w / 0.55));
  const f = {
    flat: () => 0, wave: (v) => 0.07 * Math.abs(Math.sin(v * n * Math.PI)), arch: (v) => 0.16 * Math.sin(v * Math.PI),
  }[kind] ?? (() => 0);
  k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * (w + 0.04), h + 0.005 - (tall - f(v)) * u, d / 2 + 0.03 + (kind === "wave" ? 0.012 * Math.sin(v * n * TAU) * u : 0)], 4, n * 20, [tall, w]);
  for (const s of [-1, 1]) k.sheet("main", [0, 0, 0], (u, v) => [s * (w / 2 + 0.02), h + 0.005 - tall * u, d / 2 + 0.03 - v * d], 2, 2, [tall, d]);
  // Доска сверху держит ламбрекен и закрывает карниз.
  k.box("main", [0, h - 0.003, 0.03], [w + 0.04, 0.008, d], 0.001);
  k.tube("accent", Array.from({ length: n * 12 + 1 }, (_, i) => [(i / (n * 12) - 0.5) * (w + 0.04), h + 0.005 - tall + f(i / (n * 12)), d / 2 + 0.032 + (kind === "wave" ? 0.012 * Math.sin((i / 12) * TAU) : 0)]),
    0.004, { sides: 7 });
}

/** Насколько ткань ниже карниза: зависит от того, на чём она висит. */
const HANG = { eyelets: 0.045, tabs: -0.075, rings: -0.045, clips: -0.05 };
/** Крепления, которые годятся и для потолочного карниза. */
const CEILING_HEADS = new Set(["hooks", "wave", "pleats"]);
const LOW = { sill: (h) => h * 0.36, pool: () => 0.002 };
const SIDES = { left: [-1], right: [1] };

/** Размеры текстильной шторы: карниз, верх и низ ткани, крепление. */
function hangOf({ w, h }, p, kind) {
  const ceiling = p.rail === "ceiling" || p.rail === "hidden";
  const cafe = kind === "cafe";
  const head = p.head ?? (ceiling ? "hooks" : "rings");
  const fixed = ceiling && !CEILING_HEADS.has(head) ? "hooks" : head;
  const y = cafe ? h * 0.62 : h - (ceiling ? 0.014 : 0.04);
  return { ceiling, fixed, y, top: y + (HANG[fixed] ?? -0.012), low: LOW[p.length]?.(h) ?? (cafe ? 0.02 : 0.012), full: w / 2 - 0.012, whole: p.closed || cafe };
}
function rails(k, { w, d, h }, p, { ceiling, y }, both) {
  if (p.rail === "ceiling") k.box("metal", [0, h - 0.022, 0], [w, 0.022, d * 0.7], 0.002);
  else if (p.rail === "hidden") k.box("metal", [0, h - 0.009, 0], [w, 0.009, d * 0.96], 0.001);
  if (ceiling) return;
  rod(k, w, y, both ? d * 0.2 : 0, -d / 2 - 0.02, p.end ?? "ball");
  // Тюль висит на своей, задней штанге.
  if (both) k.tube("metal", [[-w / 2 + 0.02, y, -d * 0.24], [w / 2 - 0.02, y, -d * 0.24]], 0.007, { sides: 18 });
}
/** Полотнище у стороны s, которое сдвигается к краю. */
function clothPanel(k, { w, d, h }, p, { fixed, y, top, low, whole }, { slot, s, width, z, own }) {
  const edge = s * (w / 2 - 0.01);
  const [from, to] = s < 0 ? [0, width] : [-width, 0];
  const target = whole || slot === "tulle" ? w * 0.2 : w / 2 - 0.012;
  const held = p.tie && p.tie !== "none" && slot === "main" && !p.closed;
  const start = fixed === "eyelets" || fixed === "wave" ? 0.5 : 0.25;
  k.moves({ kind: "size", to: [target / width, 1, 1], group: "drape" }, [edge, 0, 0], () => {
    const n = drape(k, slot, { from, to, top, low, z, ...own, head: fixed, side: s, gather: held ? h * 0.42 : 0 });
    for (let i = 0; i < n; i++) FIXINGS[fixed]?.(k, Math.max(from + 0.004, Math.min(to - 0.004, from + ((to - from) * (i + start)) / n)), y, z, top);
  });
  if (held) k.moves({ kind: "away", group: "drape" }, [0, 0, 0], () => holdback(k, p.tie, edge - s * width * 0.11, h * 0.42, z, -d / 2 - 0.02, s));
}
function textile(k, o, p, kind) {
  const { w, d, h } = o;
  const hang = hangOf(o, p, kind);
  const { fixed, y, low, full } = hang;
  const both = kind === "both";
  rails(k, o, p, hang, both);
  if (both) for (const s of [-1, 1]) drape(k, "tulle", { from: s < 0 ? -w / 2 + 0.02 : 0, to: s < 0 ? 0 : w / 2 - 0.02, top: y - 0.012, low, z: -d * 0.24, amp: d * 0.13, pitch: 0.085, head: "hooks" });
  if (kind === "tulle") for (const s of [-1, 1]) clothPanel(k, o, p, hang, { slot: "tulle", s, width: full, z: 0, own: { amp: d * 0.16, pitch: 0.085 } });
  else {
    const width = hang.whole ? full : Math.max(0.12, w * (p.part ?? 0.2));
    const own = { amp: d * (fixed === "wave" ? 0.3 : 0.25), pitch: HEADS[fixed] };
    for (const s of SIDES[p.sides] ?? [-1, 1]) clothPanel(k, o, p, hang, { slot: "main", s, width, z: both ? d * 0.2 : 0, own });
  }
  if (p.pelmet && p.pelmet !== "none") pelmet(k, p.pelmet, w, h, d + 0.02);
}

const LIFTS = {
  roman(k, { w, h }, p) {
    const n = Math.max(4, Math.round(h / 0.24));
    const drop = p.closed ? 1 : (p.drop ?? 0.6);
    const long = (h - 0.05) * drop;
    k.box("metal", [0, h - 0.032, -0.012], [w, 0.032, 0.032], 0.003);
    // Опущенная часть ровная, поднятая сложена стопкой внизу.
    k.moves({ kind: "size", to: [1, drop > 0.6 ? 0.24 / drop : 1 / drop, 1] }, [0, h - 0.03, 0.012], () => {
      const own = Math.max(2, Math.round(n * drop));
      k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * w, -long * u + 0.02, 0.02 * Math.abs(Math.sin(u * own * Math.PI)) ** 0.6 * (0.3 + u) + 0.0015 * Math.sin(v * 20)], own * 12, 12, [long, w]);
      const packed = n - own;
      for (let i = 0; i < packed; i++) k.cushion("main", [0, -long + 0.004 + i * 0.012, 0.022 + i * 0.006], [w, 0.03, 0.03], { r: 0.012, puff: [0, 0.002, 0.002], cells: 8 });
      for (let i = 1; i < own; i++) k.tube("legs", [[-w / 2 + 0.01, (-long * i) / own + 0.02, -0.003], [w / 2 - 0.01, (-long * i) / own + 0.02, -0.003]], 0.0022, { sides: 6 });
      for (const s of [-0.34, 0, 0.34]) k.tube("cord", [[s * w, 0.01, -0.006], [s * w, -long + 0.03, -0.006]], 0.0008, { sides: 5 });
    });
    chain(k, w / 2 + 0.006, h, 0.01);
  },
  /** Австрийская: низ собран фестонами. */
  austrian(k, { w, h }, p) {
    const n = Math.max(2, Math.round(w / 0.42));
    const long = (h - 0.05) * (p.closed ? 1 : (p.drop ?? 0.6));
    k.box("metal", [0, h - 0.03, -0.01], [w, 0.03, 0.03], 0.003);
    k.moves({ kind: "size", to: [1, 0.3, 1] }, [0, h - 0.03, 0.02], () => {
      const at = (u, v) => {
        const bay = Math.abs(Math.sin(v * n * Math.PI));
        const y = -long * u + 0.075 * bay * -u;
        return [(v - 0.5) * w, y, (0.012 + 0.05 * u * u) * bay + 0.012 * Math.sin(u * 38) * bay * u + 0.005 * Math.sin(v * n * 40)];
      };
      k.sheet("main", [0, 0, 0], at, 60, n * 22, [long * 1.5, w * 1.6]);
      k.tube("accent", Array.from({ length: n * 14 + 1 }, (_, i) => at(1, i / (n * 14))), 0.006, { sides: 8 });
    });
  },
  roller(k, { w, h }, p) {
    // Кассета закрывает вал; без неё видны рулон и кронштейны.
    if (p.cassette) k.box("metal", [0, h - 0.075, 0], [w, 0.075, 0.07], 0.012, { steps: 5 });
    else {
      k.cyl("main", [-w / 2 + 0.012, h - 0.035, 0], 0.024, w - 0.024, { turn: [0, 0, -90], sides: 40 });
      for (const s of [-1, 1]) k.box("metal", [s * (w / 2 - 0.005), h - 0.066, 0], [0.01, 0.066, 0.055], 0.003);
    }
    const drop = p.closed ? 0.02 : h * (1 - (p.drop ?? 0.45));
    const other = drop > h * 0.3 ? 0.02 : h * 0.86;
    const long = h - 0.04 - drop;
    const slot = p.zebra ? "tulle" : "main";
    k.moves({ kind: "size", to: [1, (h - 0.04 - other) / long, 1], group: "roll" }, [0, h - 0.04, 0.022], () => {
      k.box(slot, [0, -long, 0], [w - 0.03, long, 0.0012], 0.0003);
      if (p.zebra) for (let i = 0; i * 0.13 < long - 0.07; i++) k.box("main", [0, -long + 0.03 + i * 0.13, 0.0012], [w - 0.03, 0.07, 0.0011], 0.0003);
    });
    k.moves({ kind: "slide", shift: [0, other - drop, 0], group: "roll" }, [0, drop - 0.012, 0.022], () => k.box("metal", [0, 0, 0], [w - 0.03, 0.022, 0.01], 0.003));
    if (p.guides) for (const s of [-1, 1]) k.box("metal", [s * (w / 2 - 0.009), 0, 0.022], [0.018, h - 0.06, 0.014], 0.002);
    chain(k, w / 2 + 0.004, h, 0.03);
  },
  /** Плиссе: гармошка между двумя планками на натянутых струнах. */
  pleated(k, { w, h }, p) {
    const long = (h - 0.05) * (p.closed ? 1 : (p.drop ?? 0.55));
    const n = Math.round((h - 0.05) / 0.028);
    k.box("metal", [0, h - 0.022, 0], [w, 0.022, 0.03], 0.003);
    k.moves({ kind: "size", to: [1, long > h * 0.6 ? 0.14 : (h - 0.05) / long, 1], group: "roll" }, [0, h - 0.022, 0], () =>
      k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * (w - 0.008), -long * u, 0.012 * (Math.abs(((u * n) % 2) - 1) * 2 - 1)], n, 1, [long * 1.4, w]));
    const other = long > h * 0.6 ? long * 0.86 : long - (h - 0.05);
    k.moves({ kind: "slide", shift: [0, other, 0], group: "roll" }, [0, h - 0.04 - long, 0], () => {
      k.box("metal", [0, 0, 0], [w, 0.02, 0.03], 0.003);
      k.box("metal", [0, 0.004, 0.017], [0.05, 0.012, 0.008], 0.003);
    });
    for (const s of [-0.42, 0.42]) k.tube("cord", [[s * w, 0.012, 0], [s * w, h - 0.02, 0]], 0.0007, { sides: 5 });
  },
  /** Японские панели едут по рельсу друг за другом. */
  panels(k, { w, h }, p) {
    const n = p.panels ?? Math.max(3, Math.round(w / 0.6));
    const own = w / n + 0.04;
    k.box("metal", [0, h - 0.02, 0], [w, 0.02, 0.07], 0.002);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + own / 2 + (i * (w - own)) / (n - 1);
      const z = ((i % 3) - 1) * 0.02;
      k.moves({ kind: "slide", shift: [-w / 2 + own / 2 - x, 0, 0], group: "drape" }, [x, 0, z], () => {
        k.box(i % 2 || p.mixed === false ? "main" : "tulle", [0, 0.045, 0], [own, h - 0.07, 0.0014], 0.0004);
        if (p.bars) for (let j = 1; j < 6; j++) k.box("legs", [0, (h * j) / 6, 0.002], [own, 0.014, 0.004], 0.001, { grain: "x" });
        for (const y of [0.03, h - 0.045]) k.box("metal", [0, y, 0], [own, 0.024, 0.008], 0.002);
      });
    }
  },
  /** Нитяные: сотни шнуров на тесьме. */
  threads(k, { w, h }, p) {
    rod(k, w, h - 0.04, 0, -0.08, "cap", 0.009);
    const step = (p.density ?? 13) / 1000;
    const n = Math.round(w / step);
    // Подхват стягивает нити к краю окна на уровне пояса.
    const pull = (t) => (p.swag ? 1 - 0.62 * Math.exp(-(((t - 0.42) / 0.2) ** 2)) : 1);
    for (const s of [-1, 1]) k.moves({ kind: "size", to: [0.3, 1, 1], group: "drape" }, [s * (w / 2 - 0.01), 0, 0], () => {
      k.box("main", [(-s * (w / 2 - 0.012)) / 2, h - 0.07, 0], [w / 2 - 0.012, 0.045, 0.003], 0.001);
      for (let i = 0; i < n / 2; i++) {
        const x = -s * i * step;
        const [mid, low] = [0.003 * Math.sin(i * 2.1), 0.02 + 0.01 * Math.sin(i * 5)];
        const bends = p.swag ? [0.75, 0.6, 0.5, 0.42, 0.34, 0.22] : [0.5];
        const thread = [[x, h - 0.06, 0], ...bends.map((t) => [x * pull(t) + mid, h * t, 0.005 * Math.sin(i * 1.3)]), [x * pull(0), low, 0.007 * Math.sin(i * 2.7)]];
        k.tube("main", thread, 0.0014, { sides: 5 });
        if (p.beads) for (let j = 0; j < 5; j++) { const t = 0.16 + 0.16 * j + 0.05 * Math.sin(i * 3.1 + j); k.ball("accent", onThread(thread, h * t), 0.0048, { sides: 8, rows: 6 }); }
      }
    });
  },
  blinds: (k, o, p) => slatted(k, o, p, false),
  vertical: (k, o, p) => slatted(k, o, p, true),
};
/** Точка нити на высоте y: между перегибами нить прямая. */
function onThread(thread, y) {
  const i = Math.max(1, thread.findIndex((p) => p[1] <= y));
  const [a, b] = [thread[i - 1], thread[i]];
  return a.map((v, q) => v + ((b[q] - v) * (y - a[1])) / (b[1] - a[1]));
}
/** Цепочка управления из шариков с грузиком. */
function chain(k, x, h, z) {
  const low = Math.max(0.5, h * 0.42);
  // Цепочка перекинута через звёздочку на торце карниза.
  k.cyl("plate", [x - 0.012, h - 0.018, z], 0.0125, 0.016, { turn: [0, 0, -90], sides: 28 });
  for (const s of [-1, 1]) k.tube("steel", [[x, h - 0.02, z + s * 0.012], [x, low + 0.012, z + s * 0.012]], (t) => 0.0011 + 0.0006 * Math.abs(Math.sin(t * 190)), { sides: 6 });
  k.tube("steel", Array.from({ length: 9 }, (_, i) => [x, low + 0.012 - Math.sin((i / 8) * Math.PI) * 0.012, z + Math.cos((i / 8) * Math.PI) * 0.012]), 0.0014, { sides: 6 });
}
/** Ламели: поворот полос — turn, 0 — закрыты, 90 — ребром. */
function slatted(k, { w, h }, p, vertical) {
  const slot = p.woodSlat ? "legs" : "main";
  k.box("metal", [0, h - 0.035, 0], [w, 0.035, 0.05], 0.003);
  const slat = p.slat ?? (vertical ? 0.089 : 0.05);
  const step = slat * (vertical ? 0.9 : 0.86);
  const n = Math.floor((vertical ? w : h - 0.06) / step);
  const from = vertical ? [-w / 2, 0, 0] : [0, h - 0.04, 0];
  const turn = p.turn ?? (vertical ? 38 : 62);
  k.moves({ kind: "size", to: vertical ? [0.16, 1, 1] : [1, 0.12, 1], group: "slats" }, from, () => {
    for (let i = 0; i < n; i++) {
      if (!vertical) {
        k.at([0, -0.015 - step * (i + 0.5), 0], () => k.box(slot, [0, 0, 0], [w - 0.012, p.woodSlat ? 0.0032 : 0.0016, slat * 0.98], 0.0008, { grain: "x" }), { rx: 90 - turn });
        continue;
      }
      k.at([step * (i + 0.5), 0.02, 0], () => {
        k.box(slot, [0, 0, 0], [slat * 0.99, h - 0.055, 0.0014], 0.0004, { grain: "y" });
        k.box("plate", [0, -0.004, 0], [slat * 0.9, 0.022, 0.003], 0.001);
      }, { ry: turn });
      k.cyl("plate", [step * (i + 0.5), h - 0.05, 0], 0.003, 0.02, { sides: 10 });
    }
    // Лесенка из шнура идёт по кромкам полос, как бы они ни были повёрнуты.
    const edge = slat * 0.485 * Math.sin((turn * Math.PI) / 180) + 0.001;
    if (!vertical) for (const s of [-0.38, 0.38]) for (const z of [-edge, edge]) k.tube("cord", [[s * w, 0.01, z], [s * w, -(h - 0.05), z]], 0.0007, { sides: 5 });
  });
  if (vertical) return;
  k.moves({ kind: "slide", shift: [0, h * 0.88 - 0.044, 0], group: "slats" }, [0, 0, 0], () => k.box(slot, [0, 0, 0], [w - 0.012, 0.014, slat], 0.003));
  k.tube("clearware", [[-w / 2 + 0.05, h - 0.022, 0.027], [-w / 2 + 0.05, h - 0.04, 0.032], [-w / 2 + 0.05, h * 0.55, 0.032]], 0.004, { sides: 6 });
  k.tube("cord", [[w / 2 - 0.05, h - 0.022, 0.0255], [w / 2 - 0.05, h - 0.045, 0.03], [w / 2 - 0.05, h * 0.42, 0.03]], 0.0013, { sides: 6 });
  k.lathe("plate", [w / 2 - 0.05, h * 0.42 - 0.032, 0.03], [[0.0055, 0], [0.0035, 0.03], [0, 0.034]], { sides: 16 });
}

/** kind: both, portiere, tulle, cafe — на карнизе; roman, austrian, roller, pleated, panels, threads, blinds, vertical — системы. */
export function curtain(k, o, p) {
  const kind = p.kind ?? "both";
  const own = LIFTS[kind];
  if (own) own(k, o, p);
  else textile(k, o, p, kind);
}
