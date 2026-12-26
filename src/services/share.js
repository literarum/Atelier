/** Проект внутри ссылки: сжатые данные в части адреса после #, которая не отправляется на сервер. */
import { parseProject } from "./validation.js";

const PREFIX = "#p=";
/** Предел распаковки защищает от «архивной бомбы» в чужой ссылке. */
const MAX_UNPACKED = 4 * 1024 * 1024;
export const LONG_LINK = 8000;

const pipe = (bytes, stream) => new Blob([bytes]).stream().pipeThrough(stream);

async function collect(stream, limit) {
  const chunks = [];
  let size = 0;
  for (const reader = stream.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw Error("проект в ссылке слишком большой");
    }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
export async function packText(text) {
  const bytes = await collect(pipe(new TextEncoder().encode(text), new CompressionStream("deflate-raw")), Infinity);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export async function unpackText(code) {
  const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(await collect(pipe(bytes, new DecompressionStream("deflate-raw")), MAX_UNPACKED));
}

/** Личное и тяжёлое в ссылку не попадает: адрес, заметки обмера, загруженный чертёж. Цены и оплаты — только по явному согласию. */
export function shareable(project, { budget = false } = {}) {
  const { underlay, ...rest } = structuredClone(project);
  const { title, scaleStatus, calibration } = rest.meta ?? {};
  rest.meta = { title, scaleStatus, calibration };
  if (!budget) delete rest.budget;
  for (const list of [rest.walls, rest.points]) for (const item of list ?? []) delete item.note;
  return rest;
}
export async function projectLink(project, page = location.href, options = {}) {
  return page.split("#")[0] + PREFIX + (await packText(JSON.stringify(shareable(project, options))));
}
export const hasSharedProject = (hash) => hash.startsWith(PREFIX);
export async function readSharedProject(hash) {
  return parseProject(await unpackText(hash.slice(PREFIX.length)));
}
