/** Чертёж в файл: SVG для печати в масштабе и DXF R12 для чертёжных программ. Размеры на входе в метрах. */
import { round } from "../core/utils.js";

const escapeXml = (value) => value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, "");

/**
 * SVG в миллиметрах. @param items линии и надписи @param layers {код: {name, color, dxf}} @param area {x, y, w, d}
 * @param options {{title, scale, pad, stroke}} scale — сколько миллиметров листа приходится на метр
 */
export function svgOf(items, layers, area, { title = "Чертёж", scale = 20, pad = 1, stroke = 0.015 } = {}) {
  const n = (v) => round(v, 4);
  const [w, d] = [area.w + 2 * pad, area.d + 2 * pad];
  const groups = Object.entries(layers).map(([id, { name, color }]) => {
    const body = items.filter((i) => i.layer === id).map((i) => {
      if (i.kind === "text") {
        const turn = i.rotation ? ` transform="rotate(${i.rotation} ${n(i.x)} ${n(i.y)})"` : "";
        return `<text x="${n(i.x)}" y="${n(i.y)}" font-size="${n(i.size)}" fill="${color}" stroke="none"${turn}>${escapeXml(i.value)}</text>`;
      }
      if (i.kind === "circle") return `<circle cx="${n(i.x)}" cy="${n(i.y)}" r="${i.radius}"/>`;
      return `<${i.closed ? "polygon" : "polyline"} points="${i.points.map((p) => p.map(n).join(",")).join(" ")}" fill="${i.fill ?? "none"}"${i.stroke === false ? ' stroke="none"' : ""}/>`;
    });
    return `<g id="${id}" stroke="${color}"><title>${name}</title>${body.join("")}</g>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${n(w * scale)}mm" height="${n(d * scale)}mm" ` +
    `viewBox="${n(area.x - pad)} ${n(area.y - pad)} ${n(w)} ${n(d)}" fill="none" stroke-width="${stroke}" stroke-linejoin="round" ` +
    `font-family="Inter, Arial, sans-serif" text-anchor="middle"><title>${escapeXml(title)}</title>\n${groups.join("\n")}\n</svg>`;
}

/** DXF R12 — самый старый формат, который открывает любая чертёжная программа. Единица — миллиметр. */
export function dxfOf(items, layers, area) {
  const out = [];
  const group = (...pairs) => {
    for (let i = 0; i < pairs.length; i += 2) out.push(String(pairs[i]), String(pairs[i + 1]));
  };
  const mm = (v) => (v * 1000).toFixed(3);
  // В R12 нет Юникода, кириллица записывается кодами \U+XXXX.
  const ascii = (value) => value.replace(/[\r\n]+/g, " ").replace(/[^\x20-\x7e]/g, (c) => `\\U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  group(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 9, "$INSUNITS", 70, 4,
    9, "$EXTMIN", 10, mm(area.x), 20, mm(-area.y - area.d), 9, "$EXTMAX", 10, mm(area.x + area.w), 20, mm(-area.y), 0, "ENDSEC");
  const list = Object.entries(layers);
  group(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LTYPE", 70, 1, 0, "LTYPE", 2, "CONTINUOUS", 70, 0, 3, "Solid line", 72, 65, 73, 0, 40, 0, 0, "ENDTAB");
  group(0, "TABLE", 2, "LAYER", 70, list.length);
  for (const [id, { dxf }] of list) group(0, "LAYER", 2, id, 70, 0, 62, dxf, 6, "CONTINUOUS");
  group(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");
  for (const i of items) {
    if (i.kind === "text") {
      group(0, "TEXT", 8, i.layer, 10, mm(i.x), 20, mm(-i.y), 30, 0, 40, mm(i.size), 1, ascii(i.value), 50, -i.rotation, 72, 1, 73, 2, 11, mm(i.x), 21, mm(-i.y), 31, 0);
    } else if (i.kind === "circle") group(0, "CIRCLE", 8, i.layer, 10, mm(i.x), 20, mm(-i.y), 30, 0, 40, mm(i.radius));
    else {
      group(0, "POLYLINE", 8, i.layer, 66, 1, 10, 0, 20, 0, 30, 0, 70, i.closed ? 1 : 0);
      for (const [x, y] of i.points) group(0, "VERTEX", 8, i.layer, 10, mm(x), 20, mm(-y), 30, 0);
      group(0, "SEQEND", 8, i.layer);
    }
  }
  group(0, "ENDSEC", 0, "EOF");
  return `${out.join("\r\n")}\r\n`;
}
