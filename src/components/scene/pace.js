/** Успевает ли устройство: по времени между кадрами движения решает, что качество пора снизить. */
const FRAMES = 14;
/** Медленнее 14 кадров в секунду движение распадается на отдельные картинки. */
const SLOW_MS = 70;

export const LOWER_TIER = Object.freeze({ high: "mid", mid: "low" });

export class Pace {
  constructor() {
    this.gaps = [];
  }
  /** @param ms сколько прошло с прошлого кадра движения; 0 — движение только началось. @returns {boolean} устройство не успевает */
  note(ms) {
    if (!ms) this.gaps = [];
    else this.gaps.push(ms);
    if (this.gaps.length < FRAMES) return false;
    const middle = this.gaps.toSorted((a, b) => a - b)[FRAMES >> 1];
    this.gaps = [];
    return middle > SLOW_MS;
  }
}
