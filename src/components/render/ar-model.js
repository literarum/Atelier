/** Предмет или вся квартира как обычная модель с картинками вместо шейдеров: для AR и файла USDZ. */
import { BufferAttribute, BufferGeometry, CanvasTexture, Group, Matrix4, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, USDZExporter, Vector3, Box3, mergeGeometries } from "../../../vendor/three.js";
import { restore } from "./detail.js";

const SIDE = 512;
/** Служебные слои сцены в модель не попадают. */
const LAYERS = ["shell", "openings"];

/** Карта материала с видеокарты на холст. Строки идут снизу вверх, поэтому переворачиваются. */
function picture(renderer, texture, target) {
  const { width, height } = target;
  const data = new Uint8Array(width * height * 4);
  renderer.readRenderTargetPixels(target, 0, 0, width, height, data, undefined, texture);
  const full = new ImageData(width, height);
  for (let y = 0; y < height; y++) full.data.set(data.subarray(y * width * 4, (y + 1) * width * 4), (height - 1 - y) * width * 4);
  const [canvas, small] = [width, Math.min(SIDE, width)].map((side) => Object.assign(document.createElement("canvas"), { width: side, height: side }));
  canvas.getContext("2d").putImageData(full, 0, 0);
  small.getContext("2d").drawImage(canvas, 0, 0, small.width, small.height);
  return small;
}

class Converter {
  constructor(renderer) {
    this.renderer = renderer;
    this.ready = new Map();
    this.pictures = new Map();
  }
  material(source) {
    let made = this.ready.get(source);
    if (made) return made;
    const { texture: entry, clear, glow, average } = source.userData;
    made = new MeshStandardMaterial({ color: source.color, roughness: source.roughness, metalness: source.metalness });
    if (entry) {
      Object.assign(made, { roughness: 0.62, metalness: 0 });
      made.map = this.#map(entry);
    } else if (average) made.roughness = Math.max(0.2, source.roughness);
    if (clear) Object.assign(made, { transparent: true, opacity: Math.max(0.25, source.opacity), roughness: 0.05 });
    if (glow) Object.assign(made, { emissive: source.emissive.clone(), emissiveIntensity: 0.9 });
    this.ready.set(source, made);
    return made;
  }
  #map(entry) {
    if (!this.pictures.has(entry)) {
      const texture = new CanvasTexture(picture(this.renderer, 0, entry.target));
      Object.assign(texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, colorSpace: SRGBColorSpace, anisotropy: 4 });
      texture.userData.mimeType = "image/jpeg";
      this.pictures.set(entry, texture);
    }
    return this.pictures.get(entry);
  }
  /** Рисунок материала в приложении задаёт матрица; здесь она записывается прямо в развёртку. */
  geometry(source, material, matrix) {
    const copy = source.clone();
    for (const name of Object.keys(copy.attributes)) if (!["position", "normal", "uv"].includes(name)) copy.deleteAttribute(name);
    const { tile } = material.userData;
    const { uv } = copy.attributes;
    if (tile && uv) uv.applyMatrix3(tile);
    return copy.applyMatrix4(matrix);
  }
}

/** Сливает вершины в ячейках сетки: у макета мелкие завитки мельче точки экрана, а весят как вся стена. */
function thin(source, cell) {
  const { position: p, normal: n, uv } = source.attributes;
  const [index, kept, cells, seen] = [source.index, [], [], new Map()];
  const at = (value) => Math.round(value / cell);
  const pick = (i) => {
    const place = `${at(p.getX(i))},${at(p.getY(i))},${at(p.getZ(i))}`;
    const key = `${place}|${Math.round(n.getX(i) * 1.5)},${Math.round(n.getY(i) * 1.5)},${Math.round(n.getZ(i) * 1.5)}|${uv ? `${Math.round(uv.getX(i) * 6)},${Math.round(uv.getY(i) * 6)}` : ""}`;
    let made = seen.get(key);
    if (made === undefined) {
      seen.set(key, (made = kept.length));
      kept.push(i);
      cells.push(place);
    }
    return made;
  };
  const faces = [];
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [pick(index.getX(i)), pick(index.getX(i + 1)), pick(index.getX(i + 2))];
    if (cells[a] !== cells[b] && cells[b] !== cells[c] && cells[a] !== cells[c]) faces.push(a, b, c);
  }
  const result = new BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const size = attribute.itemSize;
    const data = new Float32Array(kept.length * size);
    kept.forEach((from, to) => {
      for (let k = 0; k < size; k++) data[to * size + k] = attribute.getComponent(from, k);
    });
    result.setAttribute(name, new BufferAttribute(data, size));
  }
  return result.setIndex(faces);
}
const indexed = (geometry) => (geometry.index ? geometry : geometry.setIndex([...Array(geometry.attributes.position.count).keys()]));

/** Обходит то, что видно в самой модели: содержимое закрытого шкафа и струя выключенного крана в файл не попадают. */
function shownIn(root, visit) {
  visit(root);
  for (const child of root.children) if (child.visible) shownIn(child, visit);
}

/**
 * @param stage сцена @param id предмет или null — тогда вся квартира @param scale 1 — в натуральную величину
 * @returns {{group: Group, triangles: number, size: number[]}} модель стоит на полу, середина — в начале координат
 */
export function arModel({ renderer, stage }, id, scale = 1) {
  const convert = new Converter(renderer);
  const group = new Group();
  const chosen = id && [...stage.items.values()].find((entry) => entry.item.id === id);
  const roots = id ? [chosen?.holder] : [...LAYERS.map((name) => stage.groups[name]), ...[...stage.items.values()].map((entry) => entry.holder)];
  const byMaterial = new Map();
  restore(chosen ? [chosen] : stage.items.values());
  for (const root of roots.filter(Boolean)) {
    root.updateMatrixWorld(true);
    shownIn(root, (node) => {
      if (!node.isMesh || !node.material.isMeshStandardMaterial) return;
      const material = convert.material(node.material);
      if (!byMaterial.has(material)) byMaterial.set(material, []);
      const geometry = indexed(convert.geometry(node.geometry, node.material, node.matrixWorld));
      byMaterial.get(material).push(id ? geometry : thin(geometry, scale < 1 ? 0.012 : 0.005));
    });
  }
  let triangles = 0;
  for (const [material, list] of byMaterial) {
    // У одних частей есть развёртка, у других нет: без картинки она не нужна никому.
    if (!material.map) list.forEach((g) => g.deleteAttribute("uv"));
    const parts = list.filter((g) => g.index.count);
    if (!parts.length) continue;
    const geometry = mergeGeometries(parts);
    triangles += geometry.index.count / 3;
    group.add(new Mesh(geometry, material));
  }
  if (!group.children.length) throw new Error("модель ещё не собрана");
  if (id) group.applyMatrix4(new Matrix4().makeRotationY(((chosen.item.rotation ?? 0) * Math.PI) / 180));
  group.updateMatrixWorld(true);
  const box = new Box3().setFromObject(group);
  const [size, middle] = [box.getSize(new Vector3()), box.getCenter(new Vector3())];
  const root = new Group();
  root.scale.setScalar(scale);
  group.position.sub(new Vector3(middle.x, id ? box.min.y : 0, middle.z));
  root.add(group);
  root.updateMatrixWorld(true);
  return { group: root, triangles, size: size.toArray(), dispose: () => group.traverse((n) => n.geometry?.dispose()) };
}

/** Файл USDZ для просмотра в AR на iPhone и iPad. @returns {Promise<Blob>} */
export async function usdz(group) {
  const data = await new USDZExporter().parseAsync(group, { quickLookCompatible: true, maxTextureSize: SIDE, ar: { anchoring: { type: "plane" }, planeAnchoring: { alignment: "horizontal" } } });
  return new Blob([data], { type: "model/vnd.usdz+zip" });
}
