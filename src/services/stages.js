/** Ход работ: этапы ремонта с суммами из сметы. */
import { sum } from "../core/utils.js";
import { STAGES } from "../data/repair-options.js";

const STAGE_IDS = new Set(STAGES.map(([id]) => id));
export const stagesValid = (v) => v === undefined || (Array.isArray(v) && new Set(v).size === v.length && v.every((id) => STAGE_IDS.has(id)));

/** Этапы с суммой из сметы. Строка попадает в первый подходящий этап, начиная с конца списка общих статей. */
export function stageRows(project, lines) {
  const done = new Set(project.stages);
  const rows = STAGES.map(([id, name, note]) => ({ id, name, note, done: done.has(id), lines: [] }));
  for (const line of lines) {
    if (line.off || !line.article) continue;
    const at = STAGES.findIndex(([, , , keys]) => keys.some((key) => (key === "g:build" ? line.section === "rebuild" && line.article.startsWith("g:") : line.article.startsWith(key))));
    if (at >= 0) rows[at].lines.push(line);
  }
  return rows.map((row) => ({ ...row, sum: sum(row.lines, (l) => l.sum ?? 0), missing: row.lines.filter((l) => l.sum === null).length, count: row.lines.length }));
}
export function toggleStage(project, id) {
  const done = new Set(project.stages);
  if (!done.delete(id)) done.add(id);
  if (done.size) project.stages = [...done];
  else delete project.stages;
}
