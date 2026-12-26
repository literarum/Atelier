/**
 * Исходная реконструкция по изображению. Координаты сняты с пропорций чертежа (assets/images/reference-plan.jpg)
 * и НЕ являются обмером. Точный адрес намеренно не хранится в коде: репозиторий и сайт публичны.
 */

const door = (id, axis, coord, at, width, leafWidth, hinge, flip) => ({
  id, kind: "door", axis, coord, at, width, leafWidth, hinge, height: 2.07, sill: 0, flip, confidence: "estimated",
});
const windowOpening = (id, coord, at, width) => ({
  id, kind: "window", axis: "h", coord, at, width, height: 1.3, sill: 0.85, confidence: "estimated",
});
const fixture = (id, type, [x, y], [w, d, h], rotation, color) => ({
  id, type, x, y, w, d, h, rotation, color, locked: false,
});

export const INITIAL = {
  version: 2,
  meta: {
    title: "Квартира № 8",
    address: "Ульяновск",
    source: "Чертёж пользователя; координаты из пропорций изображения; дверные полотна 600/700/800 мм и проёмы 710/810/910 мм — проектные ориентиры, не обмер БТИ",
    date: "2026-10-30",
    revision: "2026-12-26",
    scaleStatus: "estimated-from-image",
  },
  settings: {
    wallHeight: 2.5, wallThickness: 0.14, grid: 0.05, snap: true, dimensions: false, walls: true, furniture: true,
    labels: true, openings: true, ceiling: false, notes: true, reference: false, cutaway: true,
  },
  // Кухня и прихожая составлены из двух прямоугольников каждая (общий `zone`), шов между частями — не стена.
  rooms: [
    { id: "r-bedroom", name: "Спальня", x: 0, y: 0, w: 3.02, d: 3.43, color: "#f2f0ed" },
    { id: "r-closet", name: "Кладовая", x: 0, y: 3.43, w: 3.02, d: 1.51, color: "#eeeae3" },
    { id: "r-living", name: "Гостиная", x: 3.02, y: 0, w: 2.95, d: 4.94, color: "#f4f1ec" },
    { id: "r-kitchen", name: "Кухня", zone: "kitchen", x: 5.97, y: 0, w: 3.18, d: 1.96, color: "#edf3ec" },
    { id: "r-kitchen-alcove", name: "Кухня · ниша", zone: "kitchen", label: false, x: 5.97, y: 1.96, w: 0.88, d: 0.48, color: "#edf3ec" },
    { id: "r-bath", name: "С/У", x: 6.85, y: 1.96, w: 2.3, d: 1.74, color: "#e6eff0" },
    { id: "r-hall-alcove", name: "Прихожая · проход", zone: "hall", label: false, x: 5.97, y: 2.44, w: 0.88, d: 1.26, color: "#f2eee5" },
    { id: "r-hall", name: "Прихожая", zone: "hall", x: 5.97, y: 3.7, w: 3.18, d: 1.24, color: "#f2eee5" },
    { id: "r-balcony", name: "Балкон", kind: "balcony", x: 3.02, y: -0.72, w: 2.95, d: 0.72, color: "#e5eee8" },
  ],
  openings: [
    door("p-entry", "v", 9.15, 4.25, 0.91, 0.8, "start", false),
    door("p-living-hall", "v", 5.97, 4.33, 0.81, 0.7, "end", true),
    door("p-living-bedroom", "v", 3.02, 0.86, 0.81, 0.7, "start", false),
    door("p-closet", "h", 3.43, 1.52, 0.71, 0.6, "end", false),
    door("p-living-kitchen", "v", 5.97, 0.88, 0.81, 0.7, "start", false),
    door("p-bath", "v", 6.85, 3.23, 0.71, 0.6, "end", true),
    door("p-balcony", "h", 0, 3.72, 0.81, 0.7, "start", true),
    windowOpening("p-win-bedroom", 0, 1.48, 1.37),
    windowOpening("p-win-living", 0, 4.7, 1.02),
    windowOpening("p-win-kitchen", 0, 7.49, 1.35),
  ],
  // На чертеже есть только плита, мойка и сантехника; остальную мебель добавляет пользователь.
  objects: [
    fixture("f-stove", "stove", [8.73, 0.64], [0.54, 0.54, 0.86], 90, "#b9bfbd"),
    fixture("f-kitchen-sink", "sink", [8.73, 1.51], [0.53, 0.44, 0.86], 90, "#f0f0ed"),
    fixture("f-bath", "bathtub", [8.24, 2.33], [1.4, 0.56, 0.58], 0, "#dde8e7"),
    fixture("f-bath-sink", "sink", [8.77, 2.86], [0.45, 0.43, 0.85], 90, "#e6ece9"),
    fixture("f-wc", "toilet", [8.68, 3.31], [0.42, 0.66, 0.72], 90, "#e8ece9"),
  ],
  annotations: [],
};
