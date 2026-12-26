/**
 * Подложка чертежа. scale/offset заданы в долях ширины изображения и связывают пиксели с метрами модели:
 * габарит квартиры 9,15 м занимает 79 % ширины картинки.
 * При сборке автономного файла этот модуль заменяется версией с data: URL.
 */
export const REFERENCE = Object.freeze({
  src: new URL("../../assets/images/reference-plan.jpg", import.meta.url).href,
  width: 1280,
  height: 782,
  modelWidth: 9.15,
  spanX: 0.79,
  offsetX: 0.097,
  offsetY: 0.081,
});
