/** Зеркала: ближайшее из тех, что попали в кадр, отражает по-настоящему, остальные — снимком комнаты. */
import { Frustum, HalfFloatType, Matrix4, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget } from "../../../vendor/three.js";
import { seeAll } from "./stage-parts.js";

export class Mirrors {
  constructor(renderer, tier) {
    Object.assign(this, { renderer, tier, target: null });
  }
  update(stage, camera, { x, y }, still) {
    const { tier, renderer } = this;
    camera.updateMatrixWorld();
    const sight = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const list = [];
    stage.groups.items.traverse((node) => node.isMesh && node.material.userData.mirror && list.push(node));
    const seen = list
      .map((mesh) => {
        mesh.geometry.computeBoundingSphere();
        const at = mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld);
        const normal = new Vector3(0, 0, 1).transformDirection(mesh.matrixWorld);
        return { mesh, at, normal, front: normal.dot(camera.position.clone().sub(at)), far: camera.position.distanceTo(at), shown: mesh.layers.test(camera.layers) && sight.intersectsObject(mesh) };
      })
      .sort((a, b) => a.far - b.far);
    const nearest = seen.find((m) => m.shown && m.front > 0.02 && m.far < 9);
    for (const { mesh } of seen) mesh.material.userData.mirror.mirrorOn.value = mesh === nearest?.mesh ? 1 : 0;
    if (!nearest) return;
    // На ходу отражение мельче кадра, а в покое — точка в точку: иначе на тонких линиях видна рябь.
    const share = still ? 1 : tier.mirror;
    const [w, h] = [Math.round(x * share), Math.round(y * share)];
    if (this.target?.width !== w || this.target.height !== h) {
      this.target?.dispose();
      this.target = new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: tier.samples });
    }
    const view = new PerspectiveCamera();
    const { at, normal, mesh } = nearest;
    const flip = (p) => p.clone().addScaledVector(normal, -2 * normal.dot(p.clone().sub(at)));
    const eye = flip(camera.position);
    const ahead = flip(camera.position.clone().add(camera.getWorldDirection(new Vector3())));
    view.position.copy(eye);
    view.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(normal);
    view.lookAt(ahead);
    // В отражении видно и то, что из самой точки закрыто стеной.
    seeAll(view);
    view.updateMatrixWorld();
    view.projectionMatrix.copy(camera.projectionMatrix);
    // Ближняя плоскость совпадает с зеркалом: то, что за ним, в отражение не попадает.
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, at.clone().addScaledVector(normal, 0.004)).applyMatrix4(view.matrixWorldInverse);
    const clip = new Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = view.projectionMatrix.elements;
    const q = new Vector4((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    [e[2], e[6], e[10], e[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    mesh.visible = false;
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x9aa0a0, 1);
    renderer.clear();
    renderer.render(stage.scene, view);
    mesh.visible = true;
    const own = mesh.material.userData.mirror;
    own.mirrorMap.value = this.target.texture;
    own.mirrorSize.value.set(x, y);
  }
  dispose() {
    this.target?.dispose();
  }
}
