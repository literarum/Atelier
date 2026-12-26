import { round } from "../core/utils.js";
import { bounds, insideUnion, obbOverlap } from "./geometry.js";
import { zoneKey } from "./zones.js";
import { generateWalls, wallCollision } from "./walls.js";
import { conflictsDoor } from "./openings.js";

export function findPlacement(o,target,data){const zones=data.rooms.filter(r=>zoneKey(r)===zoneKey(target)),b=bounds(zones),obs=data.objects.filter(a=>a.type!=="rug"&&o.type!=="rug"),walls=generateWalls(data.rooms).filter(w=>!w.balconyExterior);const center=[target.x+target.w/2,target.y+target.d/2];const candidates=[center],step=Math.max(.1,Math.max(b.w,b.d)/50);for(let y=b.y+step/2;y<b.y+b.d;y+=step)for(let x=b.x+step/2;x<b.x+b.w;x+=step)candidates.push([x,y]);candidates.sort((a,b)=>Math.hypot(a[0]-center[0],a[1]-center[1])-Math.hypot(b[0]-center[0],b[1]-center[1]));for(const [x,y] of candidates){o.x=round(x);o.y=round(y);if(!insideUnion(o,zones)||obs.some(a=>obbOverlap(a,o,.001)))continue;if(walls.some(w=>wallCollision(o,w,data))||o.type!=="rug"&&conflictsDoor(o,data).length)continue;return true}return false}
