/** Путь по квартире: сетка проходимых клеток, поиск кратчайшего пути и его спрямление. */
import { bounds } from "./geometry.js";

const CELL = 0.1;
/** Возле мебели идти дороже: путь держится середины прохода. */
const TIGHT = 2.5;
const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];

/** Очередь с приоритетом на двоичной куче. */
class Heap {
  items = [];
  push(cost, id) {
    const { items } = this;
    let i = items.push([cost, id]) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (items[up][0] <= items[i][0]) break;
      [items[up], items[i]] = [items[i], items[up]];
      i = up;
    }
  }
  pop() {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (items.length) {
      items[0] = last;
      for (let i = 0; ;) {
        const [a, b] = [2 * i + 1, 2 * i + 2];
        let best = i;
        if (a < items.length && items[a][0] < items[best][0]) best = a;
        if (b < items.length && items[b][0] < items[best][0]) best = b;
        if (best === i) break;
        [items[best], items[i]] = [items[i], items[best]];
        i = best;
      }
    }
    return top;
  }
}

export class RouteGrid {
  /** @param free (x, y, radius) → свободно ли место для человека */
  constructor(rooms, free) {
    const box = bounds(rooms);
    this.free = free;
    this.x = box.x;
    this.y = box.y;
    this.columns = Math.ceil(box.w / CELL) + 1;
    this.rows = Math.ceil(box.d / CELL) + 1;
    /** 0 — занято, 1 — тесно, 2 — свободно. */
    this.cells = new Uint8Array(this.columns * this.rows);
    for (let i = 0; i < this.cells.length; i++) {
      const [x, y] = this.point(i);
      if (free(x, y, 0.2)) this.cells[i] = free(x, y, 0.32) ? 2 : 1;
    }
  }
  point(i) {
    return [this.x + (i % this.columns) * CELL, this.y + Math.floor(i / this.columns) * CELL];
  }
  /** Ближайшая проходимая клетка. */
  cell([x, y], reach = null) {
    const [column, row] = [Math.round((x - this.x) / CELL), Math.round((y - this.y) / CELL)];
    for (let r = 0; r < 12; r++) {
      let best = -1;
      let near = Infinity;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const [c, l] = [column + dx, row + dy];
        if (c < 0 || l < 0 || c >= this.columns || l >= this.rows) continue;
        const i = l * this.columns + c;
        if (!this.cells[i] || (reach && !Number.isFinite(reach[i])) || dx * dx + dy * dy >= near) continue;
        near = dx * dx + dy * dy;
        best = i;
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  /** Расстояния от точки до всех клеток; с goal — только до неё. */
  spread(from, goal = -1) {
    const cost = new Float32Array(this.cells.length).fill(Infinity);
    const back = new Int32Array(this.cells.length).fill(-1);
    const start = this.cell(from);
    const heap = new Heap();
    if (start >= 0) {
      cost[start] = 0;
      heap.push(0, start);
    }
    const [gx, gy] = goal >= 0 ? [goal % this.columns, Math.floor(goal / this.columns)] : [0, 0];
    const ahead = (i) => (goal >= 0 ? Math.hypot((i % this.columns) - gx, Math.floor(i / this.columns) - gy) : 0);
    while (heap.items.length) {
      const [rank, i] = heap.pop();
      if (i === goal) break;
      if (rank > cost[i] + ahead(i) + 1e-3) continue;
      const [column, row] = [i % this.columns, Math.floor(i / this.columns)];
      for (const [dx, dy, length] of NEXT) {
        const [c, r] = [column + dx, row + dy];
        if (c < 0 || r < 0 || c >= this.columns || r >= this.rows) continue;
        const next = r * this.columns + c;
        if (!this.cells[next]) continue;
        const total = cost[i] + length * (this.cells[next] === 1 ? TIGHT : 1);
        if (total >= cost[next] - 1e-4) continue;
        cost[next] = total;
        back[next] = i;
        heap.push(total + ahead(next), next);
      }
    }
    return { cost, back };
  }
  /** @returns {number[][]} точки пути от from до to; пусто — дойти нельзя */
  path(from, to) {
    const goal = this.cell(to);
    if (goal < 0) return [];
    const { cost, back } = this.spread(from, goal);
    if (!Number.isFinite(cost[goal])) return [];
    const cells = [];
    for (let i = goal; i >= 0; i = back[i]) cells.push(i);
    return this.#straight(cells.reverse().map((i) => this.point(i)));
  }
  /** Убирает лишние точки там, где можно пройти напрямик. */
  #straight(points) {
    if (points.length < 3) return points;
    const kept = [points[0]];
    for (let i = 0; i < points.length - 1;) {
      let j = Math.min(points.length - 1, i + 40);
      while (j > i + 1 && !this.clear(points[i], points[j])) j--;
      kept.push(points[j]);
      i = j;
    }
    return kept;
  }
  clear(a, b, radius = 0.24) {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.07);
    for (let k = 1; k < steps; k++) if (!this.free(a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps, radius)) return false;
    return true;
  }
}
