/** Короткие записи настроек: [ключ, подпись, варианты, виды моделей, включено сразу]. */
export const count = (min, max, label = "Количество", key = "n") => [key, label, { min, max, step: 1 }];
export const rows = (min, max, label = "Рядов") => ["rows", label, { min, max, step: 1 }];
const kindsOf = (list) => (list.length ? list : undefined);
export const on = (key, label, ...kinds) => [key, label, undefined, kindsOf(kinds), true];
export const off = (key, label, ...kinds) => [key, label, undefined, kindsOf(kinds)];
export const pick = (key, label, list, ...kinds) => [key, label, list, kindsOf(kinds)];
export const of = (option, ...kinds) => [...option, kinds];
