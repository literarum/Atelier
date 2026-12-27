/**
 * Дополненная реальность в браузере (Chrome на Android): предмет ставится на настоящий пол, а комната обмеряется касаниями по углам.
 * На iPhone браузер такого режима не даёт — там модель открывает система из файла USDZ.
 */
import {
  AmbientLight, BufferGeometry, DirectionalLight, Float32BufferAttribute, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, PerspectiveCamera, RingGeometry, Scene, Vector3, WebGLRenderer,
} from "../../../vendor/three.js";

/** Точка ближе этого расстояния к первой замыкает контур. */
export const CLOSE = 0.25;

export class ArSession {
  /** @param o {{overlay: HTMLElement, model: Group | null, onChange(state), onEnd(points)}} model — что поставить; без неё идёт обмер */
  constructor(o) {
    Object.assign(this, o, { points: [], placed: false, hit: null });
  }
  async start() {
    // Запрос идёт прямо по нажатию: браузер открывает камеру только в ответ на действие человека.
    const session = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test", "local"], optionalFeatures: ["dom-overlay"], domOverlay: { root: this.overlay } });
    this.session = session;
    session.addEventListener("end", () => this.#finish());
    // Касание кнопки поверх камеры не должно ставить точку.
    this.overlay.addEventListener("beforexrselect", this.guard = (event) => event.target.closest("button") && event.preventDefault());
    session.addEventListener("select", () => this.tap());
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType("local");
    this.scene = new Scene();
    const sun = new DirectionalLight(0xffffff, 1.6);
    sun.position.set(1, 3, 2);
    this.scene.add(new AmbientLight(0xffffff, 1.5), sun);
    const ring = new RingGeometry(0.06, 0.075, 40).rotateX(-Math.PI / 2);
    this.mark = new Mesh(ring, new MeshBasicMaterial({ color: "#2f6bff" }));
    this.mark.visible = false;
    this.line = new Line(new BufferGeometry(), new LineBasicMaterial({ color: "#2f6bff" }));
    this.line.frustumCulled = false;
    this.scene.add(this.mark, this.line);
    this.holder = new Group();
    if (this.model) this.holder.add(this.model);
    this.holder.visible = false;
    this.scene.add(this.holder);
    this.camera = new PerspectiveCamera();
    // Цикл задаётся до сеанса: заданный после, он шёл бы ещё и по кадрам страницы, где точки пола нет.
    this.renderer.setAnimationLoop((_, frame) => frame && this.source && this.#frame(frame));
    await this.renderer.xr.setSession(session);
    const viewer = await session.requestReferenceSpace("viewer");
    this.source = await session.requestHitTestSource({ space: viewer });
    this.#report();
  }
  #frame(frame) {
    const found = frame.getHitTestResults(this.source)[0]?.getPose(this.renderer.xr.getReferenceSpace());
    this.hit = found ? new Vector3().setFromMatrixPosition({ elements: found.transform.matrix }) : null;
    this.mark.visible = Boolean(this.hit);
    if (this.hit) this.mark.position.copy(this.hit);
    if (!this.model) this.#outline();
    this.renderer.render(this.scene, this.camera);
  }
  #outline() {
    const list = [...this.points, ...(this.hit && !this.closed ? [this.hit] : []), ...(this.closed ? [this.points[0]] : [])];
    const flat = list.flatMap((p) => [p.x, p.y + 0.005, p.z]);
    this.line.geometry.dispose();
    this.line.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(flat, 3));
    const last = this.points.at(-1);
    const length = last && this.hit && !this.closed ? last.distanceTo(this.hit) : 0;
    if (Math.abs(length - (this.length ?? 0)) > 0.005) {
      this.length = length;
      this.#report();
    }
  }
  tap() {
    if (!this.hit) return;
    if (this.model) {
      this.holder.position.copy(this.hit);
      // Предмет встаёт лицом к человеку.
      const eye = new Vector3().setFromMatrixPosition(this.renderer.xr.getCamera().matrixWorld);
      this.holder.rotation.y = Math.atan2(eye.x - this.hit.x, eye.z - this.hit.z);
      this.holder.visible = this.placed = true;
    } else if (!this.closed) {
      const [first] = this.points;
      if (this.points.length >= 3 && first.distanceTo(this.hit) < CLOSE) {
        this.closed = true;
        this.session.end();
        return;
      }
      this.points.push(this.hit.clone());
    }
    this.#report();
  }
  act(name) {
    if (name === "undo") this.points.pop();
    if (name === "left" || name === "right") this.holder.rotation.y += (name === "left" ? 1 : -1) * (Math.PI / 12);
    if (name === "close" && this.points.length >= 3) this.closed = true;
    if (name === "stop" || name === "close") this.session.end();
    else this.#report();
  }
  #report() {
    this.onChange({ measuring: !this.model, placed: this.placed, points: this.points.length, length: this.length ?? 0 });
  }
  #finish() {
    this.overlay.removeEventListener("beforexrselect", this.guard);
    this.source?.cancel?.();
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
    this.onEnd(this.closed ? this.points.map((p) => [p.x, p.z]) : []);
  }
}
