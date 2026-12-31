/** Перечень генераторов: [имя, параметры] в каталоге → функция, которая строит модель. */
import { Kit } from "../kit.js";
import * as bath from "./bath.js";
import { bathware } from "./bathware.js";
import * as beds from "./beds.js";
import { boiler } from "./boilers.js";
import { cabinet } from "./cabinet.js";
import * as chairs from "./chairs.js";
import { cleaning } from "./cleaning.js";
import * as climate from "./climate.js";
import * as cooking from "./cooking.js";
import * as cooling from "./cooling.js";
import * as counter from "./counter.js";
import { curtain } from "./curtains.js";
import * as decor from "./decor.js";
import { daily } from "./daily.js";
import { digital } from "./digital.js";
import * as electric from "./electric.js";
import { everyday } from "./everyday.js";
import { withExtras } from "./extras.js";
import { fitness } from "./fitness.js";
import * as floorlamps from "./floorlamps.js";
import * as glowlamps from "./glowlamps.js";
import * as home from "./home.js";
import { homeware } from "./homeware.js";
import * as household from "./household.js";
import { kitchenrun } from "./kitchen.js";
import * as lamps from "./lamps.js";
import * as lights from "./lights.js";
import { ornament } from "./ornaments.js";
import { aquarium, pet } from "./pets.js";
import { pipework } from "./pipework.js";
import * as plants from "./plants.js";
import { plush } from "./plush.js";
import { scooter } from "./scooter.js";
import * as seating from "./seating.js";
import * as shower from "./shower.js";
import * as smallware from "./smallware.js";
import * as smart from "./smart.js";
import * as sport from "./sport.js";
import { structure } from "./structure.js";
import * as tables from "./tables.js";
import { tableware } from "./tableware.js";
import * as tech from "./tech.js";
import * as terrace from "./terrace.js";
import * as textile from "./textile.js";
import { trimwork } from "./trimwork.js";
import { workshop } from "./workshop.js";
import { worktop } from "./worktop.js";

const GENERATORS = new Map(Object.entries({
  ...cooking, ...cooling, ...counter, ...bath, ...beds, ...chairs, ...climate, ...decor, ...electric, ...home, ...household,
  ...lamps, ...floorlamps, ...lights, ...plants, ...seating, ...shower, ...sport, ...tables, ...tech, ...textile, ...smart, ...smallware, ...terrace, ...glowlamps, cabinet, curtain, kitchenrun, boiler, bathware,
    cleaning, homeware, trimwork, ornament, pipework, scooter, structure, worktop,
  aquarium, daily, digital, everyday, fitness, pet, plush, tableware, workshop,
}));
export const hasGenerator = (name) => GENERATORS.has(name);

/** @param o {{w, d, h, build}} @param model [имя, параметры] */
export function buildModel(o, [name, options = {}]) {
  const kit = new Kit();
  kit.flipped = Boolean(o.mirror);
  const generator = GENERATORS.get(name) ?? ((k) => k.box("main", [0, 0, 0], [o.w, o.h, o.d], 0.008, { steps: 3 }));
  withExtras(kit, name, o, options, (size) => generator(kit, size, options));
  return kit.finish();
}
