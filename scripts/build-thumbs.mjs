/**
 * Рисует картинки каталога и образцы материалов настоящим движком и складывает их в атласы assets/thumbs.
 * Запуск: npm run thumbs [items|surfaces]. Порядок картинок — порядок записей в базе, он же лежит в src/data/thumbs.js.
 */
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

const ROOT = new URL("..", import.meta.url);
const OUT = new URL("assets/thumbs/", ROOT);
const [only = "all"] = process.argv.slice(2);
/** Второй аргумент — часть имени листа: перерисовать только его. */
const [, filter = ""] = process.argv.slice(2);
const WORKERS = 3;
const COLUMNS = 8;
const [ITEM, SURFACE] = [224, 96];

const { CATALOG } = await import("../src/data/catalog.js");
const { SURFACES } = await import("../src/data/surfaces.js");
const { newObject } = await import("../src/services/editing.js");
const { furnish } = await import("../src/services/furnish.js");
const { SHEETS } = await import("../src/data/thumbs.js").catch(() => ({ SHEETS: {} }));

/** Имя файла латиницей: адреса с кириллицей ломаются на части серверов. */
const LATIN = Object.fromEntries([..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"].map((c, i) => [c, "a,b,v,g,d,e,e,zh,z,i,y,k,l,m,n,o,p,r,s,t,u,f,h,c,ch,sh,sch,,y,,e,yu,ya".split(",")[i]]));
const slug = (text) => [...text.toLowerCase()].map((c) => LATIN[c] ?? (/[a-z0-9]/.test(c) ? c : "-")).join("").replace(/-+/g, "-");
const groupBy = (list, key) => list.reduce((map, item) => map.set(item[key], [...(map.get(item[key]) ?? []), item]), new Map());

const jobs = [];
if (only !== "surfaces") for (const [group, list] of groupBy(CATALOG, "group")) jobs.push({ kind: "item", group, file: `i-${slug(group)}`, cell: ITEM,
  list: list.map((item) => ({ id: item.type, spec: furnish(newObject(item.type)), flat: Boolean(item.flat), z: item.z ?? 0 })) });
if (only !== "items") for (const [group, list] of groupBy(SURFACES, "group")) jobs.push({ kind: "surface", group, file: `s-${slug(group)}`, cell: SURFACE, list: list.map((s) => ({ id: s.id })) });
jobs.splice(0, jobs.length, ...jobs.filter((job) => job.file.includes(filter)));
jobs.sort((a, b) => b.list.length * b.cell - a.list.length * a.cell);

const server = await serve();
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
await mkdir(OUT, { recursive: true });
const sheets = only === "all" && !filter ? {} : structuredClone(SHEETS);

async function worker() {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error.message));
  await page.goto(`${server.url}package.json`);
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const started = Date.now();
    const { data, failed } = await page.evaluate(draw, { ...job, columns: COLUMNS });
    await writeFile(new URL(`${job.file}.webp`, OUT), Buffer.from(data, "base64"));
    sheets[job.file] = { kind: job.kind, group: job.group, cell: job.cell, ids: job.list.map((x) => x.id) };
    console.log(`${job.file}: ${job.list.length} шт., ${Math.round(data.length * 0.75 / 1024)} КБ, ${Math.round((Date.now() - started) / 1000)} с${failed.length ? `, ошибки: ${failed.join("; ")}` : ""}`);
  }
  await page.close();
}
await Promise.all(Array.from({ length: WORKERS }, worker));
await browser.close();
await server.close();

for (const name of await readdir(OUT)) if (!sheets[name.replace(".webp", "")]) await rm(new URL(name, OUT));
const sorted = Object.fromEntries(Object.entries(sheets).sort(([a], [b]) => (a < b ? -1 : 1)));
await writeFile(new URL("src/data/thumbs.js", ROOT), `/** Создано scripts/build-thumbs.mjs: какие картинки лежат в атласах assets/thumbs и в каком порядке. */
export const COLUMNS = ${COLUMNS};
export const SHEETS = Object.freeze({\n${Object.entries(sorted).map(([file, { kind, group, cell,
  ids }]) => `  "${file}": { kind: "${kind}", group: ${JSON.stringify(group)}, cell: ${cell}, ids: [\n${wrap(ids)}\n  ] },`).join("\n")}\n});\n`);

function wrap(ids) {
  const lines = [];
  let line = "   ";
  for (const id of ids) {
    if (line.length + id.length > 180) {
      lines.push(line);
      line = "   ";
    }
    line += ` "${id}",`;
  }
  return [...lines, line].join("\n");
}

/** Выполняется в странице: рисует каждую картинку и переносит её в общий лист. */
async function draw({ kind, list, cell, columns }) {
  const { Preview } = await import(new URL("src/components/render/preview.js", location.href).href);
  const canvas = document.createElement("canvas");
  const preview = new Preview(canvas, { texture: kind === "item" ? 512 : 512, ratio: 2 });
  preview.resize(cell, cell);
  const sheet = document.createElement("canvas");
  sheet.width = columns * cell;
  sheet.height = Math.ceil(list.length / columns) * cell;
  const ctx = sheet.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const failed = [];
  for (const [i, item] of list.entries()) {
    try {
      if (kind === "surface") preview.showSurface(item.id);
      else {
        const lies = item.flat || item.spec.model[0] === "worktop";
        Object.assign(preview.view, { yaw: 28, pitch: lies ? 40 : 15, zoom: 1 });
        // Лампы, шкафы и полки висят: тень на «полу» под ними была бы неправдой.
        preview.show({ ...item.spec, floor: item.z > 0.3 && !lies ? null : 0 });
      }
      preview.draw();
      ctx.drawImage(canvas, (i % columns) * cell, Math.floor(i / columns) * cell, cell, cell);
    } catch (error) {
      failed.push(`${item.id}: ${error.message}`);
    }
  }
  preview.dispose();
  const url = sheet.toDataURL("image/webp", kind === "item" ? 0.86 : 0.8);
  return { data: url.split(",")[1], failed };
}
