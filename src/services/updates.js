/** Обновления: сравнение версий и чтение version.json. Проект и личные данные никуда не отправляются. */
import { DOWNLOAD, HOME, VERSION } from "../data/release.js";

/** Мёртвая сеть может молчать минутами: столько ждём ответа о версии. */
const WAIT_MS = 15_000;
/** Примерный размер автономного файла. */
const USUAL_BYTES = 9.2e6;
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
  const response = await fetch(new URL("version.json", base), { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(WAIT_MS) });
  if (!response.ok) throw Error(`сайт ответил ${response.status}`);
  const release = await response.json();
  if (!releaseValid(release)) throw Error("файл версии повреждён");
  return { ...release, newer: compareVersions(release.version, VERSION) > 0 };
}
const downloadUrl = () => new URL(DOWNLOAD, isStandalone() ? HOME : document.baseURI).href;
/** Свежий автономный файл. Ссылка на чужой сайт открыла бы страницу вместо сохранения, поэтому файл сначала читается целиком. */
export async function standaloneFile(onProgress) {
  const response = await fetch(downloadUrl(), { credentials: "omit", referrerPolicy: "no-referrer" });
  if (!response.ok) throw Error(`сайт ответил ${response.status}`);
  // У сжатого ответа в заголовке длина архива, а читаются распакованные байты: тогда берётся обычный размер файла.
  const total = (!response.headers.get("Content-Encoding") && Number(response.headers.get("Content-Length"))) || USUAL_BYTES;
  const pieces = [];
  let got = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    pieces.push(value);
    got += value.length;
    await onProgress?.(Math.min(0.99, got / Math.max(total, got)));
  }
  return new Blob(pieces, { type: "text/html" });
}
