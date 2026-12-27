/** Клавиши, когда в фокусе план: стрелки, масштаб, замыкание контура. */
const PAN_STEP = 48;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function onPlanKey(view, event) {
  const arrow = ARROWS[event.key];
  if (event.ctrlKey || event.metaKey || (event.altKey && !arrow)) return;
  if (arrow) {
    event.preventDefault();
    if (!view.actions.nudge(arrow, event.altKey ? 0 : event.shiftKey ? 5 : 1)) {
      view.camera.ox -= arrow[0] * PAN_STEP;
      view.camera.oy -= arrow[1] * PAN_STEP;
      view.userMoved = true;
      view.requestDraw();
    }
  } else if (event.key === "Enter" && view.closePolygon()) event.preventDefault();
  else if (event.key === "+" || event.key === "=") view.zoom(1.2);
  else if (event.key === "-") view.zoom(1 / 1.2);
  else if (event.key === "0") view.fit(true);
}
