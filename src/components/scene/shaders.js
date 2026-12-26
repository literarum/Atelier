/** Шейдеры сцены. Рисунок материала считается по положению в мире, поэтому не требует текстур и развёртки. */
import { BRIGHTNESS_GLSL, MAX_LAMPS } from "./lighting.js";

export const SCENE_VERTEX = `#version 300 es
in vec3 aPosition;in vec3 aNormal;in vec3 aColor;in float aPattern;
uniform mat4 uVP;uniform mat4 uSunVP;
out vec3 vColor;out vec3 vNormal;out vec3 vWorld;out float vDepth;out vec3 vSun;flat out int vPattern;
void main(){gl_Position=uVP*vec4(aPosition,1.0);vColor=aColor;vNormal=aNormal;vWorld=aPosition;vDepth=gl_Position.w;
vPattern=int(aPattern+0.5);vSun=(uSunVP*vec4(aPosition+aNormal*0.02,1.0)).xyz*0.5+0.5;}`;

export const SHADOW_VERTEX = `#version 300 es
in vec3 aPosition;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aPosition,1.0);}`;
export const SHADOW_FRAGMENT = `#version 300 es
precision highp float;void main(){}`;

/** Номера рисунков — из data/materials.js. */
const PATTERNS = `
float hash(vec2 p){p=fract(p*vec2(0.1031,0.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
/* Доля шва в пикселе: издалека шов растворяется, а не рябит. */
float seam(float v,float size,float width){float d=abs(fract(v/size+0.5)-0.5)*size;float w=max(fwidth(v),0.0005);
return (1.0-smoothstep(width*0.5,width*0.5+w,d))*clamp(width/w,0.0,1.0);}
float grid(vec2 p,vec2 size,float width){return max(seam(p.x,size.x,width),seam(p.y,size.y,width));}
float tint(vec2 cell,float amount){return 1.0+(hash(cell)-0.5)*amount;}
vec3 material(int id,vec3 c,vec3 world,vec3 n){
if(id==0)return c;
vec2 p=abs(n.y)>0.5?world.xz:vec2(dot(world.xz,vec2(-n.z,n.x)),world.y);
if(id==1){float row=floor(p.y/0.2);float x=p.x+mod(row,3.0)*0.4333;float s=max(seam(p.y,0.2,0.003),seam(x,1.3,0.003));
float grain=sin(p.y*260.0+sin(x*3.0+row)*3.0)*0.012;return c*(tint(vec2(row,floor(x/1.3)),0.14)+grain*(1.0-clamp(fwidth(p.y)*60.0,0.0,1.0)))*(1.0-0.3*s);}
if(id==2){float col=floor(p.x/0.35355);float side=mod(col,2.0)<0.5?1.0:-1.0;float v=p.y+side*(p.x-(col+0.5)*0.35355);
float s=max(seam(v,0.14142,0.003),seam(p.x,0.35355,0.003));return c*tint(vec2(col,floor(v/0.14142)),0.2)*(1.0-0.3*s);}
if(id==3)return c*tint(floor(p/0.3),0.05)*(1.0-0.22*grid(p,vec2(0.3),0.005));
if(id==4)return c*tint(floor(p/0.6),0.06)*(1.0-0.22*grid(p,vec2(0.6),0.004));
if(id==5){float near=1.0-clamp(max(fwidth(p.x),fwidth(p.y))*60.0,0.0,1.0);return c*(1.0+(hash(floor(p*120.0))-0.5)*0.16*near);}
if(id==6)return c*(1.0-0.05*smoothstep(0.4,0.6,abs(fract(p.x/0.18)*2.0-1.0)));
if(id==7)return c*tint(floor(p/vec2(0.3,0.2)),0.04)*(1.0-0.2*grid(p,vec2(0.3,0.2),0.004));
if(id==8){float row=floor(p.y/0.075);float x=p.x+mod(row,2.0)*0.13;float s=max(seam(p.y,0.075,0.012),seam(x,0.26,0.012));
return mix(c*tint(vec2(row,floor(x/0.26)),0.24),vec3(0.82,0.8,0.77),s*0.8);}
if(id==9)return c*tint(vec2(floor(p.x/0.06),1.0),0.1)*(1.0-0.45*seam(p.x,0.06,0.014));
return c;}`;

export const SCENE_FRAGMENT = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vColor;in vec3 vNormal;in vec3 vWorld;in float vDepth;in vec3 vSun;flat in int vPattern;
uniform float uHaze;uniform float uAlpha;uniform float uStudio;uniform vec3 uBackground;
uniform vec3 uAmbient;uniform vec3 uSunColor;uniform vec3 uSunDirection;uniform sampler2DShadow uShadow;
uniform int uLampCount;uniform vec3 uLamp[${MAX_LAMPS}];uniform vec4 uLampRoom[${MAX_LAMPS}];
out vec4 outColor;
${BRIGHTNESS_GLSL}
${PATTERNS}
float sunlight(vec3 n){float facing=dot(n,uSunDirection);if(facing<=0.0||uSunColor.r<=0.0)return 0.0;
if(any(lessThan(vSun,vec3(0.0)))||any(greaterThan(vSun,vec3(1.0))))return facing;
float total=0.0;vec2 texel=1.0/vec2(textureSize(uShadow,0));
for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)total+=texture(uShadow,vec3(vSun.xy+vec2(x,y)*texel,vSun.z-0.0008));
return facing*total/9.0;}
void main(){vec3 n=normalize(vNormal);vec3 c=material(vPattern,vColor,vWorld,n);
vec3 light=vec3(brightness(n));
if(uStudio<0.5){light=uAmbient*(0.72+0.28*(n.y*0.5+0.5)+0.1*abs(n.x))+uSunColor*sunlight(n)*1.25;
for(int i=0;i<uLampCount;i++){vec4 r=uLampRoom[i];if(vWorld.x<r.x||vWorld.z<r.y||vWorld.x>r.z||vWorld.z>r.w)continue;
vec3 d=uLamp[i]-vWorld;float q=dot(d,d);light+=vec3(1.0,0.86,0.66)*(0.25+0.75*max(0.0,dot(n,d/sqrt(q+0.001))))*0.95/(1.0+0.55*q);}}
c*=light;
outColor=vec4(mix(c,uBackground,clamp((vDepth/uHaze-1.2)*0.6,0.0,0.4)),uAlpha);}`;
