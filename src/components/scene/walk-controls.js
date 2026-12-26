/** Управление прогулкой: клавиши, захват мыши, экранный джойстик и кнопки, геймпад. Камеру двигает один общий кадр. */
import { $ } from "../../core/dom.js";
import { clamp } from "../../core/utils.js";

const TURN_SPEED = 1.7;
const KEYS = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  KeyD: "right",
  ArrowLeft: "turnLeft",
  ArrowRight: "turnRight",
  ShiftLeft: "run",
  ShiftRight: "run",
  KeyC: "crouch",
};
const JOYSTICK = 44;
const DEAD_ZONE = 0.16;
const PAD_LOOK = 420;

export class WalkControls {
  /** @param onMove вызывается, когда появилось движение и нужен кадр */
  constructor(camera, onMove) {
    Object.assign(this, { camera, onMove, held: new Set(), stick: [0, 0], active: false, nudges: 0 });
    this.pad = $("walkPad");
    this.joystick = $("walkStick");
    addEventListener("keyup", (event) => this.held.delete(KEYS[event.code]));
    addEventListener("blur", () => this.release());
    for (const button of this.pad.querySelectorAll("[data-move]")) this.#connectButton(button);
    this.#connectStick();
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
    button.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      this.#hold(move);
      setTimeout(() => this.held.delete(move), 250);
    });
  }
  #connectStick() {
    const { joystick } = this;
    const knob = joystick.firstElementChild;
    const set = (x, y) => {
      this.stick = [x, y];
      knob.style.transform = x || y ? `translate(${x * JOYSTICK}px, ${y * JOYSTICK}px)` : "";
    };
    const move = (event) => {
      const box = joystick.getBoundingClientRect();
      const [x, y] = [(event.clientX - box.left - box.width / 2) / JOYSTICK, (event.clientY - box.top - box.height / 2) / JOYSTICK];
      const length = Math.max(1, Math.hypot(x, y));
      set(x / length, y / length);
      this.onMove();
    };
    joystick.addEventListener("pointerdown", (event) => {
      joystick.setPointerCapture(event.pointerId);
      move(event);
    });
    joystick.addEventListener("pointermove", (event) => joystick.hasPointerCapture(event.pointerId) && move(event));
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) joystick.addEventListener(type, () => set(0, 0));
    joystick.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  setActive(active) {
    this.active = active;
    if (!active) this.release();
  }
  release() {
    this.held.clear();
    this.stick = [0, 0];
  }
  /** @returns {boolean} относится ли клавиша к прогулке */
  press(event) {
    const move = KEYS[event.code];
    if (!move) return false;
    event.preventDefault();
    this.#hold(move);
    return true;
  }
  #hold(move) {
    this.held.add(move);
    this.onMove();
  }

  /** Что сейчас просят все устройства ввода. */
  get input() {
    const axis = (plus, minus) => Number(this.held.has(plus)) - Number(this.held.has(minus));
    const input = {
      forward: axis("forward", "back") - this.stick[1],
      side: axis("right", "left") + this.stick[0],
      turn: axis("turnRight", "turnLeft") * TURN_SPEED,
      run: this.held.has("run") || Math.hypot(...this.stick) > 0.97,
      crouch: this.held.has("crouch"),
    };
    return this.#withGamepad(input);
  }
  #withGamepad(input) {
    const pad = navigator.getGamepads?.().find((p) => p?.connected && p.mapping === "standard");
    if (!pad) return input;
    const [lx, ly, rx, ry] = pad.axes.map((v) => (Math.abs(v) < DEAD_ZONE ? 0 : v));
    if (rx || ry) this.camera.look((-rx * PAD_LOOK) / 60, (-ry * PAD_LOOK) / 60);
    const pressed = (i) => pad.buttons[i]?.pressed;
    const use = pressed(0) && !this.padUse;
    this.padUse = pressed(0);
    return {
      ...input,
      forward: clamp(input.forward - ly, -1, 1),
      side: clamp(input.side + lx, -1, 1),
      run: input.run || pressed(10) || pressed(7),
      crouch: input.crouch || pressed(1),
      use,
      looking: Boolean(rx || ry),
      pad: true,
    };
  }
}
