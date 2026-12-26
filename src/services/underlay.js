/**
 * Свой чертёж под планом. Изображение лежит в базе браузера, в проекте — его место и масштаб:
 * x, y — левый верхний угол в метрах, scale — метров в пикселе, rotation — поворот вокруг этого угла.
 */
import { LIMITS } from "../core/constants.js";
import { finite, round, uid } from "../core/utils.js";
import { database } from "./database.js";

const DEGREE = Math.PI / 180;
const DEFAULT_WIDTH_M = 10;

/** Поворачивает точку вокруг начала координат. */
const turn = ([x, y], degrees) => {
  const [c, s] = [Math.cos(degrees * DEGREE), Math.sin(degrees * DEGREE)];
  return [x * c - y * s, x * s + y * c];
};
export const underlayCorners = (u) => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([kx, ky]) => {
  const [x, y] = turn([kx * u.width * u.scale, ky * u.height * u.scale], u.rotation);
  return [u.x + x, u.y + y];
});
export function createUnderlay({ image, name, width, height }, area) {
  const scale = (area?.w || DEFAULT_WIDTH_M) / width;
  return { image, name: name.slice(0, 200), width, height, x: round(area?.x ?? 0), y: round(area?.y ?? 0), scale, rotation: 0, opacity: 0.5 };
}

/**
 * Привязка по отрезку p–q на чертеже: настоящая длина задаёт масштаб, axis выравнивает поворот.
 * Точка p остаётся на месте.
 */
export function calibrateUnderlay(underlay, p, q, actual, axis = "") {
  const drawn = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (!finite(actual) || actual <= 0) throw Error("Введите настоящую длину больше нуля");
  if (drawn < 0.001) throw Error("Точки слишком близко друг к другу");
  const factor = actual / drawn;
  const current = Math.atan2(q[1] - p[1], q[0] - p[0]) / DEGREE;
  const nearest = (step, offset) => Math.round((current - offset) / step) * step + offset;
  const rotate = axis === "h" ? nearest(180, 0) - current : axis === "v" ? nearest(180, 90) - current : 0;
  const [dx, dy] = turn([underlay.x - p[0], underlay.y - p[1]], rotate);
  const scale = underlay.scale * factor;
  if (scale < 1e-5 || scale > 1) throw Error("Масштаб получается неправдоподобным. Проверьте длину");
  return { ...underlay, scale, rotation: round((((underlay.rotation + rotate) % 360) + 360) % 360, 4), x: round(p[0] + dx * factor, 6), y: round(p[1] + dy * factor, 6) };
}

/** Уменьшает снимок и пересохраняет в JPEG: заодно исчезают метаданные вместе с координатами съёмки. */
export async function readImage(file) {
  if (!/^image\/(jpeg|png|webp|gif|bmp|avif|heic|heif)$/.test(file.type)) throw Error("Нужен файл изображения: JPG, PNG или WebP. PDF сначала сохраните как картинку");
  if (file.size > LIMITS.imageBytes) throw Error("Изображение больше 30 МБ");
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw Error("Браузер не смог прочитать это изображение. Сохраните его в JPG или PNG");
  }
  const ratio = Math.min(1, LIMITS.imageSide / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(bitmap.width * ratio)), height: Math.max(1, Math.round(bitmap.height * ratio)) });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = canvas.toDataURL("image/jpeg", 0.82);
  const image = uid();
  await database.set("images", image, data);
  return { image, name: file.name, width: canvas.width, height: canvas.height };
}
export const underlayData = (underlay) => database.get("images", underlay.image);

/** Файл проекта носит изображение в себе, а в памяти браузера оно хранится отдельно. */
export async function embedImage(project) {
  if (!project.underlay) return project;
  const data = await underlayData(project.underlay);
  return data ? { ...project, underlay: { ...project.underlay, data } } : project;
}
export async function extractImage(project) {
  if (!project.underlay?.data) return project;
  const { data, ...underlay } = project.underlay;
  await database.set("images", underlay.image, data);
  return { ...project, underlay };
}
