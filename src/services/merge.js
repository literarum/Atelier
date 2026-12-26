/**
 * Слияние двух версий проекта, выросших из общей (base). Элементы сравниваются по id:
 * правка одной стороны побеждает неизменность другой; если изменили обе — остаётся своя версия.
 */
import { projectValid } from "./validation.js";

const LISTS = ["rooms", "objects", "openings", "annotations", "walls", "points"];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function choose(base, mine, theirs, onConflict) {
  if (same(mine, theirs) || same(theirs, base)) return mine;
  if (same(mine, base)) return theirs;
  onConflict();
  return mine;
}

/** Поля записи по отдельности: цена ламината у одного и статус дивана у другого не спорят. */
function mergeFields(base, mine, theirs, onConflict, apart = []) {
  const names = new Set([mine, theirs].flatMap((v) => Object.keys(v ?? {})).filter((name) => !apart.includes(name)));
  return Object.fromEntries([...names].map((name) => [name, choose(base?.[name], mine?.[name], theirs?.[name], onConflict)]).filter(([, v]) => v !== undefined));
}
const mergeById = (base, mine, theirs, onConflict) => {
  const [b, m, t] = [base, mine, theirs].map((list) => new Map((list ?? []).map((item) => [item.id, item])));
  return [...new Set([...m.keys(), ...t.keys()])].map((id) => choose(b.get(id), m.get(id), t.get(id), onConflict)).filter(Boolean);
};
function mergeBudget(base, mine, theirs, onConflict) {
  if (same(mine, theirs) || same(theirs, base)) return mine;
  const project = mergeFields(base, mine, theirs, onConflict, ["rates", "lines", "norms", "extra"]);
  for (const key of ["rates", "lines", "norms"]) if (mine?.[key] || theirs?.[key]) project[key] = mergeFields(base?.[key], mine?.[key], theirs?.[key], onConflict);
  if (mine?.extra || theirs?.extra) project.extra = mergeById(base?.extra, mine?.extra, theirs?.extra, onConflict);
  return Object.keys(project).length ? project : undefined;
}

/** @returns {{project, conflicts}} */
export function mergeProjects(base, mine, theirs) {
  let conflicts = 0;
  const conflict = () => conflicts++;
  const project = { ...mine };
  for (const key of LISTS) project[key] = mergeById(base?.[key], mine[key], theirs[key], conflict);
  for (const key of ["settings", "meta"]) project[key] = mergeFields(base?.[key], mine[key], theirs[key], conflict);
  const budget = mergeBudget(base?.budget, mine.budget, theirs.budget, conflict);
  if (budget) project.budget = budget;
  else delete project.budget;
  const underlay = choose(base?.underlay, mine.underlay, theirs.underlay, conflict);
  if (underlay) project.underlay = underlay;
  else delete project.underlay;
  try {
    return { project: projectValid(project), conflicts };
  } catch {
    // По отдельности правки верны, а вместе дают невозможную геометрию: принимаем чужую версию целиком.
    return { project: theirs, conflicts: conflicts + 1, replaced: true };
  }
}
