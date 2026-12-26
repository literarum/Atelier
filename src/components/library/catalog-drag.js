/**
 * Перенос предмета из каталога на план. Собственный жест вместо HTML5 drag-and-drop:
 * тот не работает на касаниях. Вертикальное движение пальца оставлено прокрутке списка (touch-action: pan-y).
 */
const START_DISTANCE = 8;

/** @param handlers {{source(button), move(source, x, y): boolean, drop()}} */
export function attachCatalogDrag(list, { source, move, drop }) {
  let drag = null;
  const finish = (accepted) => {
    const { active, button } = drag ?? {};
    drag = null;
    if (!active) return;
    document.documentElement.classList.remove("is-carrying");
    // Отпускание над той же кнопкой пришло бы ещё и как click и добавило бы второй предмет.
    const swallow = (event) => {
      event.stopPropagation();
      event.preventDefault();
    };
    button.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => button.removeEventListener("click", swallow, { capture: true }), 0);
    drop(accepted);
  };
  list.addEventListener("pointerdown", (event) => {
    const button = event.target.closest("[data-type]");
    if (button && event.button === 0) drag = { button, id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
  });
  addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.active) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < START_DISTANCE) return;
      drag.active = true;
      drag.item = source(drag.button);
      document.documentElement.classList.add("is-carrying");
    }
    event.preventDefault();
    move(drag.item, event.clientX, event.clientY);
  }, { passive: false });
  addEventListener("pointerup", (event) => drag?.id === event.pointerId && finish(true));
  addEventListener("pointercancel", (event) => drag?.id === event.pointerId && finish(false));
  addEventListener("keydown", (event) => event.key === "Escape" && drag?.active && finish(false));
}
