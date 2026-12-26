import { $, finite } from "../core/utils.js";
import { CATALOG_MAP } from "../core/constants.js";
import { INITIAL } from "../data/initial-project.js";
import { intersects } from "./geometry.js";
import { generateWalls } from "./walls.js";
import { checkOpening } from "./openings.js";

export function projectValid(v){
 if(!v||v.version!==2||!Array.isArray(v.rooms)||!Array.isArray(v.objects)||!Array.isArray(v.openings)||!Array.isArray(v.annotations))throw Error("Формат проекта не поддерживается");
 if(v.rooms.length>120||v.objects.length>700||v.openings.length>300||v.annotations.length>500)throw Error("Слишком много элементов в проекте");
 const ids=new Set();
 const register=(x)=>{if(!x||typeof x.id!=="string"||!x.id.trim()||x.id.length>100||ids.has(x.id))throw Error("Некорректные идентификаторы");ids.add(x.id)};
 for(const r of v.rooms){register(r);if((r.zone!==undefined&&(typeof r.zone!=="string"||r.zone.length>64||!r.zone.trim()))||(r.kind!==undefined&&r.kind!=="balcony")||(r.label!==undefined&&typeof r.label!=="boolean"))throw Error("Некорректный тип или группа помещения");if(!/^#[0-9a-f]{6}$/i.test(r.color))throw Error("Некорректный цвет помещения");if(typeof r.name!=="string"||!r.name.trim()||r.name.length>80||![r.x,r.y,r.w,r.d].every(finite)||r.w<.25||r.d<.25||r.w>60||r.d>60||Math.abs(r.x)>200||Math.abs(r.y)>200)throw Error("Некорректная геометрия комнаты")}
 for(let i=0;i<v.rooms.length;i++)for(let j=i+1;j<v.rooms.length;j++)if(intersects(v.rooms[i],v.rooms[j]))throw Error("Комнаты пересекаются");
 for(const o of v.objects){register(o);if(!/^#[0-9a-f]{6}$/i.test(o.color)||typeof o.locked!=="boolean")throw Error("Некорректный цвет или блокировка мебели");if(!CATALOG_MAP.has(o.type)||![o.x,o.y,o.w,o.d,o.h,o.rotation].every(finite)||o.w<.1||o.d<.1||o.h<=0||Math.max(o.w,o.d,o.h)>15||Math.abs(o.x)>200||Math.abs(o.y)>200)throw Error("Некорректный объект мебели")}
 const walls=generateWalls(v.rooms);
 for(const o of v.openings){register(o);if(!["h","v"].includes(o.axis)||!["door","window"].includes(o.kind)||![o.coord,o.at,o.width,o.height,o.sill].every(finite)||(o.leafWidth!==undefined&&!finite(o.leafWidth))||(o.flip!==undefined&&typeof o.flip!=="boolean")||(o.confidence!==undefined&&!["estimated","measured"].includes(o.confidence))||checkOpening(o,walls,v.openings))throw Error("Некорректные или пересекающиеся проёмы")}
 for(const a of v.annotations){register(a);if(![a.x1,a.y1,a.x2,a.y2].every(n=>finite(n)&&Math.abs(n)<=260)||Math.hypot(a.x2-a.x1,a.y2-a.y1)<.01)throw Error("Некорректная размерная линия")}
 if(!v.settings||![v.settings.wallHeight,v.settings.wallThickness,v.settings.grid].every(finite)||v.settings.wallHeight<2||v.settings.wallHeight>4||v.settings.wallThickness<.05||v.settings.wallThickness>.6||v.settings.grid<.01||v.settings.grid>1)throw Error("Некорректные параметры стен");
 for(const k of ["snap","dimensions","walls","furniture","labels","openings","ceiling","notes","reference","cutaway"])if(v.settings[k]!==undefined&&typeof v.settings[k]!=="boolean")throw Error("Некорректный слой: "+k);
 if(v.meta?.calibration!==undefined&&(!v.meta.calibration||!finite(v.meta.calibration.factor)||v.meta.calibration.factor<.2||v.meta.calibration.factor>5||[v.meta.calibration.factorX,v.meta.calibration.factorY].some(f=>f!==undefined&&(!finite(f)||f<.2||f>5))))throw Error("Недопустимая калибровка");
 if(v.openings.some(o=>o.sill+o.height>v.settings.wallHeight+.0001))throw Error("Проём выше высоты стен");
 return v;
}
export function normalizeProject(v){v.settings={...INITIAL.settings,...v.settings};v.meta=v.meta&&typeof v.meta==="object"&&!Array.isArray(v.meta)?v.meta:{};return v}
