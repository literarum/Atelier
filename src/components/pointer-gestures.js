/**
 * Единая обработка мыши, пера и касаний для обоих видов.
 * Один указатель — drag или tap, два — масштаб со сдвигом. Различие нужно, чтобы жест
 * двумя пальцами не ставил случайно дверь первым касанием.
 */
const TAP_TOLERANCE = 6;
const WHEEL_LINE = 16;

/**
 * @param {HTMLElement} element
 * @param {{start(p), drag(p), end(p), tap(p), cancel(), hover(p), leave(), pinch(change), wheel(change)}} handlers
 */
export function attachGestures(element, handlers) {
  const pointers = new Map();
  let active = null;
  let pinch = null;

  const point = (event) => {
    const box = element.getBoundingClientRect();
    return {
      x: event.clientX - box.left, y: event.clientY - box.top,
      button: event.button, shift: event.shiftKey, alt: event.altKey, touch: event.pointerType === "touch",
    };
  };
  const pinchState = () => {
    const [a, b] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  };
  const cancelActive = () => {
    if (!active) return;
    active = null;
    element.classList.remove("is-dragging");
    handlers.cancel();
  };

  element.addEventListener("pointerdown", (event) => {
    if (event.button > 2 || pointers.size >= 2) return;
    element.focus({ preventScroll: true });
    element.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, point(event));
    if (pointers.size === 2) {
      cancelActive();
      pinch = pinchState();
      return;
    }
    active = { id: event.pointerId, origin: point(event), moved: false };
    handlers.start(active.origin);
  });

  element.addEventListener("pointermove", (event) => {
    const position = point(event);
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, position);
    if (pinch && pointers.size === 2) {
      const next = pinchState();
      handlers.pinch({ x: next.x, y: next.y, dx: next.x - pinch.x, dy: next.y - pinch.y, scale: next.span / pinch.span });
      pinch = next;
      return;
    }
    handlers.hover(position);
    if (active?.id !== event.pointerId) return;
    const { origin } = active;
    if (!active.moved && Math.hypot(position.x - origin.x, position.y - origin.y) < TAP_TOLERANCE) return;
    active.moved = true;
    element.classList.add("is-dragging");
    handlers.drag({ ...position, button: origin.button, dx: position.x - origin.x, dy: position.y - origin.y });
  });

  element.addEventListener("pointerup", (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    if (active?.id !== event.pointerId) return;
    const { moved, origin } = active;
    active = null;
    element.classList.remove("is-dragging");
    const position = { ...point(event), button: origin.button };
    if (moved) handlers.end(position);
    else handlers.tap(position);
  });

  const drop = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    if (active?.id === event.pointerId) cancelActive();
  };
  element.addEventListener("pointercancel", drop);
  // Событие от прошлого нажатия может прийти уже после начала нового: у мыши один и тот же pointerId.
  element.addEventListener("lostpointercapture", (event) => element.hasPointerCapture(event.pointerId) || drop(event));
  element.addEventListener("pointerleave", () => active || handlers.leave());
  element.addEventListener("contextmenu", (event) => event.preventDefault());
  addEventListener("blur", cancelActive);

  element.addEventListener("wheel", (event) => {
    event.preventDefault();
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE : 1;
    const { x, y } = point(event);
    // Щипок на тачпаде приходит как wheel с ctrlKey и мелким шагом.
    const speed = event.ctrlKey ? 0.01 : 0.0016;
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    handlers.wheel({ x, y, scale: horizontal ? 1 : Math.exp(-event.deltaY * unit * speed), dx: horizontal ? -event.deltaX * unit : 0 });
  }, { passive: false });

  return { cancel: cancelActive };
}
