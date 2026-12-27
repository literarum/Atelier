/** Снимок 3D в файл: свет докапливается до чистого кадра, затем холст сохраняется картинкой. */
import { canvasBlob } from "../../core/dom.js";

const PHOTO_PIXELS = { low: 2.1e6, mid: 8.3e6, high: 8.3e6 };
const SETTLE_MS = 12000;
/** Как часто сообщать о ходе дела. */
const REPORT_MS = 120;

async function settle(view, step) {
  const start = performance.now();
  const spent = () => (performance.now() - start) / SETTLE_MS;
  let shown = start;
  while (spent() < 1 && view.engine && (view.engine.busy || view.render())) {
    if (step && performance.now() - shown > REPORT_MS) {
      shown = performance.now();
      // Сколько ещё копить свет, заранее неизвестно: полоса приближается к концу всё медленнее.
      await step(0.9 * (1 - Math.exp(-4 * spent())), "Уточняю свет и тени");
    } else await new Promise((done) => setTimeout(done));
  }
}
/**
 * Снимок того, что на экране. Буфер WebGL очищается после показа, поэтому файл снимается сразу после кадра.
 * @param large — для прогулки: крупнее, чем на экране
 * @param step — сообщает долю готовности
 */
export async function takeSnapshot(view, { large = false, step } = {}) {
  if (!view.engine) throw new Error("3D недоступно");
  const { clientWidth: width, clientHeight: height } = view.canvas;
  view.clean = true;
  view.stale = true;
  try {
    if (large && !view.simple) view.engine.resize(width, height, 4, PHOTO_PIXELS[view.engine.tierName]);
    await settle(view, step);
    await step?.(0.94, "Сохраняю картинку");
    view.render();
    return await canvasBlob(view.canvas);
  } finally {
    view.clean = false;
    view.resize();
    view.invalidate();
  }
}
