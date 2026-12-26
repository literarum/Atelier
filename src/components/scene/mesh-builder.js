import { color3 } from "../../core/utils.js";
import { vsub, vcross, vnorm } from "./math3d.js";

export class MeshBuilder{
 constructor(){this.buf=[];this.triangles=0}
 tri(a,b,c,col){const n=vnorm(vcross(vsub(b,a),vsub(c,a))),rgb=color3(col);for(const p of [a,b,c])this.buf.push(...p,...n,...rgb);this.triangles++}
 box(cx,cz,w,d,y0,y1,color,rot=0){
  if(w<=0||d<=0||y1<=y0)return;
  const C=Math.cos(rot),S=Math.sin(rot);
  const point=(x,z,y)=>[cx+x*C-z*S,y,cz+x*S+z*C];
  const a=point(-w/2,-d/2,y0),b=point(w/2,-d/2,y0),c=point(w/2,d/2,y0),e=point(-w/2,d/2,y0);
  const A=point(-w/2,-d/2,y1),B=point(w/2,-d/2,y1),C2=point(w/2,d/2,y1),E=point(-w/2,d/2,y1);
  for(const [p,q,r,s] of [[A,B,C2,E],[a,e,c,b],[a,b,B,A],[b,c,C2,B],[c,e,E,C2],[e,a,A,E]]){this.tri(p,r,q,color);this.tri(p,s,r,color)}
 }
 part(o,dx,dz,w,d,y0,y1,color){
  const t=o.rotation*Math.PI/180,C=Math.cos(t),S=Math.sin(t);
  this.box(o.x+dx*C-dz*S,o.y+dx*S+dz*C,w,d,y0,y1,color,t)
 }
 beam(w,a,b,y0,y1,t,color){
  if(b-a<=.001||y1-y0<=.001)return;
  if(w.axis==="h")this.box((a+b)/2,w.coord,b-a,t,y0,y1,color);
  else this.box(w.coord,(a+b)/2,t,b-a,y0,y1,color);
 }
}
