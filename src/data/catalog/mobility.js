/** Электросамокаты и всё, что стоит у входа рядом с ними. Диаметр колеса — в метрах: 10 дюймов — это 0,254 м. */
const base = { group: "Прихожая", sub: "Электросамокаты", room: "Прихожая", shape: "box", icon: "scooter", gen: "scooter", free: true, mats: { metal: "metal.steel", accent: "enamelgloss.terracotta" } };
export const MOBILITY = Object.freeze([
  { ...base, items: [
    ["scooter", "Электросамокат городской", 1.13, 0.47, 1.18, "coated.graphite", { wheel: 0.254 }], ["escooter_white", "Электросамокат городской белый", 1.08, 0.44, 1.14, "coated.white", { wheel: 0.216, tyre: "solid" }],
    ["escooter_light", "Электросамокат лёгкий", 1.02, 0.42, 1.1, "metal.steel", { wheel: 0.203, tyre: "solid", brake: "none", drive: "front" }], ["escooter_comfort", "Электросамокат с подвеской", 1.2, 0.56,
      1.22, "coated.black", { wheel: 0.254, spring: true, screen: "big" }],
    ["escooter_glow", "Электросамокат с подсветкой", 1.18, 0.5, 1.2, "coated.black", { wheel: 0.254, glow: true, grip: "dots" }], ["escooter_offroad", "Электросамокат внедорожный", 1.3, 0.64,
      1.3, "coated.black", { wheel: 0.279, dual: true, tyre: "knobby", drive: "both", screen: "big" }],
    ["escooter_power", "Электросамокат мощный с двумя моторами", 1.36, 0.66, 1.32, "coated.olive", { wheel: 0.33, dual: true, tyre: "knobby", drive: "both", screen: "big", mirrors: true, glow: true }],
    ["escooter_seat", "Электросамокат с сиденьем", 1.22, 0.6, 1.24, "coated.graphite", { wheel: 0.254, seat: true, spring: true }], ["escooter_cargo", "Электросамокат с корзиной и сиденьем", 1.28, 0.6,
      1.2, "coated.sand", { wheel: 0.305, seat: true, basket: true, mirrors: true }],
    ["escooter_teen", "Электросамокат подростковый", 0.9, 0.38, 0.98, "coated.navy", { wheel: 0.165, tyre: "solid", brake: "none" }], ["escooter_kid", "Электросамокат детский", 0.76, 0.34,
      0.8, "coated.terracotta", { wheel: 0.14, tyre: "solid", kids: true, brake: "none", glow: true }],
    ["escooter_three", "Электросамокат трёхколёсный детский", 0.7, 0.34, 0.72, "coated.mustard", { wheel: 0.13, tyre: "solid", kids: true, three: true, brake: "none" }],
    ["escooter_folded", "Электросамокат сложенный", 1.13, 0.47, 1.18, "coated.graphite", { wheel: 0.254, folded: true }], ["escooter_bag", "Электросамокат с сумкой на руле", 1.13, 0.47, 1.18, "coated.sand", {
      wheel: 0.254, bag: true }],
  ] },
]);
