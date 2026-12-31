/** Готовые планировки: условные примеры, не проекты конкретных серий домов. */
import { DEFAULT_SETTINGS } from "../core/constants.js";
import { demoProject } from "./demo-project.js";

const room = (id, name, x, y, w, d, color = "#f1efe9", extra = {}) => ({ id, name, x, y, w, d, color, ...extra });
const door = (id, axis, coord, at, width, hinge = "start", flip = false) => ({
  id, kind: "door", axis, coord, at, width, leafWidth: Math.round((width - 0.11) * 100) / 100, hinge, height: 2.07, sill: 0, flip, confidence: "estimated",
});
const pane = (id, axis, coord, at, width) => ({ id, kind: "window", axis, coord, at, width, height: 1.4, sill: 0.85, confidence: "estimated" });
const project = (title, rooms = [], openings = []) => ({
  version: 3, meta: { title, address: "", scaleStatus: "example" }, settings: { ...DEFAULT_SETTINGS },
  rooms, openings, objects: [], annotations: [], walls: [], points: [], comments: [],
});
const [WET, HALL, KITCHEN] = ["#e6eff0", "#f2eee5", "#edf3ec"];

/** С него начинает каждый новый человек: чужой квартиры в приложении нет. */
export const blankProject = () => project("Новый проект");

/** create(make): make создаёт предмет каталога, нужен только обставленному примеру. */
export const TEMPLATES = Object.freeze([
  { id: "demo", name: "Обставленный пример", note: "45 м², отделка, мебель и свет", create: demoProject },
  { id: "blank", name: "Пустой проект", note: "Начать с обмера или своего чертежа", create: blankProject },
  {
    id: "studio", name: "Студия", note: "24 м², кухня в общей комнате",
    create: () => project("Студия", [
      room("t-main", "Комната", 0, 0, 4, 4.4), room("t-bath", "С/У", 0, 4.4, 1.9, 1.6, WET), room("t-hall", "Прихожая", 1.9, 4.4, 2.1, 1.6, HALL),
    ], [door("t-d1", "h", 4.4, 3.2, 0.81), door("t-d2", "v", 1.9, 5.4, 0.71, "end", true), door("t-d3", "h", 6, 3, 0.91), pane("t-w1", "h", 0, 2, 2.05)]),
  },
  {
    id: "one", name: "Однокомнатная", note: "41 м², отдельная кухня",
    create: () => project("Однокомнатная квартира", [
      room("t-living", "Комната", 0, 0, 3.4, 5.4), room("t-kitchen", "Кухня", 3.4, 0, 2.9, 3.2, KITCHEN),
      room("t-bath", "С/У", 3.4, 3.2, 1.8, 2.2, WET), room("t-hall", "Прихожая", 5.2, 3.2, 1.1, 2.2, HALL), room("t-corridor", "Коридор", 0, 5.4, 6.3, 1.1, HALL),
    ], [
      door("t-d1", "h", 5.4, 2.6, 0.81), door("t-d2", "h", 3.2, 5.75, 0.81), door("t-d3", "h", 5.4, 4.5, 0.71, "end", true), door("t-d4", "v", 6.3, 5.95, 0.91, "end", true),
      { ...door("t-d5", "h", 5.4, 5.75, 0.9), style: "arch" }, pane("t-w1", "h", 0, 1.7, 1.45), pane("t-w2", "h", 0, 4.85, 1.35),
    ]),
  },
  {
    id: "two", name: "Двухкомнатная", note: "60 м², комнаты на разные стороны",
    create: () => project("Двухкомнатная квартира", [
      room("t-living", "Гостиная", 0, 0, 3.6, 5), room("t-kitchen", "Кухня", 3.6, 0, 3, 3.4, KITCHEN), room("t-bath", "С/У", 3.6, 3.4, 3, 1.6, WET),
      room("t-hall", "Коридор", 0, 5, 6.6, 1.3, HALL), room("t-bedroom", "Спальня", 0, 6.3, 3.2, 4), room("t-store", "Гардеробная", 3.2, 6.3, 3.4, 1.6),
    ], [
      door("t-d1", "h", 5, 1.9, 0.81), door("t-d2", "v", 3.6, 2.6, 0.81), door("t-d3", "h", 5, 5.6, 0.71), door("t-d4", "h", 6.3, 1.6, 0.81, "end", true),
      door("t-d5", "h", 6.3, 4.9, 0.71, "end", true), door("t-d6", "v", 6.6, 5.65, 0.91, "end", true),
      pane("t-w1", "h", 0, 1.8, 2.05), pane("t-w2", "h", 0, 5.1, 1.45), pane("t-w3", "h", 10.3, 1.6, 1.45),
    ]),
  },
]);
