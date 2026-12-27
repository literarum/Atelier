/**
 * Текст на холсте, размеченном в метрах или миллиметрах. Кегль меньше пикселя Safari округляет:
 * буквы разъезжаются или накладываются. Поэтому шрифт всегда крупный, а нужный размер задаёт масштаб.
 */
import { PLAN_FONT } from "./plan-palette.js";

const EM = 64;
const setFont = (ctx, weight) => (ctx.font = `${weight} ${EM}px ${PLAN_FONT}`);

/** Ширина текста в единицах холста. */
export function textWidth(ctx, text, size, weight) {
  setFont(ctx, weight);
  return (ctx.measureText(text).width * size) / EM;
}

/** @param halo цвет обводки: сохраняет читаемость поверх стен и мебели; haloWidth — её толщина в единицах холста */
export function drawText(ctx, text, x, y, { size, weight, color, align = "center", baseline = "middle", halo = null, haloWidth = 0 }) {
  const zoom = size / EM;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(zoom, zoom);
  setFont(ctx, weight);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (halo) {
    ctx.lineWidth = haloWidth / zoom;
    ctx.lineJoin = "round";
    ctx.strokeStyle = halo;
    ctx.strokeText(text, 0, 0);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
/** Ширина текста заданным шрифтом для рисунка, который собирается без холста. */
export function canvasMeasure() {
  const ctx = document.createElement("canvas").getContext("2d");
  return (text, font) => {
    ctx.font = font;
    return ctx.measureText(text).width;
  };
}
