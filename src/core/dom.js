/** Мелкие помощники для работы со страницей. */
export const $ = (id) => document.getElementById(id);

/** Объединяет частые запросы перерисовки в один кадр. */
export function frameScheduler(callback) {
  let frame = 0;
  const schedule = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      callback();
    });
  };
  schedule.flush = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    callback();
  };
  return schedule;
}

/** Подгоняет растр холста под его CSS-размер. @returns {boolean} есть ли что рисовать */
export function fitCanvas(canvas, ratio) {
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (!width || !height) return false;
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  return true;
}

export const canvasBlob = (canvas, type = "image/png", quality = undefined) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("пустое изображение"))), type, quality);
  });

/** Значение цвета из tokens.css — чтобы холст и разметка использовали одну палитру. */
export const cssToken = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
