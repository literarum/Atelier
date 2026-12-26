/** Управление прогулкой: клавиши и экранные кнопки двигают камеру, пока их держат. */
import { $ } from "../../core/dom.js";

const SPEED = 1.5;
const TURN_SPEED = 1.7;
/** После паузы вкладки не прыгаем на несколько метров. */
const MAX_FRAME_S = 0.05;
const MOVES = {
  KeyW: "forward", ArrowUp: "forward", KeyS: "back", ArrowDown: "back", KeyA: "left", KeyD: "right", ArrowLeft: "turnLeft", ArrowRight: "turnRight",
};

export class WalkControls {
  constructor(camera, onMove) {
    Object.assign(this, { camera, onMove, held: new Set(), frame: 0, last: 0 });
    this.pad = $("walkPad");
    addEventListener("keyup", (event) => this.held.delete(MOVES[event.code]));
    addEventListener("blur", () => this.held.clear());
    for (const button of this.pad.querySelectorAll("[data-move]")) this.#connectButton(button);
  }
  #connectButton(button) {
    const { move } = button.dataset;
    button.addEventListener("pointerdown", (event) => {
      button.setPointerCapture(event.pointerId);
      this.#hold(move);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, () => this.held.delete(move));
    button.addEventListener("contextmenu", (event) => event.preventDefault());
    // Нажатие клавишей или скринридером приходит как click без указателя: делаем один шаг.
    button.addEventListener("click", (event) => event.detail === 0 && this.#advance(new Set([move]), 0.25));
  }

  setActive(active) {
    this.pad.hidden = !active;
    if (!active) this.held.clear();
  }
  /** @returns {boolean} относится ли клавиша к прогулке */
  press(event) {
    const move = MOVES[event.code];
    if (!move) return false;
    event.preventDefault();
    this.#hold(move);
    return true;
  }
  #hold(move) {
    this.held.add(move);
    if (this.frame) return;
    this.last = performance.now();
    this.#tick(this.last);
  }
  #tick(now) {
    if (!this.held.size) {
      this.frame = 0;
      return;
    }
    this.#advance(this.held, Math.min(MAX_FRAME_S, (now - this.last) / 1000 || 0.016));
    this.last = now;
    this.frame = requestAnimationFrame((time) => this.#tick(time));
  }
  #advance(moves, seconds) {
    const axis = (plus, minus) => Number(moves.has(plus)) - Number(moves.has(minus));
    this.camera.turn(axis("turnRight", "turnLeft") * TURN_SPEED * seconds);
    this.camera.step(axis("forward", "back") * SPEED * seconds, axis("right", "left") * SPEED * seconds);
    this.onMove();
  }
}
