/** Горячие клавиши страницы. */
import { TOOLS } from "../core/constants.js";

const TOOL_BY_CODE = new Map(Object.entries(TOOLS).map(([tool, { key }]) => [key, tool]));

/**
 * Код клавиши, не зависящий от языка ввода: в русской раскладке event.key для Ctrl+Z равен «я».
 * Для латинских раскладок (AZERTY, QWERTZ) приоритет у напечатанной буквы.
 */
export function letterCode(event) {
  return /^[a-z]$/i.test(event.key) ? `Key${event.key.toUpperCase()}` : event.code;
}

const isTyping = (target) => target instanceof Element && target.matches("input:not([type=checkbox], [type=range]), textarea, select");
const isControl = (target) => target instanceof Element && Boolean(target.closest("button, a, input, select, [role=tab], [role=region]"));

export function connectShortcuts(studio) {
  const withCommand = {
    KeyS: () => studio.files.exportJson(),
    KeyZ: (event) => (event.shiftKey ? studio.redo() : studio.undo()),
    KeyY: () => studio.redo(),
    KeyC: () => studio.edits.copy(),
    KeyV: () => studio.edits.paste(),
    KeyD: () => studio.edits.duplicate(),
    KeyA: () => studio.selectMany(studio.store.data.objects.map((o) => o.id)),
  };
  const hasTextSelection = () => Boolean(getSelection()?.toString());

  document.addEventListener("keydown", (event) => {
    const code = letterCode(event);
    const command = event.ctrlKey || event.metaKey;
    if (studio.dialog.isOpen) {
      if (command && code === "KeyS") event.preventDefault();
      return;
    }
    if (command) {
      if (!withCommand[code] || (isTyping(event.target) && code !== "KeyS")) return;
      // Выделенный на странице текст копируется как обычно.
      if (code === "KeyC" && hasTextSelection()) return;
      event.preventDefault();
      withCommand[code](event);
    } else if (event.key === "Escape") {
      studio.escape();
    } else if (!isTyping(event.target) && !event.altKey) {
      onPlainKey(event, code, studio);
    }
  });
  document.addEventListener("keyup", (event) => event.code === "Space" && studio.plan.holdSpace(false));
  addEventListener("blur", () => studio.plan.holdSpace(false));
}

function onPlainKey(event, code, studio) {
  if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    studio.edits.removeSelection();
  } else if (event.code === "Space" && !isControl(event.target)) {
    event.preventDefault();
    studio.plan.holdSpace(true);
  } else if (code === "KeyQ" || code === "KeyE") studio.edits.rotate(code === "KeyQ" ? -1 : 1, event.shiftKey);
  else if (TOOL_BY_CODE.has(code)) studio.setTool(TOOL_BY_CODE.get(code));
  else if (code === "KeyF") studio.fitViews();
}
