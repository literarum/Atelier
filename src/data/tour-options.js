/** Автообзор: что показывать, как подробно и с какой скоростью. */

/**
 * pace — скорость шага, м/с; dwell — секунды у каждой остановки; gaze — быстрота поворота головы; near — насколько близко подходить;
 * items — 0…3: какие предметы; fronts — дверцы и ящики; openings, windows — двери и окна; around — секунды кругового осмотра комнаты.
 */
const base = {
  pace: 1.1, dwell: 1.8, gaze: 1, near: 1, around: 6, items: 1, fronts: "none", run: false, doors: "pass", windows: "none", points: false,
  finishes: false, light: "project", lamps: false, keepOpen: false, captions: true, map: true, loop: false, balcony: true, start: "entry", skip: [],
};
export const TOUR_PRESETS = Object.freeze([
  ["sprint", "Бегом", "Все комнаты без остановок у вещей", { ...base, pace: 2.4, gaze: 1.6, dwell: 0.6, around: 2.5, items: 0 }],
  ["overview", "Обзор", "Комнаты и крупная мебель", base],
  ["attentive", "Внимательно", "Мебель, окна, двери, дверцы и отделка", { ...base, pace: 0.9, dwell: 2.4, around: 8, items: 2, fronts: "whole", run: true, doors: "stop", windows: "whole", finishes: true, lamps: true }],
  ["everything", "Каждая деталь", "Каждый ящик, створка, кран, выключатель и прибор", {
    ...base, pace: 0.75, dwell: 2.8, gaze: 0.85, near: 0.9, around: 10, items: 3, fronts: "each", run: true, doors: "stop", windows: "each", points: true, finishes: true, lamps: true }],
]);
export const TOUR_USUAL = Object.freeze({ ...base });
export const TOUR_RANGES = Object.freeze({
  pace: [0.4, 3, 0.1, "Скорость шага", "м/с"], dwell: [0.3, 10, 0.1, "Остановка у предмета", "с"], around: [0, 20, 0.5, "Осмотр комнаты с порога", "с"],
  gaze: [0.4, 2, 0.1, "Поворот головы", "×"], near: [0.6, 1.6, 0.05, "Расстояние до предмета", "×"],
});
export const TOUR_CHOICES = Object.freeze({
  items: ["Какие предметы", [[0, "Не останавливаться"], [1, "Крупная мебель и техника"], [2, "Вся мебель, техника и свет"], [3, "Всё, включая мелочи и декор"]]],
  fronts: ["Дверцы и ящики", [["none", "Не открывать"], ["whole", "Открывать предмет целиком"], ["each", "По одному, с содержимым"]]],
  doors: ["Двери", [["pass", "Открывать на ходу"], ["stop", "Останавливаться у каждой"]]],
  windows: ["Окна", [["none", "Не останавливаться"], ["look", "Посмотреть"], ["whole", "Открыть целиком"], ["each", "Каждую створку"]]],
  light: ["Свет", [["project", "Как в проекте"], ["day", "День"], ["evening", "Вечер с лампами"], ["both", "Сначала день, потом вечер"]]],
  start: ["Откуда начать", [["entry", "От входной двери"], ["here", "С выбранного помещения"]]],
});
export const TOUR_FLAGS = Object.freeze([
  ["run", "Включать технику, плиту и воду"], ["lamps", "Включать свет в комнате при входе"], ["points", "Показывать розетки, выключатели и щит"],
  ["finishes", "Останавливаться на полу, стенах и потолке"], ["balcony", "Выходить на балкон"], ["keepOpen", "Оставлять открытое открытым"],
  ["captions", "Подписи с размерами и ценой"], ["map", "Мини-карта"], ["loop", "Повторять по кругу"],
]);
export const TOUR_RATES = Object.freeze([0.5, 1, 1.5, 2, 3, 5]);
