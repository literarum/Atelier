/** Кладёт готовый редактор в приложение-оболочку для iPhone и iPad и собирает архив dist/Atelier8.swiftpm.zip. */
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { crc32, deflateRawSync } from "node:zlib";
import { buildStandalone } from "./build-standalone.mjs";

const ROOT = new URL("..", import.meta.url);
const APP = "Atelier8.swiftpm";
const folder = new URL(`ios/${APP}/`, ROOT);

/** Обычный архив ZIP без шифрования. Флаг 0x0800: имена в UTF-8. */
function zip(files) {
  const parts = [];
  const list = [];
  let at = 0;
  for (const { name, data } of files) {
    const title = Buffer.from(name);
    const packed = deflateRawSync(data, { level: 9 });
    const about = Buffer.alloc(26);
    [20, 0x0800, 8, 0, 0x5c21].forEach((v, i) => about.writeUInt16LE(v, i * 2));
    [crc32(data), packed.length, data.length].forEach((v, i) => about.writeUInt32LE(v, 10 + i * 4));
    about.writeUInt16LE(title.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    parts.push(Buffer.from("PK\x03\x04", "latin1"), about, title, packed);
    list.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), about, tail, title);
    at += 4 + about.length + title.length + packed.length;
  }
  const index = Buffer.concat(list);
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1");
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(index.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, index, end]);
}

await mkdir(new URL("Resources/", folder), { recursive: true });
await writeFile(new URL("Resources/atelier8-standalone.html", folder), await buildStandalone());
const names = (await readdir(folder, { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && !f.name.startsWith("."))
  .map((f) => `${f.parentPath}/${f.name}`.replaceAll("//", "/").split(`${APP}/`)[1]).sort();
const files = await Promise.all(names.map(async (name) => ({ name: `${APP}/${name}`, data: await readFile(new URL(name, folder)) })));
await mkdir(new URL("dist/", ROOT), { recursive: true });
const target = new URL(`dist/${APP}.zip`, ROOT);
const archive = zip(files);
await writeFile(target, archive);
console.log(`dist/${APP}.zip — ${Math.round(archive.length / 1024)} КБ, файлов: ${files.length}`);
