import { $, round, clamp } from "../core/utils.js";
import { obbOverlap, unionRectArea } from "./geometry.js";

export function generateWalls(rooms){
 const groups=new Map();
 const add=(axis,coord,a,b,side,room)=>{
  const key=axis+":"+round(coord,4);
  if(!groups.has(key))groups.set(key,{axis,coord,intervals:[]});
  groups.get(key).intervals.push({a:round(a,4),b:round(b,4),side,zone:room.zone||room.id,balcony:room.kind==="balcony"});
 };
 for(const r of rooms){
  add("h",r.y,r.x,r.x+r.w,"top",r);
  add("h",r.y+r.d,r.x,r.x+r.w,"bottom",r);
  add("v",r.x,r.y,r.y+r.d,"left",r);
  add("v",r.x+r.w,r.y,r.y+r.d,"right",r);
 }
 const result=[];
 for(const g of groups.values()){
  const coords=[...new Set(g.intervals.flatMap(v=>[v.a,v.b]))].sort((a,b)=>a-b);
  for(let i=0;i<coords.length-1;i++){
   const start=coords[i],end=coords[i+1],mid=(start+end)/2;
   if(end-start<.001)continue;
   const covering=g.intervals.filter(v=>mid>=v.a-1e-4&&mid<=v.b+1e-4);
   if(!covering.length)continue;
   // Same-zone pieces form a polygonal union. Their internal seam is invisible in 2D/3D.
   if(covering.length>=2&&covering.every(v=>v.zone===covering[0].zone))continue;
   const balconyExterior=covering.length===1&&covering[0].balcony;
   result.push({axis:g.axis,coord:g.coord,start,end,exterior:covering.length===1,
    balconyExterior,id:`${g.axis}_${round(g.coord,3)}_${round(start,3)}_${round(end,3)}`});
  }
 }
 return result;
}
export function wallAtPoint(x,y,walls){
 let best=null;
 for(const w of walls){const k=w.axis==="h"?x:y,off=w.axis==="h"?Math.abs(y-w.coord):Math.abs(x-w.coord),at=clamp(k,w.start,w.end),d=Math.hypot(off,k-at);if(!best||d<best.dist)best={...w,at,dist:d}}
 return best;
}
export function wallBlocks(w,data,height=0){const t=w.balconyExterior?.055:data.settings.wallThickness*(w.exterior?1.45:1),spans=[],cuts=data.openings.filter(o=>o.axis===w.axis&&Math.abs(o.coord-w.coord)<.001&&o.sill<=0&&o.height>=height&&o.at+o.width/2>w.start&&o.at-o.width/2<w.end).sort((a,b)=>a.at-b.at);let left=w.start;for(const o of cuts){const a=Math.max(w.start,o.at-o.width/2),b=Math.min(w.end,o.at+o.width/2);if(a>left)spans.push([left,a]);left=Math.max(left,b)}if(left<w.end)spans.push([left,w.end]);return spans.map(([a,b])=>({x:w.axis==="h"?(a+b)/2:w.coord,y:w.axis==="h"?w.coord:(a+b)/2,w:w.axis==="h"?b-a:t,d:w.axis==="h"?t:b-a,rotation:0}))}
export function wallCollision(o,w,data){return wallBlocks(w,data,o.h).some(block=>obbOverlap(o,block,.005))}
export function clearFloor(data){const blocks=generateWalls(data.rooms).flatMap(w=>wallBlocks(w,data));return data.rooms.filter(r=>r.kind!=="balcony").reduce((sum,r)=>{const clipped=blocks.map(b=>{const x=Math.max(r.x,b.x-b.w/2),y=Math.max(r.y,b.y-b.d/2),x1=Math.min(r.x+r.w,b.x+b.w/2),y1=Math.min(r.y+r.d,b.y+b.d/2);return{x,y,w:x1-x,d:y1-y}}).filter(b=>b.w>0&&b.d>0);return sum+r.w*r.d-unionRectArea(clipped)},0)}
