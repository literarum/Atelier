/** Положение створки, ящика или механизма: 0 — закрыто, 1 — открыто. */
import { Matrix4 } from "../../../vendor/three.js";

const TURN = { x: "makeRotationX", y: "makeRotationY", z: "makeRotationZ" };
const DEGREE = Math.PI / 180;
const ease = (t) => t * t * (3 - 2 * t);

const KINDS = {
  stay: () => new Matrix4(),
  show: () => new Matrix4(),
  /** То, что убирают перед раскладыванием: видно, только пока предмет закрыт. */
  away: () => new Matrix4(),
  /** Вращение без конца: state — пройденный угол, доводит его сцена. */
  spin: ({ axis }, turn) => new Matrix4()[TURN[axis]](turn),
  /** Струя вырастает сверху вниз. */
  grow: (_, share) => new Matrix4().makeScale(1, Math.max(0.001, share), 1),
  /** Полотно, которое собирают или растягивают: масштаб от точки крепления до to. */
  size: ({ to }, share) => new Matrix4().makeScale(...to.map((v) => 1 + (v - 1) * share)),
  slide: ({ shift }, share) => new Matrix4().makeTranslation(...shift.map((v) => v * share)),
  turn: ({ axis, angle }, share) => new Matrix4()[TURN[axis]](angle * DEGREE * share),
  /** Звено складного полотна: соседние звенья поворачиваются навстречу друг другу. */
  fold({ index, size, dir, out, angle, from = 0, thick = 0 }, share) {
    const turn = (from + (angle - from) * share) * DEGREE;
    const odd = index % 2;
    // Петля между звеньями стоит на грани полотна, а не в его середине: сложенные полотна ложатся рядом, а не друг в друга.
    const apart = Math.ceil(index / 2) * thick * Math.sin(turn);
    return new Matrix4().makeRotationY(-dir * out * (odd ? -1 : 1) * turn).setPosition(dir * (index * size * Math.cos(turn) + apart), 0, odd ? out * size * Math.sin(turn) : 0);
  },
  /** Механизм из нескольких движений: каждое идёт в своей доле хода [from, to] вокруг своей оси at; arc — подъём по дуге, sway — ход по синусу. */
  steps({ steps }, share) {
    const all = new Matrix4();
    for (const { shift = [0, 0, 0], axis, angle = 0, at = [0, 0, 0], from = 0, to = 1, arc = 0, sway = 0 } of steps) {
      const t = ease(Math.min(1, Math.max(0, (share - from) / (to - from))));
      all.multiply(new Matrix4().makeTranslation(...shift.map((v, i) => v * t + at[i] + (i === 1 ? arc * Math.sin(Math.PI * t) : i === 2 ? sway * Math.sin((Math.PI / 2) * t) : 0))));
      if (axis) all.multiply(new Matrix4()[TURN[axis]](angle * DEGREE * t));
      all.multiply(new Matrix4().makeTranslation(...at.map((v) => -v)));
    }
    return all;
  },
};

export const poseMatrix = ({ motion, matrix }, share) => matrix.clone().multiply(KINDS[motion.kind](motion, share));
/** Части, которые движутся вместе с указанной: полотна «гармошки», механизм дивана. */
export function linked(list, part) {
  const { group } = list[part].part.motion;
  return group ? list.filter((m) => m.part.motion.group === group) : [list[part]];
}
/** Что предмет умеет показать: дверцы по одной, выдвижное содержимое и включение. */
export function showable(list = []) {
  const groups = (test) => {
    const seen = new Set();
    return list.flatMap((m, i) => {
      const { motion } = m.part;
      if (!test(motion) || motion.kind === "stay" || (motion.group && seen.has(motion.group))) return [];
      if (motion.group) seen.add(motion.group);
      return [linked(list, i)];
    });
  };
  // Вещи в ящике едут вместе с ним, отдельно их не выдвигают.
  const doors = new Set(list.map((m) => m.part.motion).filter((m) => !m.inside && m.group).map((m) => m.group));
  return { fronts: groups((m) => !m.inside && m.group !== "run"), inner: groups((m) => m.inside && m.kind === "slide" && !doors.has(m.group)), run: list.filter((m) => m.part.motion.group === "run") };
}
/** Дверца или ящик: то, что открывает внутренности. */
const opens = ({ part: { motion } }) => !motion.inside && motion.group !== "run" && motion.kind !== "stay";
/** Видна ли часть, когда весь предмет открыт на share. */
export const shownAt = ({ motion }, share) => motion.kind === "away" ? share <= 0.02 : share > 0.02 || !(motion.inside || motion.kind === "show" || motion.kind === "grow");
/** Прячет содержимое закрытых предметов и пламя выключенных приборов: их не видно и считать незачем. */
export function reveal(list) {
  const open = list.some((m) => opens(m) && m.state > 0.004);
  for (const { node, part, state } of list) node.visible = part.motion.inside ? open : part.motion.kind === "away" ? state <= 0.02 : !["show", "grow"].includes(part.motion.kind) || state > 0.02;
}
/** Двигает одну часть к её цели. @returns {number} 0 — стоит, 1 — крутится без конца, 2 — идёт к цели */
export function advance(m, seconds) {
  const { loop } = m.part.motion;
  if (loop || m.part.motion.kind === "spin") {
    m.speed = (m.speed ?? 0) + (m.goal - (m.speed ?? 0)) * (1 - Math.exp(-seconds * 1.5));
    if (!m.goal && m.speed < 0.01) m.speed = 0;
    if (loop) {
      // Качание: маятник ходит в обе стороны, ползун — от начала до конца хода.
      m.phase = ((m.phase ?? 0) + m.speed * loop * seconds) % (Math.PI * 2);
      m.state = m.part.motion.kind === "turn" ? Math.sin(m.phase) : 0.5 - 0.5 * Math.cos(m.phase);
    } else m.state = (m.state + m.speed * m.part.motion.speed * seconds) % (Math.PI * 2);
    return m.speed > 0 ? 1 : 0;
  }
  const rest = m.goal - m.state;
  if (!rest) return 0;
  m.state = Math.abs(rest) < 0.004 ? m.goal : m.state + rest * (1 - Math.exp(-seconds * 6));
  return m.state === m.goal ? 0 : 2;
}
