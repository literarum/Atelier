/**
 * Из чего сделаны окно, балконный блок или остекление: [код, название, обычная рама, обычные материалы частей].
 * Всё, что человек настроил сам, важнее: смена материала рамы меняет только обычные значения.
 */
const WOOD = { profile: 0.078, depth: 0.078, panes: 2 };
const WHITE = "plastic.white";
const pvc = (main, outer = main) => ({ main, outer, handle: "metal.steel" });
const metal = (main, handle = main) => ({ main, outer: main, drip: main, handle });
export const WINDOW_MAKES = Object.freeze([
  ["pvc", "Пластик (ПВХ), белый", {}, pvc(WHITE)],
  ["pvcoak", "Пластик, плёнка «золотой дуб»", {}, pvc("framefilm.oak")],
  ["pvcwalnut", "Пластик, плёнка «орех»", {}, pvc("framefilm.walnut")],
  ["pvcgraphite", "Пластик, антрацит", {}, pvc("plastic.graphite")],
  ["pvctwo", "Пластик: белый в комнате, антрацит с улицы", {}, pvc(WHITE, "plastic.graphite")],
  ["wood", "Дерево: сосна", WOOD, pvc("solid.pine")],
  ["oak", "Дерево: дуб", WOOD, { ...pvc("solid.oak"), handle: "metal.brass" }],
  ["woodwhite", "Дерево, белая эмаль", WOOD, pvc("enamelmatt.white")],
  ["woodalu", "Дерево, снаружи алюминий", { ...WOOD, depth: 0.09 }, { ...pvc("solid.oak", "coated.graphite"), drip: "coated.graphite" }],
  ["aluwarm", "Алюминий тёплый, графит", { profile: 0.06, depth: 0.072, panes: 2 }, metal("coated.graphite")],
  ["alucold", "Алюминий холодный, белый", { profile: 0.045, depth: 0.05, panes: 1 }, metal("coated.white")],
  ["steel", "Сталь, тонкая рама «лофт»", { profile: 0.036, depth: 0.05, panes: 2 }, metal("coated.black")],
]);
const MAP = new Map(WINDOW_MAKES.map(([key, name, fit, mats]) => [key, { name, fit, mats }]));
export const makeOf = (fit) => MAP.get(fit?.make) ?? MAP.get("pvc");
