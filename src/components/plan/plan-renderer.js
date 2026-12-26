import { $, round, clamp, deep, fmt } from "../../core/utils.js";
import { CATALOG_MAP } from "../../core/constants.js";
import { REFERENCE_IMAGE } from "../../data/reference-image.js";
import { intersects, footprint, bounds } from "../../services/geometry.js";
import { zoneKey } from "../../services/zones.js";
import { generateWalls } from "../../services/walls.js";
import { doorLeaf, checkOpening } from "../../services/openings.js";

export class PlanRenderer {
 constructor(app,canvas){
  this.app=app;this.canvas=canvas;this.ctx=canvas.getContext("2d");this.scale=55;this.ox=40;this.oy=60;
  this.drag=null;this.draft=null;this.hover=null;this.initialized=false;this.spaceHeld=false;this.refImage=new Image();this.refImage.onload=()=>this.draw();this.refImage.src=REFERENCE_IMAGE;
  canvas.addEventListener("pointerdown",e=>this.down(e));
  canvas.addEventListener("pointermove",e=>this.move(e));
  canvas.addEventListener("pointerup",e=>this.up(e));
  canvas.addEventListener("pointercancel",e=>this.cancel(e));
  canvas.addEventListener("lostpointercapture",()=>{if(this.drag)this.cancel()});
  canvas.addEventListener("pointerleave",()=>{if(!this.drag){this.hover=null;this.draw()}});
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  canvas.addEventListener("wheel",e=>{e.preventDefault();this.zoom(e.deltaY<0?1.1:.9,e.offsetX,e.offsetY)},{passive:false});
 }
 resize(){
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
  if(w<1||h<1)return;
  const dpr=Math.min(devicePixelRatio||1,2),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(this.canvas.width!==pw||this.canvas.height!==ph){this.canvas.width=pw;this.canvas.height=ph}
  this.ctx.setTransform(dpr,0,0,dpr,0,0);
  if(!this.initialized){this.fit();this.initialized=true}else this.draw();
 }
 fit(){const r=bounds(this.app.data.rooms),w=this.canvas.clientWidth||600,h=this.canvas.clientHeight||500;const marginX=Math.min(72,w*.19),marginY=Math.min(82,h*.23);this.scale=clamp(Math.min((w-marginX)/(r.w||8),(h-marginY)/(r.d||6)),.25,180);this.ox=(w-r.w*this.scale)/2-r.x*this.scale;this.oy=(h-r.d*this.scale)/2-r.y*this.scale;this.draw()}
 zoom(f,cx=this.canvas.clientWidth/2,cy=this.canvas.clientHeight/2){const ns=clamp(this.scale*f,.25,400),ratio=ns/this.scale;this.ox=cx+(this.ox-cx)*ratio;this.oy=cy+(this.oy-cy)*ratio;this.scale=ns;this.draw()}
 toScreen(x,y){return [this.ox+x*this.scale,this.oy+y*this.scale]}
 toWorld(px,py){return{x:(px-this.ox)/this.scale,y:(py-this.oy)/this.scale}}
 snap(x){return this.app.data.settings.snap?round(Math.round(x/this.app.data.settings.grid)*this.app.data.settings.grid,3):round(x,3)}
 snapPoint(v){const data=this.app.data,magnet=Math.min(.12,8/this.scale);const axis=(n,k,size)=>{if(!data.settings.snap)return round(n,3);const values=data.rooms.flatMap(r=>[r[k],r[k]+r[size]]);let nearest=null,dist=magnet;for(const x of values){if(Math.abs(n-x)<=dist){dist=Math.abs(n-x);nearest=x}}return nearest===null?this.snap(n):nearest};return{x:axis(v.x,"x","w"),y:axis(v.y,"y","d")}}
 pos(e){const r=this.canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 line(ctx,x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 roundedRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,Math.max(w,0),Math.max(h,0),Math.min(r,Math.max(0,w/2),Math.max(0,h/2)))}
 draw(){
  const ctx=this.ctx,w=this.canvas.clientWidth,h=this.canvas.clientHeight;
  if(w<1||h<1)return;
  const data=this.app.data,sel=this.app.selection;
  ctx.save();ctx.setTransform(this.canvas.width/w,0,0,this.canvas.height/h,0,0);
  ctx.clearRect(0,0,w,h);ctx.fillStyle="#fbfcfb";ctx.fillRect(0,0,w,h);
  const step=data.settings.grid*Math.max(1,Math.ceil(20/this.scale/data.settings.grid));
  const x0=Math.floor(-this.ox/this.scale/step)*step,x1=(w-this.ox)/this.scale;
  const y0=Math.floor(-this.oy/this.scale/step)*step,y1=(h-this.oy)/this.scale;
  ctx.lineWidth=1;ctx.strokeStyle="#edf1ef";ctx.beginPath();
  for(let x=x0,i=0;x<=x1&&i<300;x+=step,i++){const sx=this.ox+round(x,4)*this.scale;ctx.moveTo(sx,0);ctx.lineTo(sx,h)}
  for(let y=y0,i=0;y<=y1&&i<300;y+=step,i++){const sy=this.oy+round(y,4)*this.scale;ctx.moveTo(0,sy);ctx.lineTo(w,sy)}
  ctx.stroke();
  ctx.save();ctx.translate(this.ox,this.oy);ctx.scale(this.scale,this.scale);
  const rooms=data.rooms;
  for(const room of rooms){
   ctx.fillStyle=room.color||"#e7e9e6";ctx.fillRect(room.x,room.y,room.w,room.d);
   if(sel?.kind==="room"&&zoneKey(data.rooms.find(r=>r.id===sel.id)||{})===zoneKey(room)){ctx.fillStyle="#5c85ed16";ctx.fillRect(room.x,room.y,room.w,room.d);ctx.strokeStyle="#547be5";ctx.lineWidth=2/this.scale;ctx.strokeRect(room.x+.02,room.y+.02,room.w-.04,room.d-.04)}
   if(data.settings.dimensions){
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=`600 ${clamp(9/this.scale,.08,.22)}px Arial`;ctx.fillStyle="#92a3a4";
    ctx.fillText(`${fmt(room.w,3)} м`,room.x+room.w/2,room.y+room.d-.12);ctx.save();ctx.translate(room.x+.12,room.y+room.d/2);ctx.rotate(-Math.PI/2);ctx.fillText(`${fmt(room.d,3)} м`,0,0);ctx.restore();
   }
  }
  if(data.settings.reference&&this.refImage.complete&&this.refImage.naturalWidth){const cal=data.meta?.calibration||{},k=9.15/(.790*this.refImage.naturalWidth),kx=k*(cal.factorX??cal.factor??1),ky=k*(cal.factorY??cal.factor??1);ctx.save();ctx.globalAlpha=.32;ctx.drawImage(this.refImage,-.097*this.refImage.naturalWidth*kx,-.081*this.refImage.naturalWidth*ky,this.refImage.naturalWidth*kx,this.refImage.naturalHeight*ky);ctx.restore()}
  // Wall segments, with cutouts represented as gaps in the plan stroke.
  if(data.settings.walls){
   const walls=generateWalls(data.rooms);
   ctx.lineCap="butt";
   for(const wall of walls){
    ctx.lineWidth=Math.max(wall.balconyExterior?.055:wall.exterior?data.settings.wallThickness*1.45:data.settings.wallThickness,2/this.scale);
    ctx.strokeStyle=wall.balconyExterior?"#587d78":"#33484d";
    const spans=this.solidSpans(wall);
    for(const [a,b] of spans){
     ctx.beginPath();
     if(wall.axis==="h"){ctx.moveTo(a,wall.coord);ctx.lineTo(b,wall.coord)}
     else{ctx.moveTo(wall.coord,a);ctx.lineTo(wall.coord,b)}
     ctx.stroke();
    }
   }
  }
  if(data.settings.openings)for(const o of data.openings)this.drawOpening(ctx,o,sel?.kind==="opening"&&sel.id===o.id);
  if(data.settings.furniture)for(const o of data.objects)this.drawObject(ctx,o,sel?.kind==="object"&&sel.id===o.id);
  for(const room of rooms){
   if(!data.settings.labels||room.label===false)continue;
   const fs=clamp(13/this.scale,.105,.30),cx=room.x+room.w/2,cy=room.y+room.d/2;
   const zoneArea=rooms.filter(r=>zoneKey(r)===zoneKey(room)).reduce((sum,r)=>sum+r.w*r.d,0);
   const candidates=[[cx,cy],[room.x+room.w*.38,cy],[cx,room.y+room.d*.72],[cx,room.y+room.d*.29]];
   const items=data.settings.furniture?data.objects.map(footprint):[];
   const width=Math.max(.08,room.w-.2);const [x,y]=candidates.find(([x,y])=>!items.some(b=>intersects({x:x-width*.28,y:y-fs*.55,w:width*.56,d:fs*1.6},b,0)))||candidates[0];
   ctx.textBaseline="middle";ctx.textAlign="center";ctx.font=`750 ${fs}px Inter,Arial,sans-serif`;ctx.lineWidth=2.4/this.scale;ctx.strokeStyle="#ffffffbd";ctx.fillStyle=room.kind==="balcony"?"#417b6c":"#33494f";ctx.strokeText(room.name.toLocaleUpperCase("ru"),x,y-fs*.32,width);ctx.fillText(room.name.toLocaleUpperCase("ru"),x,y-fs*.32,width);
   ctx.font=`500 ${fs*.82}px Inter,Arial,sans-serif`;ctx.fillStyle="#4e6a6a";ctx.strokeText(`${fmt(zoneArea)} м²`,x,y+fs*.88,width);ctx.fillText(`${fmt(zoneArea)} м²`,x,y+fs*.88,width);
  }
  if(data.settings.notes!==false)for(const ann of data.annotations)this.drawMeasurement(ctx,ann,sel?.kind==="annotation"&&sel.id===ann.id);
  if(this.draft?.type==="room"){
   const r=this.draft.rect;ctx.fillStyle="#6388e322";ctx.fillRect(r.x,r.y,r.w,r.d);
   ctx.strokeStyle="#517ce7";ctx.lineWidth=2/this.scale;ctx.setLineDash([.12,.08]);ctx.strokeRect(r.x,r.y,r.w,r.d);ctx.setLineDash([]);
  }
  if(this.draft?.type==="measure")this.drawMeasurement(ctx,{x1:this.draft.x1,y1:this.draft.y1,x2:this.draft.x2,y2:this.draft.y2},true);
  if(this.hover && ["door","window"].includes(this.app.tool)){
   const o=this.hover;ctx.globalAlpha=.6;this.drawOpening(ctx,o,false);ctx.globalAlpha=1;
  }
  ctx.restore();
  $("scaleTag").textContent=`1 м = ${Math.round(this.scale)} px`;
  ctx.restore();
 }
 solidSpans(wall){
  const oo=this.app.data.openings.filter(o=>o.axis===wall.axis&&Math.abs(o.coord-wall.coord)<.001).map(o=>[Math.max(wall.start,o.at-o.width/2),Math.min(wall.end,o.at+o.width/2)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
  let left=wall.start;const result=[];
  for(const[a,b]of oo){if(a>left+.001)result.push([left,a]);left=Math.max(left,b)}
  if(left<wall.end-.001)result.push([left,wall.end]);
  return result;
 }
 drawOpening(ctx,o,selected){
  ctx.save();
  ctx.translate(o.axis==="h"?o.at:o.coord,o.axis==="h"?o.coord:o.at);
  if(o.axis==="v")ctx.rotate(Math.PI/2);
  const w=o.width;
  if(selected){ctx.fillStyle="#5c7df122";ctx.fillRect(-w/2,-.15,w,.30)}
  if(o.kind==="window"){
   ctx.strokeStyle=selected?"#315ee5":"#4a9aa6";ctx.lineWidth=3/this.scale;
   ctx.beginPath();ctx.moveTo(-w/2,0);ctx.lineTo(w/2,0);ctx.stroke();
   ctx.lineWidth=1/this.scale;ctx.beginPath();ctx.moveTo(-w/2,-.047);ctx.lineTo(w/2,-.047);ctx.moveTo(-w/2,.047);ctx.lineTo(w/2,.047);ctx.stroke();
   ctx.beginPath();ctx.moveTo(-w/2,-.09);ctx.lineTo(-w/2,.09);ctx.moveTo(w/2,-.09);ctx.lineTo(w/2,.09);ctx.stroke();
  }else{
   const leaf=Math.min(doorLeaf(o),w-.04);
   ctx.translate(o.hinge==="end"?w/2:-w/2,0);
   if(o.hinge==="end")ctx.scale(-1,1);
   if(o.flip)ctx.scale(1,-1);
   ctx.lineWidth=1.8/this.scale;ctx.strokeStyle=selected?"#325ee0":"#a16d4c";
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-leaf);ctx.stroke();
   ctx.lineWidth=1/this.scale;ctx.setLineDash([.06,.05]);
   ctx.beginPath();ctx.arc(0,0,leaf,-Math.PI/2,0,false);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle="#a16d4c";ctx.beginPath();ctx.arc(0,0,.038,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  if(selected||this.app.data.settings.dimensions){
   ctx.save();ctx.translate(o.axis==="h"?o.at:o.coord,o.axis==="h"?o.coord:o.at);
   ctx.fillStyle=selected?"#305cbd":"#66817c";ctx.textAlign="center";ctx.textBaseline="bottom";
   ctx.font=`600 ${11/this.scale}px Inter,Arial,sans-serif`;
   ctx.fillText(`${Math.round(w*1000)} мм`,0,-.19);ctx.restore();
  }
 }
 drawObject(ctx,o,selected){
  const type=CATALOG_MAP.get(o.type);
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
  if(selected){ctx.fillStyle="#5279ed19";ctx.fillRect(-o.w/2-.08,-o.d/2-.08,o.w+.16,o.d+.16)}
  ctx.fillStyle=o.color||type.color;ctx.strokeStyle=selected?"#3b6bef":"#708283";ctx.lineWidth=(selected?2.5:1)/this.scale;
  this.roundedRect(ctx,-o.w/2,-o.d/2,o.w,o.d,Math.min(.12,o.w/7,o.d/7));ctx.fill();ctx.stroke();
  if(o.type==="sofa"||o.type==="bed"){
   ctx.fillStyle="#ffffff3c";this.roundedRect(ctx,-o.w*.43,-o.d*.37,o.w*.86,o.d*.74,.08);ctx.fill();
   if(o.type==="sofa"){ctx.fillStyle="#314e5328";ctx.fillRect(-o.w*.47,-o.d*.49,o.w*.94,o.d*.24);ctx.fillRect(-o.w*.49,-o.d*.38,o.w*.14,o.d*.76);ctx.fillRect(o.w*.35,-o.d*.38,o.w*.14,o.d*.76)}
   else{ctx.fillStyle="#f5e7da";this.roundedRect(ctx,-o.w*.42,-o.d*.43,o.w*.84,o.d*.23,.07);ctx.fill()}
  }else if(o.type==="kitchen"||o.type==="stove"){ctx.strokeStyle="#ffffffb0";ctx.lineWidth=1/this.scale;ctx.beginPath();ctx.moveTo(-o.w*.15,-o.d*.5);ctx.lineTo(-o.w*.15,o.d*.5);ctx.stroke()}
  else if(["table","desk"].includes(o.type)){ctx.strokeStyle="#ffffff85";ctx.lineWidth=1/this.scale;ctx.strokeRect(-o.w*.41,-o.d*.33,o.w*.82,o.d*.66)}
  else if(["toilet","sink"].includes(o.type)){ctx.strokeStyle="#71888d";ctx.lineWidth=1/this.scale;ctx.beginPath();ctx.ellipse(0,0,o.w*.34,o.d*.33,0,0,Math.PI*2);ctx.stroke()}
  if(!["sofa","bed","table","desk","kitchen","stove","toilet","sink"].includes(o.type)){ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=`${clamp(Math.min(o.w,o.d)*.4,.12,.28)}px Arial`;ctx.fillStyle="#ffffffdd";ctx.fillText(type.icon,0,0)}
  ctx.restore();
 }
 drawMeasurement(ctx,a,preview=false){
  const dx=a.x2-a.x1,dy=a.y2-a.y1,dist=Math.hypot(dx,dy);if(dist<.01)return;
  ctx.save();ctx.strokeStyle=preview?"#527de4":"#718e99";ctx.fillStyle=preview?"#426be0":"#4e7684";ctx.lineWidth=1.6/this.scale;ctx.setLineDash([.07,.045]);this.line(ctx,a.x1,a.y1,a.x2,a.y2);ctx.setLineDash([]);
  const r=.045;for(const[x,y]of [[a.x1,a.y1],[a.x2,a.y2]]){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
  const mx=(a.x1+a.x2)/2,my=(a.y1+a.y2)/2;
  ctx.translate(mx,my);const angle=Math.atan2(dy,dx);ctx.rotate(angle>Math.PI/2?angle-Math.PI:angle< -Math.PI/2?angle+Math.PI:angle);
  ctx.textAlign="center";ctx.textBaseline="bottom";ctx.font=`700 ${12/this.scale}px Arial`;ctx.fillText(`${fmt(dist,3)} м`,0,-.10);ctx.restore();
 }
 hit(x,y){
  const data=this.app.data;
  if(data.settings.notes!==false)for(const a of data.annotations){const dx=a.x2-a.x1,dy=a.y2-a.y1,t=clamp(((x-a.x1)*dx+(y-a.y1)*dy)/(dx*dx+dy*dy),0,1);if(Math.hypot(x-a.x1-t*dx,y-a.y1-t*dy)<7/this.scale)return{kind:"annotation",id:a.id}}
  if(data.settings.openings)for(let i=data.openings.length-1;i>=0;i--){
   const o=data.openings[i],along=Math.abs((o.axis==="h"?x:y)-o.at),perp=Math.abs((o.axis==="h"?y:x)-o.coord);
   if(perp<Math.max(.14,9/this.scale)&&along<o.width/2+.04)return{kind:"opening",id:o.id}
  }
  if(data.settings.furniture)for(let i=data.objects.length-1;i>=0;i--){const o=data.objects[i],ang=-o.rotation*Math.PI/180,dx=x-o.x,dy=y-o.y,xx=dx*Math.cos(ang)-dy*Math.sin(ang),yy=dx*Math.sin(ang)+dy*Math.cos(ang);if(Math.abs(xx)<=o.w/2+.04&&Math.abs(yy)<=o.d/2+.04)return{kind:"object",id:o.id}}
  for(let i=data.rooms.length-1;i>=0;i--){const r=data.rooms[i];if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.d)return{kind:"room",id:r.id}}
  return null;
 }
 down(e){
  if(this.drag||e.isPrimary===false||e.button!==0&&e.button!==1&&e.button!==2)return;
  this.canvas.focus({preventScroll:true});const p=this.pos(e),v=this.toWorld(p.x,p.y),tool=this.app.tool;
  this.canvas.setPointerCapture(e.pointerId);
  if(tool==="pan"||e.button!==0||this.spaceHeld){this.drag={kind:"pan",x:p.x,y:p.y,ox:this.ox,oy:this.oy};this.canvas.classList.add("dragging");return}
  if(tool==="room"){const start=this.snapPoint(v);this.drag={kind:"room",start};this.draft={type:"room",rect:{...start,w:0,d:0}};return}
  if(tool==="door"||tool==="window"){this.app.placeOpening(tool,v.x,v.y);return}
  if(tool==="measure"){
   const q=this.snapPoint(v);if(!this.draft){this.draft={type:"measure",x1:q.x,y1:q.y,x2:q.x,y2:q.y}}
   else{const a=this.draft;this.draft=null;this.app.addMeasurement({...a,x2:q.x,y2:q.y})}
   this.draw();return;
  }
  const hit=this.hit(v.x,v.y);
  this.app.select(hit);
  if(hit?.kind==="opening"){
   const o=this.app.data.openings.find(p=>p.id===hit.id);
   if(o){this.drag={kind:"opening",id:o.id,at:o.at,start:v,before:deep(this.app.data)};this.canvas.classList.add("dragging")}
  }
  if(hit?.kind==="object"){
   const o=this.app.data.objects.find(o=>o.id===hit.id);
   if(!o.locked){this.drag={kind:"object",id:o.id,start:v,x:o.x,y:o.y,before:deep(this.app.data)};this.canvas.classList.add("dragging")}
  }
 }
 move(e){
  if(e.isPrimary===false)return;const p=this.pos(e),v=this.toWorld(p.x,p.y),tool=this.app.tool;
  $("coordTag").textContent=`x ${fmt(v.x)} · y ${fmt(v.y)} м`;
  if(this.drag?.kind==="pan"){this.ox=this.drag.ox+p.x-this.drag.x;this.oy=this.drag.oy+p.y-this.drag.y;this.draw();return}
  if(this.drag?.kind==="object"){
   const d=this.drag,o=this.app.data.objects.find(x=>x.id===d.id);if(o){o.x=this.snap(d.x+v.x-d.start.x);o.y=this.snap(d.y+v.y-d.start.y);this.app.refresh({inspector:false,persist:false})}return;
  }
   if(this.drag?.kind==="opening"){
    const d=this.drag,o=this.app.data.openings.find(p=>p.id===d.id);
    if(o){
     const coordinate=o.axis==="h"?v.x:v.y,begin=o.axis==="h"?d.start.x:d.start.y;
     const candidate=this.snap(d.at+coordinate-begin),previous=o.at;
     o.at=candidate;
     if(checkOpening(o,generateWalls(this.app.data.rooms),this.app.data.openings))o.at=previous;
     if(o.at!==previous){o.confidence="estimated";delete o.measurementDate;this.app.refresh({inspector:false,persist:false})}
    }return;
   }
   if(this.drag?.kind==="room"){
    const s=this.drag.start,b=this.snapPoint(v);this.draft={type:"room",rect:{x:Math.min(s.x,b.x),y:Math.min(s.y,b.y),w:Math.abs(b.x-s.x),d:Math.abs(b.y-s.y)}};this.draw();return;
  }
  if(this.draft?.type==="measure"){const q=this.snapPoint(v);this.draft.x2=q.x;this.draft.y2=q.y;this.draw();return}
  if(tool==="door"||tool==="window"){
   this.hover=this.app.openingCandidate(tool,v.x,v.y).opening;
   this.draw();
  }
 }
 up(e){
  if(!this.drag||e.isPrimary===false)return;
  // Clear drag before callbacks: creating a room switches tools and may clear this.drag.
  const drag=this.drag;this.drag=null;this.canvas.classList.remove("dragging");
  if(drag.kind==="room"&&this.draft?.rect){
   const r=this.draft.rect;this.draft=null;
   if(r.w>=.5&&r.d>=.5)this.app.createRoom(r);
   else this.app.notify("Размер комнаты должен быть не менее 0,5 × 0,5 м");
  }
  if(drag.kind==="object"||drag.kind==="opening")this.app.finalizeDrag(drag.before);
  this.draw();
 }
 cancel(e){if(["object","opening"].includes(this.drag?.kind))this.app.data=this.drag.before;this.drag=null;this.draft=null;this.canvas.classList.remove("dragging");this.app.refresh()}
}
