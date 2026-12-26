/** Занятые места на плане: подпись появляется, только если не ложится на уже поставленную. */
import { intersects } from "../../services/geometry.js";

export class LabelSpace {
  constructor() {
    this.taken = [];
  }
  /** @returns {boolean} удалось ли занять место; x, y — центр подписи */
  take(x, y, w, d) {
    const box = { x: x - w / 2, y: y - d / 2, w, d };
    if (this.taken.some((other) => intersects(box, other, 0))) return false;
    this.taken.push(box);
    return true;
  }
  /** Первое свободное место из списка. */
  first(spots, w, d) {
    return spots.find(([x, y]) => this.take(x, y, w, d)) ?? null;
  }
}
