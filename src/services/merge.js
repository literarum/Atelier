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

/** @returns {{project, conflicts}} */
export function mergeProjects(base, mine, theirs) {
  let conflicts = 0;
  const conflict = () => conflicts++;
  const project = { ...mine };
  for (const key of LISTS) {
    const [b, m, t] = [base, mine, theirs].map((p) => new Map((p?.[key] ?? []).map((item) => [item.id, item])));
    const ids = [...new Set([...m.keys(), ...t.keys()])];
    project[key] = ids.map((id) => choose(b.get(id), m.get(id), t.get(id), conflict)).filter(Boolean);
  }
  for (const key of ["settings", "meta"]) {
    const names = new Set([mine, theirs].flatMap((p) => Object.keys(p[key] ?? {})));
    project[key] = Object.fromEntries([...names].map((name) => [name, choose(base?.[key]?.[name], mine[key]?.[name], theirs[key]?.[name], conflict)]).filter(([, v]) => v !== undefined));
  }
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
