import { $, clamp, shade } from "../../core/utils.js";
import { COLORS, CATALOG_MAP } from "../../core/constants.js";
import { bounds } from "../../services/geometry.js";
import { zoneKey } from "../../services/zones.js";
import { generateWalls } from "../../services/walls.js";
import { doorLeaf } from "../../services/openings.js";
import { vsub, vdot, vcross, vnorm, matMul, perspective, lookAt } from "./math3d.js";
import { MeshBuilder } from "./mesh-builder.js";

export class SceneRenderer {
 constructor(app,canvas){
  this.app=app;this.canvas=canvas;this.gl=null;this.ready=false;this.software=false;this.softCtx=null;this.softwareMesh=null;this.lost=false;this.count=0;this.yaw=.72;this.pitch=.76;this.dist=15;this.target=[4.2,.45,2.75];this.drag=null;this.lastMatrix=null;this.pulse=false;
  canvas.addEventListener("pointerdown",e=>this.down(e));
  canvas.addEventListener("pointermove",e=>this.move(e));
  canvas.addEventListener("pointerup",e=>this.up(e));
  canvas.addEventListener("pointercancel",()=>{this.drag=null;canvas.classList.remove("dragging")});
  canvas.addEventListener("lostpointercapture",()=>{this.drag=null;canvas.classList.remove("dragging")});
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  canvas.addEventListener("wheel",e=>{e.preventDefault();this.dist=clamp(this.dist*(e.deltaY>0?1.09:.91),3,650);this.render()},{passive:false});
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();this.lost=true;this.ready=false;$("engineStatus").textContent="WebGL-контекст потерян";this.app.notify("3D-контекст потерян. Восстанавливаем…")});
  canvas.addEventListener("webglcontextrestored",()=>{this.lost=false;this.init();this.rebuild();this.render()});
  this.init();this.fit();
 }
 init(){
  try{
   const gl=this.canvas.getContext("webgl2",{antialias:true,alpha:false,preserveDrawingBuffer:true});
   if(!gl)throw Error("WebGL2 недоступен");
   const vs=`#version 300 es
    in vec3 aPosition;in vec3 aNormal;in vec3 aColor;
    uniform mat4 uVP;out vec3 vColor;out vec3 vNormal;out float vDepth;
    void main(){vec4 p=uVP*vec4(aPosition,1.0);gl_Position=p;vColor=aColor;vNormal=aNormal;vDepth=p.w;}`;
   const fs=`#version 300 es
    precision highp float;in vec3 vColor;in vec3 vNormal;in float vDepth;out vec4 outColor;
    void main(){vec3 L=normalize(vec3(-0.65,1.0,0.55));float diffuse=max(0.0,dot(normalize(vNormal),L));
    vec3 c=vColor*(0.69+0.32*diffuse);c=mix(c,vec3(0.92,0.945,0.94),clamp((vDepth-24.0)/68.0,0.0,0.5));
    outColor=vec4(pow(c,vec3(0.96)),1.0);}`;
   const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
   const prog=gl.createProgram(),v=compile(gl.VERTEX_SHADER,vs),f=compile(gl.FRAGMENT_SHADER,fs);
   gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
   gl.deleteShader(v);gl.deleteShader(f);
   this.program=prog;this.uVP=gl.getUniformLocation(prog,"uVP");this.buffer=gl.createBuffer();
   this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
   const stride=9*4;for(const [name,offset] of [["aPosition",0],["aNormal",12],["aColor",24]]){const loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,stride,offset)}
   gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
   this.gl=gl;this.software=false;this.softCanvas?.remove();this.softCanvas=null;this.ready=true;$("engineStatus").textContent="● WebGL2 · активен";
  }catch(err){console.warn("WebGL2 unavailable, software 3D fallback:",err.message);this.softCtx=this.canvas.getContext("2d");if(!this.softCtx){this.softCanvas=document.createElement("canvas");this.softCanvas.className="view-canvas";this.softCanvas.style.pointerEvents="none";this.softCanvas.setAttribute("aria-hidden","true");this.canvas.after(this.softCanvas);this.softCtx=this.softCanvas.getContext("2d")}this.software=!!this.softCtx;this.ready=this.software;
    if(this.software){$("engineStatus").textContent="● 3D · программный рендер";}
    else{$("engineStatus").textContent="3D недоступно: "+err.message;this.fallback(err.message)}
   }
 }
 fallback(msg){
  const node=this.canvas.parentElement;
  let note=node.querySelector(".fallback3d");
  if(!note){note=document.createElement("div");note.className="fallback3d";note.style.cssText="position:absolute;inset:40% 16px auto;text-align:center;color:#8b6560;line-height:1.7;padding:20px;background:#fffdf9ec;border-radius:10px;z-index:2";node.append(note)}
  note.textContent=`3D‑просмотр недоступен (${msg}). План 2D и сохранение остаются рабочими.`;
 }
 fit(){const b=bounds(this.app.data.rooms);this.target=[b.x+b.w/2,.5,b.y+b.d/2];const aspect=Math.max(.1,this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight));const radius=Math.hypot(b.w,b.d,this.app.data.settings.wallHeight)/2;this.dist=clamp(radius/Math.sin(Math.atan(Math.tan(.85/2)*Math.min(1,aspect)))*1.12,3,650);this.yaw=.77;this.pitch=.79;this.render()}
 resize(){
  if(!this.ready)return;const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(w<1||h<1)return;
  const dpr=this.software?Math.min(devicePixelRatio||1,1,Math.sqrt(900000/(w*h))):Math.min(devicePixelRatio||1,2),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(this.canvas.width!==pw||this.canvas.height!==ph){this.canvas.width=pw;this.canvas.height=ph}if(this.softCanvas){this.softCanvas.width=pw;this.softCanvas.height=ph}
  this.render();
 }
 camera(){
  const {yaw,pitch,dist}=this;
  const eye=[this.target[0]+dist*Math.sin(yaw)*Math.cos(pitch),this.target[1]+dist*Math.sin(pitch),this.target[2]+dist*Math.cos(yaw)*Math.cos(pitch)];
  const forward=vnorm(vsub(this.target,eye)),right=vnorm(vcross(forward,[0,1,0])),up=vnorm(vcross(right,forward));
  return{eye,forward,right,up};
 }
 buildFurniture(mesh,o){
  const parts=[];const model=o;const preset=CATALOG_MAP.get(o.type);o={...o,w:preset.w,d:preset.d,h:preset.h};const put=(dx,dz,w,d,y0,y1,col)=>{if(w>0&&d>0&&y1>y0)parts.push({dx,dz,w,d,y0,y1,col})};
  const wood=shade(o.color,.83),light=shade(o.color,1.10),pale="#f4eeea";
  switch(o.type){
   case"sofa":
    put(0,0,o.w,o.d,.12,.43,o.color);put(0,-o.d*.41,o.w,o.d*.18,.27,o.h,wood);
    for(const s of [-1,1])put(s*(o.w/2-.09),0,.18,o.d,.15,.65,wood);
    put(-o.w*.23,o.d*.10,o.w*.44,o.d*.60,.43,.51,light);put(o.w*.23,o.d*.10,o.w*.44,o.d*.60,.43,.51,light);break;
   case"bed":
    put(0,0,o.w,o.d,.17,.37,wood);put(0,.10,o.w*.96,o.d*.86,.37,.53,o.color);
    put(0,-o.d*.45,o.w,.13,.18,o.h,wood);
    for(const s of [-1,1])put(s*o.w*.23,-o.d*.29,o.w*.38,o.d*.19,.53,.61,pale);
    break;
   case"table":case"desk":
    for(const x of [-1,1])for(const z of [-1,1])put(x*(o.w/2-.09),z*(o.d/2-.09),.065,.065,.02,o.h-.065,wood);
    put(0,0,o.w,o.d,o.h-.07,o.h,o.color);break;
   case"chair":
    put(0,0,o.w,o.d,.39,.47,o.color);put(0,-o.d*.40,o.w,.09,.45,o.h,wood);
    for(const x of [-1,1])for(const z of [-1,1])put(x*o.w*.35,z*o.d*.35,.052,.052,.02,.42,wood);break;
   case"wardrobe":case"shelf":
    put(0,0,o.w,o.d,0,o.h,o.color);
    for(const y of [.28,.62])put(0,-o.d*.501,o.w*.95,.02,o.h*y,o.h*y+.018,wood);
    put(0,-o.d*.51,.024,.028,.15,o.h-.15,wood);break;
   case"kitchen":
    put(0,0,o.w,o.d,.04,o.h-.045,o.color);put(0,0,o.w+.035,o.d+.035,o.h-.045,o.h,"#dde0d8");
    for(let j=1;j<4;j++)put(-o.w/2+o.w*j/4,-o.d*.515,.017,.025,.12,o.h-.08,wood);
    put(o.w*.22,-o.d*.50,o.w*.23,.025,o.h-.20,o.h-.16,"#8faaa9");break;
   case"stove":
    put(0,0,o.w,o.d,.02,o.h-.06,o.color);put(0,0,o.w,o.d,o.h-.07,o.h,"#555f60");
    for(const x of [-.18,.18])for(const z of [-.18,.18])put(x*o.w,z*o.d,o.w*.14,o.d*.14,o.h,o.h+.004,"#b7c8c3");break;
   case"fridge":
    put(0,0,o.w,o.d,0,o.h,o.color);put(0,-o.d*.5,o.w*.96,.018,o.h*.43,o.h*.45,"#7f9192");break;
   case"rug":put(0,0,o.w,o.d,.009,.027,o.color);put(0,0,o.w*.87,o.d*.83,.027,.031,light);break;
   case"plant":
    put(0,0,o.w*.7,o.d*.7,0,.38,"#b88c70");put(0,0,.055,.055,.3,o.h*.74,"#718c60");
    put(0,0,o.w*.9,o.d*.9,o.h*.55,o.h*.8,"#59886e");put(-.09,.03,o.w*.6,o.d*.55,o.h*.72,o.h,"#709c7e");break;
   case"bathtub":
    put(0,0,o.w,o.d,0,o.h,o.color);put(0,0,o.w*.86,o.d*.74,o.h,o.h+.015,"#b2c8c7");
    put(0,0,o.w*.72,o.d*.62,o.h+.015,o.h+.018,"#e7ece8");break;
   case"toilet":
    put(0,o.d*.16,o.w*.85,o.d*.55,.04,.43,o.color);put(0,o.d*.16,o.w*.84,o.d*.53,.43,.48,"#ffffff");
    put(0,-o.d*.38,o.w,o.d*.24,.08,o.h,o.color);break;
   case"sink":
    put(0,0,o.w,o.d,.55,o.h,o.color);put(0,0,o.w*.7,o.d*.7,o.h,o.h+.018,"#b5c9ca");
    put(0,o.d*.32,.03,.04,o.h,o.h+.12,"#96a7a8");break;
   case"lamp":
    put(0,0,o.w*.85,o.d*.85,0,.055,wood);put(0,0,.035,.035,.06,o.h*.76,wood);
    put(0,0,o.w,o.d,o.h*.74,o.h,"#e3c493");break;
   default:put(0,0,o.w,o.d,0,o.h,o.color);
  }
  const x0=Math.min(...parts.map(p=>p.dx-p.w/2)),x1=Math.max(...parts.map(p=>p.dx+p.w/2)),z0=Math.min(...parts.map(p=>p.dz-p.d/2)),z1=Math.max(...parts.map(p=>p.dz+p.d/2)),y1=Math.max(...parts.map(p=>p.y1));
  const sx=model.w/(x1-x0),sz=model.d/(z1-z0),sy=model.h/y1;
  for(const p of parts)mesh.part(model,(p.dx-(x0+x1)/2)*sx,(p.dz-(z0+z1)/2)*sz,p.w*sx,p.d*sz,p.y0*sy,p.y1*sy,p.col);
  o=model;const highlight=(dx,dz,w,d,y0,y1,col)=>mesh.part(o,dx,dz,w,d,y0,y1,col);
  if(this.app.selection?.kind==="object"&&this.app.selection.id===o.id){
   const a=o.w/2+.06,b=o.d/2+.06;
   const glow="#f3ab4d";highlight(0,-b,2*a,.027,.005,.025,glow);highlight(0,b,2*a,.027,.005,.025,glow);
   highlight(-a,0,.027,2*b,.005,.025,glow);highlight(a,0,.027,2*b,.005,.025,glow);
  }
 }
 rebuild(){
  if(!this.ready||this.lost)return;
  try{
   const d=this.app.data,m=new MeshBuilder(),H=d.settings.wallHeight;
   for(const r of d.rooms){
    const balcony=r.kind==="balcony",low=balcony?-.17:-.115,high=balcony?-.05:-.025;
    const sr=this.app.data.rooms.find(q=>q.id===this.app.selection?.id);const floorColor=sr&&this.app.selection?.kind==="room"&&zoneKey(sr)===zoneKey(r)?"#c0d1ed":r.color;
    m.box(r.x+r.w/2,r.y+r.d/2,r.w,r.d,low,high,floorColor);
    m.box(r.x+r.w/2,r.y+r.d/2,Math.max(.01,r.w-.05),Math.max(.01,r.d-.05),high,high+.007,shade(floorColor,1.025));
    if(d.settings.ceiling&&!balcony)m.box(r.x+r.w/2,r.y+r.d/2,r.w,r.d,H,H+.06,"#e8e9e4");
   }
   if(d.settings.walls){
    for(const w of generateWalls(d.rooms)){
     const t=d.settings.wallThickness*(w.exterior?1.45:1);
     const cut=d.settings.cutaway!==false&&w.exterior&&((w.axis==="h"&&Math.abs(w.coord-bounds(d.rooms).y-bounds(d.rooms).d)<.001)||(w.axis==="v"&&Math.abs(w.coord-bounds(d.rooms).x-bounds(d.rooms).w)<.001));
     if(cut&&!w.balconyExterior){let left=w.start;for(const o of d.openings.filter(o=>o.axis===w.axis&&Math.abs(o.coord-w.coord)<.001&&o.kind==="door"&&o.at-o.width/2>=w.start-.001&&o.at+o.width/2<=w.end+.001).sort((a,b)=>a.at-b.at)){m.beam(w,left,o.at-o.width/2,0,.13,t,COLORS.wall);left=o.at+o.width/2}m.beam(w,left,w.end,0,.13,t,COLORS.wall);continue}
     if(w.balconyExterior){
      // Balcony sides are guarded by railings, not full-height walls.
      m.beam(w,w.start,w.end,0,.16,.11,"#6f8e86");
      m.beam(w,w.start,w.end,.99,1.06,.075,"#58736c");
      for(let k=w.start+.12;k<w.end-.05;k+=.36)m.beam(w,k,Math.min(w.end,k+.035),.16,1.01,.055,"#6d8b83");
      continue;
     }
     const openings=d.openings.filter(o=>o.axis===w.axis&&Math.abs(o.coord-w.coord)<.001&&o.at+o.width/2>w.start&&o.at-o.width/2<w.end).sort((a,b)=>a.at-b.at);
     let cursor=w.start;
     for(const o of openings){
      const a=Math.max(cursor,w.start,o.at-o.width/2),b=Math.min(w.end,o.at+o.width/2);
      if(a>cursor+.001)m.beam(w,cursor,a,0,H,t,COLORS.wall);
      if(b>a){
       if(o.sill>.001)m.beam(w,a,b,0,o.sill,t,COLORS.wall);
       if(o.sill+o.height<H-.001)m.beam(w,a,b,o.sill+o.height,H,t,COLORS.wall);
       if(d.settings.openings){
        const frame=o.kind==="door"?"#a58b71":"#8baeb6",fw=.055;
        m.beam(w,a,a+fw,o.sill,Math.min(H,o.sill+o.height),t*1.20,frame);
        m.beam(w,b-fw,b,o.sill,Math.min(H,o.sill+o.height),t*1.20,frame);
        m.beam(w,a,b,o.sill+o.height-.055,Math.min(H,o.sill+o.height),t*1.18,frame);
        if(o.kind==="window"){
         m.beam(w,a+fw,b-fw,o.sill+.03,o.sill+o.height-.065,.025,COLORS.glass);
         m.beam(w,o.at-.025,o.at+.025,o.sill,o.sill+o.height,.045,"#e8f2ed");
         m.beam(w,a,b,o.sill-.04,o.sill+.03,t*1.18,frame);
        }else{
         // Door leaf shown partially open; it is NOT a structural inference.
          const length=Math.min(doorLeaf(o),b-a-.04),direction=o.hinge==="end"?-1:1;
          const tangent=direction*Math.cos(Math.PI/2),normal=(o.flip?1:-1)*Math.sin(Math.PI/2);
          const hx=(o.hinge==="end"?b:a),hz=(o.hinge==="end"?b:a);
          // Same hinge/flip semantics as the plan: local -Y is room-side for h;
          // a clockwise turn of the local wall axis makes local -Y point +X for v.
          const dx=w.axis==="h"?tangent:-normal,dz=w.axis==="h"?normal:tangent;
          const ox=w.axis==="h"?hx:w.coord,oz=w.axis==="h"?w.coord:hz;
          m.box(ox+dx*length/2,oz+dz*length/2,length,.045,0,o.height,"#b99776",Math.atan2(dz,dx));
        }
       }
      }
      cursor=Math.max(cursor,b);
     }
     if(cursor<w.end-.001)m.beam(w,cursor,w.end,0,H,t,COLORS.wall);
    }
   }
   if(d.settings.furniture)d.objects.forEach(o=>this.buildFurniture(m,o));
   this.count=m.buf.length/9;this.triangles=m.triangles;
   this.softwareMesh=new Float32Array(m.buf);
   if(this.software){this.render();return}
   const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,this.softwareMesh,gl.STATIC_DRAW);this.render();
  }catch(e){console.error("3D geometry:",e);$("engineStatus").textContent="Ошибка геометрии 3D";this.app.notify("Ошибка построения 3D‑модели")}
 }
 render(){
  if(!this.ready||this.lost)return;
  if(this.software){if(this.canvas.clientWidth&&this.canvas.clientHeight)this.drawSoftware();return}
  const gl=this.gl;const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(w<=0||h<=0)return;
  const c=this.camera(),view=lookAt(c.eye,this.target),proj=perspective(.85,w/h,.05,1800),vp=matMul(proj,view);this.lastMatrix=vp;
  gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(.913,.942,.938,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(this.program);gl.uniformMatrix4fv(this.uVP,false,vp);gl.bindVertexArray(this.vao);gl.drawArrays(gl.TRIANGLES,0,this.count);gl.bindVertexArray(null);
 }
 drawSoftware(){
  const ctx=this.softCtx,mesh=this.softwareMesh;
  if(!ctx||!mesh)return;
  const width=this.canvas.width,height=this.canvas.height;
  if(!width||!height)return;
  const vp=matMul(perspective(.85,width/height,.05,1800),lookAt(this.camera().eye,this.target));
  const pixels=new Uint8ClampedArray(width*height*4),zbuffer=new Float32Array(width*height);
  for(let k=0;k<pixels.length;k+=4){pixels[k]=233;pixels[k+1]=240;pixels[k+2]=237;pixels[k+3]=255}
  // True per-pixel depth test prevents wall fragments leaking through one another.
  for(let i=0;i<mesh.length;i+=27){
   const pts=[],normal=[mesh[i+3],mesh[i+4],mesh[i+5]],col=[mesh[i+6],mesh[i+7],mesh[i+8]];
   let visible=true;
   for(let j=0;j<3;j++){
    const k=i+j*9,x=mesh[k],y=mesh[k+1],z=mesh[k+2];
    const cx=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],cy=vp[1]*x+vp[5]*y+vp[9]*z+vp[13],w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
    if(w<.1){visible=false;break}
    pts.push([(cx/w+1)*width*.5,(1-cy/w)*height*.5,1/w]);
   }
   if(!visible)continue;
   const [[x0,y0,z0],[x1,y1,z1],[x2,y2,z2]]=pts;
   const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(den)<1e-9)continue;
   const xmin=Math.max(0,Math.floor(Math.min(x0,x1,x2))),xmax=Math.min(width-1,Math.ceil(Math.max(x0,x1,x2)));
   const ymin=Math.max(0,Math.floor(Math.min(y0,y1,y2))),ymax=Math.min(height-1,Math.ceil(Math.max(y0,y1,y2)));
   if(xmin>xmax||ymin>ymax)continue;
   const bright=.69+.32*Math.max(0,vdot(normal,vnorm([-.65,1,.55])));
   const R=Math.round(clamp(col[0]*bright*255,0,255)),G=Math.round(clamp(col[1]*bright*255,0,255)),B=Math.round(clamp(col[2]*bright*255,0,255));
   const E0=y1-y2,F0=x2-x1,E1=y2-y0,F1=x0-x2;
   for(let y=ymin;y<=ymax;y++){
    const dy=y+.5-y2,base=y*width;
    let b0=(E0*(xmin+.5-x2)+F0*dy)/den,b1=(E1*(xmin+.5-x2)+F1*dy)/den;
    const inc0=E0/den,inc1=E1/den;
    for(let x=xmin;x<=xmax;x++,b0+=inc0,b1+=inc1){
     const b2=1-b0-b1;if(b0<-.0001||b1<-.0001||b2<-.0001)continue;
     const depth=b0*z0+b1*z1+b2*z2,idx=base+x;
     if(depth<=zbuffer[idx])continue;zbuffer[idx]=depth;
     const p=idx*4;pixels[p]=R;pixels[p+1]=G;pixels[p+2]=B;
    }
   }
  }
  ctx.putImageData(new ImageData(pixels,width,height),0,0);
 }

 down(e){
  if(this.drag||e.isPrimary===false||e.button!==0&&e.button!==1&&e.button!==2)return;this.canvas.focus({preventScroll:true});const r=this.canvas.getBoundingClientRect();
  this.drag={x:e.clientX,y:e.clientY,yaw:this.yaw,pitch:this.pitch,target:[...this.target],button:e.button,moved:false};this.canvas.setPointerCapture(e.pointerId);this.canvas.classList.add("dragging")
 }
 move(e){
  if(!this.drag||e.isPrimary===false)return;const d=this.drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(Math.hypot(dx,dy)>4)d.moved=true;
  if(d.button===2||e.shiftKey){const c=this.camera(),fac=this.dist*.0015;this.target=[d.target[0]-c.right[0]*dx*fac+c.up[0]*dy*fac,d.target[1]+c.up[1]*dy*fac,d.target[2]-c.right[2]*dx*fac+c.up[2]*dy*fac]}
  else{this.yaw=d.yaw-dx*.007;this.pitch=clamp(d.pitch+dy*.007,.12,1.53)}
  this.render();
 }
 up(e){if(!this.drag||e.isPrimary===false)return;const d=this.drag;this.drag=null;this.canvas.classList.remove("dragging");if(!d.moved&&d.button===0)this.pick(e)}
 pick(e){
  const r=this.canvas.getBoundingClientRect(),w=r.width,h=r.height;
  const nx=(2*(e.clientX-r.left)/w-1),ny=(1-2*(e.clientY-r.top)/h);
  const c=this.camera(),tan=Math.tan(.85/2);
  const dir=vnorm(c.forward.map((v,i)=>v+c.right[i]*nx*(w/h)*tan+c.up[i]*ny*tan));
  let winner=null,best=Infinity;
  for(const o of (this.app.data.settings.furniture?this.app.data.objects:[])){
   const ang=-o.rotation*Math.PI/180,C=Math.cos(ang),S=Math.sin(ang);
   const dx=c.eye[0]-o.x,dz=c.eye[2]-o.y;
   const origin=[dx*C-dz*S,c.eye[1],dx*S+dz*C];
   const ray=[dir[0]*C-dir[2]*S,dir[1],dir[0]*S+dir[2]*C];
   const lo=[-o.w/2,0,-o.d/2],hi=[o.w/2,o.h,o.d/2];let near=-Infinity,far=Infinity;
   for(let i=0;i<3;i++){
    if(Math.abs(ray[i])<1e-8){if(origin[i]<lo[i]||origin[i]>hi[i]){far=-Infinity;break}continue}
    const a=(lo[i]-origin[i])/ray[i],b=(hi[i]-origin[i])/ray[i];
    near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
   }
   if(far>=Math.max(near,0)&&Math.max(near,0)<best&&far>0){best=Math.max(near,0);winner={kind:"object",id:o.id}}
  }
  if(!winner&&Math.abs(dir[1])>1e-6){
   const t=-c.eye[1]/dir[1];if(t>0){const x=c.eye[0]+dir[0]*t,y=c.eye[2]+dir[2]*t;const room=this.app.data.rooms.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.d);if(room)winner={kind:"room",id:room.id}}
  }
  this.app.select(winner);
 }
}
