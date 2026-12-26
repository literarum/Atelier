import { DOOR_PRESETS } from "../core/constants.js";
import { corners, polysOverlap } from "./geometry.js";

export const doorPreset=(o)=>DOOR_PRESETS.find(p=>Math.abs(p.opening-o.width)<.002&&Math.abs(p.leaf-(o.leafWidth??p.leaf))<.002);
export const doorLeaf=(o)=>o.leafWidth??Math.max(.35,o.width-.11);
export function checkOpening(o,walls,others=[]){
 if(o.width<.35||o.width>3||o.sill<0||o.height<.5||o.height+o.sill>3.6)return"Недопустимые размеры проёма";
 if(o.kind==="door"&&(o.sill!==0||(o.leafWidth!==undefined&&(!Number.isFinite(o.leafWidth)||o.leafWidth<.35||o.leafWidth>o.width-.04))))return"Дверное полотно должно быть уже проёма; низ двери — на уровне пола";
 if(o.kind==="door"&&o.hinge!==undefined&&!["start","end"].includes(o.hinge))return"Недопустимое расположение петель";
 const same=walls.filter(w=>w.axis===o.axis&&Math.abs(w.coord-o.coord)<.001);
 const possible=same.some(w=>!w.balconyExterior&&o.at-o.width/2>=w.start+.08&&o.at+o.width/2<=w.end-.08);
 // Never cut through the junction of two distinct room boundaries.
 // A continuous straight exterior may have the same coordinate but change room ownership.
 if(!possible)return"Проём должен целиком помещаться в стене";
 if(others.some(p=>p.id!==o.id&&p.axis===o.axis&&Math.abs(p.coord-o.coord)<.001&&Math.abs(p.at-o.at)<(p.width+o.width)/2+.045))return"Проёмы пересекаются или расположены слишком близко";
 return"";
}
export function doorSweep(o){const a=o.axis==="h"?0:Math.PI/2,along=o.hinge==="end"?-1:1,hx=o.axis==="h"?o.at+along*(-o.width/2):o.coord,hy=o.axis==="v"?o.at+along*(-o.width/2):o.coord,C=Math.cos(a),S=Math.sin(a),leaf=doorLeaf(o),pts=[[hx,hy]];for(let i=0;i<=16;i++){const t=i*Math.PI/32,x=along*leaf*Math.cos(t),y=(o.flip?1:-1)*leaf*Math.sin(t);pts.push([hx+x*C-y*S,hy+x*S+y*C])}return pts}
export function conflictsDoor(o,data){return data.openings.filter(p=>p.kind==="door"&&polysOverlap(corners(o),doorSweep(p),.01))}
