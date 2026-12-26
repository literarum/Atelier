/** История версий: снимок не чаще раза в несколько минут, старые прореживаются до одного в день. */
import { database } from "./database.js";

const INTERVAL_MS = 5 * 60 * 1000;
const RECENT = 20;
const DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const keyOf = (projectId, at) => `${projectId}|${at}`;
const parseKey = (key) => ({ key, projectId: key.slice(0, key.lastIndexOf("|")), at: Number(key.slice(key.lastIndexOf("|") + 1)) });

/** Какие снимки оставить: последние RECENT и по одному, самому позднему, за каждый из прошлых дней. */
export function outdated(times, now) {
  const sorted = [...times].sort((a, b) => b - a);
  const keep = new Set(sorted.slice(0, RECENT));
  const days = new Set();
  for (const at of sorted) {
    const day = Math.floor((now - at) / DAY_MS);
    if (day > DAYS || days.has(day)) continue;
    days.add(day);
    keep.add(at);
  }
  return sorted.filter((at) => !keep.has(at));
}

export class Versions {
  constructor(now = Date.now) {
    this.now = now;
    this.last = new Map();
  }
  async list(projectId) {
    const keys = (await database.keys("versions")).map(parseKey).filter((v) => v.projectId === projectId);
    return keys.sort((a, b) => b.at - a.at);
  }
  read(key) {
    return database.get("versions", key);
  }
  /** Сохраняет состояние, если с прошлого снимка прошло достаточно времени. force — без ожидания. */
  async capture(project, { force = false } = {}) {
    const id = project.meta?.id;
    const at = this.now();
    if (!id || (!force && at - (this.last.get(id) ?? 0) < INTERVAL_MS)) return false;
    this.last.set(id, at);
    await database.set("versions", keyOf(id, at), JSON.stringify(project));
    const times = (await this.list(id)).map((v) => v.at);
    await Promise.all(outdated(times, at).map((time) => database.remove("versions", keyOf(id, time))));
    return true;
  }
  async forget(projectId) {
    await Promise.all((await this.list(projectId)).map((v) => database.remove("versions", v.key)));
  }
}
