/** Обновления: сравнение версий и чтение version.json. Проект и личные данные никуда не отправляются. */
import { DOWNLOAD, HOME, VERSION } from "../data/release.js";

const parts = (version) => String(version).split(".").map(Number);
/** @returns {number} больше нуля, если a новее b */
export function compareVersions(a, b) {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
/** Автономный файл открыт с диска: страница сайта ему не «своя». */
export const isStandalone = () => document.documentElement.dataset.sprite !== undefined;
const releaseValid = (v) => Boolean(v && /^\d+\.\d+\.\d+$/.test(v.version) && Array.isArray(v.changes) && v.changes.every((c) => typeof c === "string"));

/** Спрашивает у сайта последнюю версию. @returns {Promise<{version, date, changes, newer}>} */
export async function latestRelease() {
  const base = isStandalone() ? HOME : document.baseURI;
  const response = await fetch(new URL("version.json", base), { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
  if (!response.ok) throw Error(`сайт ответил ${response.status}`);
  const release = await response.json();
  if (!releaseValid(release)) throw Error("файл версии повреждён");
  return { ...release, newer: compareVersions(release.version, VERSION) > 0 };
}
export const downloadUrl = () => new URL(DOWNLOAD, isStandalone() ? HOME : document.baseURI).href;
