/** Всё, что в быту открывают, двигают или включают, должно это уметь и в модели. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { poseMatrix } from "../../src/components/render/pose.js";
import { buildModel } from "../../src/components/render/models/index.js";
import { CATALOG } from "../../src/data/catalog.js";
import { newObject } from "../../src/services/editing.js";
import { furnish } from "../../src/services/furnish.js";

/** Модели, у которых нет ни дверец, ни механизма: сиденья, столы, свет, декор, конструкции. */
const STILL = new Set(("sofa cornersofa armchair pouf table nesting bed daybed bunk chair toy worktop stool bathtub cornerbath basin towelrail bathextra decor coatrack umbrella cornerdesk " +
  "console_ speaker radiator household pendant ceilinglamp floorlamp tablelamp sconce garland rug mirror picture plant gym pet outdoor cleaner gizmo gadget smallware terrace glowlamp structure " +
  // Трубы, баки и мелочь: у газовых и электрокотлов, утюгов и инструмента движение есть, остальное лежит или висит.
  "boiler pipework bathware cleaning ornament fitness workshop digital plush homeware trimwork tableware everyday daily").split(" "));
/** Открытые стеллажи и ниши: дверей нет по замыслу. */
const OPEN = new Set(("kid_shelf wall_open wine shelf shelf_white shelf_low shelf_box shoe_bench shoe_open bookcase_narrow bookcase_low bookcase_black bench_hall_dark").split(" "));
/** Названия вещей, которые без движения были бы макетом. */
const LIVELY = /телевизор|монитор|ноутбук|штор|жалюзи|тюл|портьер|холодильник|морозильник|духов|плита|стиральн|сушильн|посудомо|микроволн|чайник|комод|тумба|шкаф|купе|пылесос|робот|реклайнер|подъём|смесител|унитаз|душев|душ за|вытяжк|кондиционер|вентилятор/i;
const EXCEPT = /поддон|шторка|полка|над тумб|столик|скринбар|воздуховод|коллектор|порошок|для унитаза|тюльпан/i;

const built = CATALOG.map((entry) => {
  const spec = furnish(newObject(entry.type));
  return { ...entry, spec, model: buildModel(spec.size, spec.model) };
});

test("каждый предмет каталога либо двигается, либо по устройству неподвижен", () => {
  const stuck = built.filter((x) => !x.model.moving.length && !STILL.has(x.spec.model[0]) && !OPEN.has(x.type));
  assert.deepEqual(stuck.map((x) => x.type), []);
});

test("техника, шторы и корпусная мебель открываются и работают", () => {
  const stuck = built.filter((x) => LIVELY.test(x.name) && !EXCEPT.test(x.name) && !x.model.moving.length);
  assert.deepEqual(stuck.map((x) => `${x.type} ${x.name}`), []);
});

test("движение каждой детали даёт конечную матрицу во всех положениях", () => {
  for (const { type, model } of built) for (const part of model.moving) for (const share of [0, 0.5, 1])
    assert.ok(poseMatrix(part, share).elements.every(Number.isFinite), `${type}: ${part.motion?.kind}`);
});

test("створки купе не меняются местами: проём действительно открывается", () => {
  for (const { type, spec, model } of built.filter((x) => x.spec.size.build?.sliding > 1)) {
    const doors = model.moving.filter((p) => p.motion.kind === "slide" && p.motion.shift[0]);
    assert.equal(doors.length, 1 + Number(spec.size.build.sliding === 4), type);
  }
});
