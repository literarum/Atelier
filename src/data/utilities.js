/** Точки электрики и сантехники. height — обычная высота установки, м; это исходное значение, а не требование норм. */
export const POINT_KINDS = Object.freeze([
  { id: "socket", name: "Розетка", group: "Электрика", height: 0.3, wall: true, color: "#b4560f" },
  { id: "socket2", name: "Двойная розетка", group: "Электрика", height: 0.3, wall: true, color: "#b4560f" },
  { id: "socketwet", name: "Влагозащищённая розетка", group: "Электрика", height: 1.1, wall: true, color: "#b4560f" },
  { id: "switch", name: "Выключатель", group: "Электрика", height: 0.9, wall: true, color: "#b4560f" },
  { id: "switch2", name: "Двухклавишный выключатель", group: "Электрика", height: 0.9, wall: true, color: "#b4560f" },
  { id: "light", name: "Вывод под светильник", group: "Электрика", height: 2.5, wall: false, color: "#b4560f" },
  { id: "panel", name: "Электрощит", group: "Электрика", height: 1.5, wall: true, color: "#b4560f" },
  { id: "internet", name: "Интернет и ТВ", group: "Электрика", height: 0.3, wall: true, color: "#6b4fb3" },
  { id: "cold", name: "Холодная вода", group: "Сантехника", height: 0.5, wall: true, color: "#1f6fb5" },
  { id: "hot", name: "Горячая вода", group: "Сантехника", height: 0.5, wall: true, color: "#b83232" },
  { id: "drain", name: "Канализация", group: "Сантехника", height: 0.1, wall: true, color: "#5b6b45" },
  { id: "riser", name: "Стояк", group: "Сантехника", height: 0, wall: false, color: "#5b6b45" },
  { id: "gas", name: "Газ", group: "Сантехника", height: 0.8, wall: true, color: "#8a6d00" },
  { id: "vent", name: "Вентиляция", group: "Сантехника", height: 2.2, wall: true, color: "#3d7a78" },
]);
export const POINT_MAP = new Map(POINT_KINDS.map((k) => [k.id, k]));
