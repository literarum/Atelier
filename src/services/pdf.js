/** Минимальный PDF: каждая страница — одно изображение JPEG точно в размер листа. */
import { canvasBlob } from "../core/dom.js";

const POINTS_PER_MM = 72 / 25.4;
const encoder = new TextEncoder();

/** Строка PDF в UTF-16BE: иначе кириллица в свойствах файла превратится в кракозябры. */
const utf16 = (text) => `<FEFF${[...text].flatMap((c) => c.length === 2 ? [c.charCodeAt(0), c.charCodeAt(1)] : [c.charCodeAt(0)]).map((v) => v.toString(16).padStart(4, "0")).join("").toUpperCase()}>`;

/** @param pages {{jpeg: Uint8Array, pixels: [w, h], sheet: [мм, мм]}[]} @returns {Uint8Array} */
export function imagePdf(pages, title) {
  const chunks = [];
  const offsets = [];
  let position = 0;
  const write = (part) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    position += bytes.length;
  };
  const object = (id, ...parts) => {
    offsets[id] = position;
    write(`${id} 0 obj\n`);
    parts.forEach(write);
    write("\nendobj\n");
  };
  write("%PDF-1.4\n");
  write(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const first = 4;
  object(1, "<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first + i * 3} 0 R`).join(" ")}] >>`);
  object(3, `<< /Title ${utf16(title)} /Producer (Atelier) >>`);
  pages.forEach(({ jpeg, pixels, sheet }, i) => {
    const id = first + i * 3;
    const [w, h] = sheet.map((mm) => (mm * POINTS_PER_MM).toFixed(3));
    const content = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    object(id + 1, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    object(id + 2, `<< /Type /XObject /Subtype /Image /Width ${pixels[0]} /Height ${pixels[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
  });
  const start = position;
  const size = first + pages.length * 3;
  write(`xref\n0 ${size}\n0000000000 65535 f \n`);
  for (let id = 1; id < size; id++) write(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  write(`trailer\n<< /Size ${size} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  const result = new Uint8Array(position);
  let at = 0;
  for (const chunk of chunks) {
    result.set(chunk, at);
    at += chunk.length;
  }
  return result;
}
/** Лист с холста: JPEG и размеры для imagePdf. Холст после этого пуст. */
export async function sheetImage(canvas, sheet) {
  const blob = await canvasBlob(canvas, "image/jpeg", 0.93);
  const page = { jpeg: new Uint8Array(await blob.arrayBuffer()), pixels: [canvas.width, canvas.height], sheet };
  // Память холста на iOS освобождается только явно.
  canvas.width = 0;
  return page;
}
