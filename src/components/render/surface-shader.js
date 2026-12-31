/**
 * Шейдеры, которые рисуют материалы. Всё считается в метрах: поры, швы и нити получаются настоящего размера.
 * Первый проход даёт цвет, шероховатость и высоту, второй переводит высоту в нормали и затенение швов.
 */
const NOISE = /* glsl */ `
uniform vec2 S; uniform float px; uniform float seed;
bool wrapNoise = true;
uint h1(uvec2 v){ v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; return v.x ^ (v.y >> 16u); }
float hash(vec2 c){ ivec2 i = ivec2(floor(c + 0.5)) + ivec2(int(seed) * 131, int(seed) * 57); return float(h1(uvec2(i + 1048576)) & 0xffffffu) / 16777215.0; }
vec3 hash3(vec2 c){ return vec3(hash(c), hash(c + vec2(4099., 17.)), hash(c + vec2(31., 8209.))); }
/** Частота подгоняется под размер текстуры: так край сходится с краем без шва. */
vec2 fq(vec2 f){ f = min(f, vec2(0.5 / px)); return wrapNoise ? max(vec2(1.), floor(f * S + .5)) / S : f; }
vec2 wrapCell(vec2 i, vec2 f){ return wrapNoise ? mod(i, floor(f * S + .5)) : i; }
float vn(vec2 p, vec2 f){
  f = fq(f); vec2 x = p * f; vec2 i = floor(x); vec2 t = x - i; t = t * t * t * (t * (t * 6. - 15.) + 10.);
  return mix(mix(hash(wrapCell(i, f)), hash(wrapCell(i + vec2(1., 0.), f)), t.x), mix(hash(wrapCell(i + vec2(0., 1.), f)), hash(wrapCell(i + 1., f)), t.x), t.y);
}
float fbm(vec2 p, vec2 f, int n){ float a = .5, s = 0., w = 0.; for (int k = 0; k < n; k++) { s += a * vn(p + float(k) * vec2(.37, .73) * (wrapNoise ? 0. : 1.), f);
  w += a; a *= .5; f *= 2.; } return s / w; }
/** Ячейки Вороного: расстояние до ближайшей точки, до второй и случайное число ячейки. */
vec4 cells(vec2 p, vec2 f, float jitter){
  f = fq(f); vec2 x = p * f; vec2 n = floor(x); vec2 t = x - n; float a = 9., b = 9.; vec2 id = vec2(0.);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); vec2 c = wrapCell(n + g, f); vec2 o = .5 + jitter * (hash3(c).xy - .5); float d = length(g + o - t);
    if (d < a) { b = a; a = d; id = c; } else if (d < b) b = d;
  }
  return vec4(a, b, hash(id + 77.), hash(id + 991.));
}
float edge(float d, float w){ return smoothstep(0., w, d); }
`;

/** Каждая функция заполняет C — цвет, H — высоту в метрах, R — поправку шероховатости. */
const RECIPES = {
  flat: `void surface(vec2 p, vec2 z, vec3 q){ C = A; }`,
  paint: `void surface(vec2 p, vec2 z, vec3 q){ C = A * (.996 + .008 * fbm(p, vec2(1.), 2)); H = .000006 * fbm(p, vec2(220.), 2); R = .02 * (vn(p, vec2(3.)) - .5); }`,
  wood: `
uniform float rings, knots, brushed, wide;
void surface(vec2 p, vec2 z, vec3 q){
  vec2 u = p;
  float kn = 0., halo = 0.;
  if (knots > 0.) { vec2 g = vec2(1.6, 5.); vec4 c = cells(u, g, .8); float on = step(1. - .16 * knots, c.z); kn = on * smoothstep(.16, .05, c.x); halo = on * exp(-c.x * c.x * 26.); }
  float flow = (fbm(u, vec2(1.3, 5.), 3) - .5) * .05 + (vn(u, vec2(.7, 2.2)) - .5) * .06;
  float y = u.y + flow + halo * .028 * sign(q.y - .5);
  float centre = (q.x - .5) * z.y * 1.4;
  float arch = wrapNoise ? (fbm(u, vec2(.8, 1.6), 2) - .5) * 1.5 : (u.x - (q.y - .5) * z.x) * .055;
  float dist = wrapNoise ? y * 1. + arch * .16 : sqrt(pow(y - centre, 2.) + arch * arch * .55 + 1e-6);
  float freq = mix(34., 78., q.z * q.z) / max(wide, .4);
  float ring = wrapNoise ? fbm(vec2(u.x, u.y + flow * 2.4), vec2(.55, 22. / max(wide, .4)), 3) * 4.4 : dist * freq + (vn(u, vec2(.8, 13.)) - .5) * 1.9 + (vn(u, vec2(2.5, 70.)) - .5) * .6;
  float saw = fract(ring); float late = smoothstep(.12, .82, saw) * (1. - smoothstep(.9, 1., saw));
  float fibre = vn(u, vec2(9., 520.)); float fine = vn(u, vec2(26., 900.));
  float keen = clamp(.0011 / px, .15, 1.); float pore = smoothstep(.62, .8, vn(u + 3.1, vec2(7., 640.)) * .7 + .3 * vn(u + 1.7, vec2(30., 640.))) * mix(.35, 1., 1. - late) * keen;
  float cloud = fbm(u, vec2(1.6, 9.), 3);
  float m = rings * (late * mix(.34, .6, q.x) + .22 * (fibre - .5)) + (cloud - .5) * .5 + (fine - .5) * .16;
  C = mix(A, B, clamp(m + .1, 0., 1.));
  C *= 1. - .3 * pore * rings;
  C = mix(C, B * .38, kn); C = mix(C, B * .8, halo * .4 * knots);
  C *= mix(.87, 1.1, fract(q.z * 3.7 + q.y));
  C = mix(C, C * mix(vec3(1.06, .99, .9), vec3(.97, 1., 1.02), q.x), .6);
  H = -.00016 * pore * (.6 + brushed) - .00009 * brushed * (1. - late) - .00005 * brushed * fibre;
  R = .1 * (pore - .3) + .07 * (fine - .5) - .05 * late;
}`,
  marble: `
uniform float veins, veinScale;
float vein(vec2 p, float f, float w, float sharp){
  vec2 d = vec2(fbm(p + .7, vec2(f * .9), 4), fbm(p + 1.9, vec2(f * .9), 4)) - .5;
  vec2 at = p + d * w / f, wave = vec2(f * .8, f * 1.25);
  float n = fbm(at, wave, 5), e = .06 / f;
  // Где шум почти плоский, прожилка расплылась бы пятном: там она сужается до обычной ширины.
  float slope = length(vec2(fbm(at + vec2(e, 0.), wave, 3), fbm(at + vec2(0., e), wave, 3)) - fbm(at, wave, 3)) / .06;
  return pow(1. - min(1., abs(2. * n - 1.) * clamp(.75 / max(slope, .02), 1., 9.)), sharp);
}
void surface(vec2 p, vec2 z, vec3 q){
  float s = veinScale * 1.7; vec2 r = p; float t = .55 + q.x * .25;
  if (!wrapNoise) r = mat2(cos(t), -sin(t), sin(t), cos(t)) * p; else r = p;
  float cloud = fbm(r, vec2(1.4 * s), 5);
  float big = vein(r, s, 1.5, 16.) * smoothstep(.35, .7, fbm(r + 2.3, vec2(s * .7), 2));
  float mid = vein(r + 4.4, s * 2.3, 1.2, 22.) * smoothstep(.4, .75, fbm(r + 5.1, vec2(s * 1.2), 2));
  float thin = vein(r + 9.2, s * 4.6, 1., 34.);
  float halo = vein(r, s, 1.5, 5.) * .22;
  float k = veins * clamp(big * .9 + mid * .5 + thin * .22 + halo, 0., 1.);
  C = mix(A * (.94 + .12 * cloud), B, clamp(k, 0., .95));
  C = mix(C, mix(A, B, .35), veins * .32 * smoothstep(.52, .78, cloud));
  R = .04 * k;
}`,
  granite: `
uniform vec3 T; uniform float coarse, fine;
void surface(vec2 p, vec2 z, vec3 q){
  float f = mix(mix(420., 230., coarse), 700., fine);
  vec4 a = cells(p, vec2(f), 1.), b = cells(p + .013, vec2(f * .45), 1.), c = cells(p + .031, vec2(f * 1.7), 1.);
  C = A * (.9 + .2 * a.w);
  C = mix(C, B, (coarse > 0. ? .92 : .55) * step(.7, b.z) * smoothstep(.5, .3, b.x));
  C = mix(C, T, .8 * step(.74, a.z) * smoothstep(.55, .25, a.x));
  C = mix(C, B, .5 * step(.86, c.z));
  C *= .97 + .06 * fbm(p, vec2(6.), 3); R = .05 * (a.w - .5);
}`,
  terrazzo: `
uniform vec3 T;
void surface(vec2 p, vec2 z, vec3 q){
  C = A * (.96 + .08 * fbm(p, vec2(60.), 3)); C = mix(C, A * .86, .5 * step(.8, vn(p, vec2(500.))));
  for (int k = 0; k < 3; k++) {
    float f = k == 0 ? 34. : k == 1 ? 68. : 150.; vec2 o = p + float(k) * .137; o += (vec2(vn(o, vec2(f * 1.6)), vn(o + .5, vec2(f * 1.6))) - .5) * .5 / f;
    vec4 c = cells(o, vec2(f), .95); float chip = smoothstep(.04, .08, c.y - c.x - .16 - .2 * c.w) * step(.34, c.z);
    vec3 tone = c.w < .42 ? B : c.w < .74 ? T : mix(A * .62, B, .3); C = mix(C, tone * (.88 + .24 * vn(o, vec2(240.))), chip); R -= .04 * chip;
  }
}`,
  travertine: `
void surface(vec2 p, vec2 z, vec3 q){
  float w = (fbm(p, vec2(2., 5.), 3) - .5) * .05; vec2 u = vec2(p.x, p.y + w);
  float band = fbm(u, vec2(1.2, 26.), 4); float band2 = fbm(u, vec2(2.5, 90.), 2);
  C = mix(A, B, .46 * smoothstep(.3, .78, band + (band2 - .5) * .22)); C *= .95 + .1 * fbm(p, vec2(14.), 3);
  float hole = smoothstep(.7, .8, fbm(u, vec2(70., 190.), 2)) * smoothstep(.45, .62, band);
  C = mix(C, B * .68, hole * .55); H = -.0011 * hole; R = .3 * hole + .08 * (band2 - .5);
}`,
  slate: `
void surface(vec2 p, vec2 z, vec3 q){
  float n = fbm(p, vec2(5., 9.), 5); float t = floor(n * 9.) / 9.; float e = smoothstep(.0, .25, fract(n * 9.));
  float g = fbm(p + 1.3, vec2(24., 40.), 3); C = mix(B, A, clamp(n * 1.3 - .1 + (g - .5) * .4, 0., 1.)); C *= mix(.82, 1.08, q.z);
  H = .0034 * (t + e / 9.) + .0007 * g; R = .16 * (g - .5);
}`,
  concrete: `
uniform float trowel, pits, holes, soft;
void surface(vec2 p, vec2 z, vec3 q){
  vec2 d = vec2(fbm(p, vec2(1.7), 4), fbm(p + .81, vec2(1.7), 4)) - .5;
  float cloud = fbm(p + d * .35, vec2(1.9), 5); float stroke = fbm(p + d * .6, vec2(3., 11.), 4); float stroke2 = fbm(p + d.yx * .6 + .4, vec2(12., 3.), 4);
  float grain = vn(p, vec2(420.)); float m = (cloud - .5) * 1.5 + trowel * ((max(stroke, stroke2) - .55) * 1.1);
  C = mix(A, B, clamp(.35 + m * mix(.62, .42, soft), 0., 1.)); C *= mix(.965, 1.03, grain) * mix(.97, 1.03, q.z);
  vec4 c = cells(p, vec2(46.), 1.); float pit = pits * step(.9, c.z) * smoothstep(.2, .1, c.x);
  C *= 1. - .35 * pit; H = -.0011 * pit + .00018 * trowel * stroke + .00006 * grain; R = trowel * .2 * (stroke2 - .5) + .1 * (cloud - .5) + .06 * (grain - .5);
  if (holes > 0.) { vec2 k = abs(p) - z * vec2(.36, .3); float a = length(k); C *= mix(.35, 1., smoothstep(.0105, .013, a)); H -= .008 * smoothstep(.0135, .011, a); }
}`,
  glaze: `
uniform float wave, vary;
void surface(vec2 p, vec2 z, vec3 q){
  float n = fbm(p, vec2(9.), 3); float m = vn(p + 3., vec2(40.));
  C = A * (1. + vary * (q.z - .5) * 1.7) * (.985 + .03 * n); C = mix(C, B, .0); C *= mix(1., .93 + .14 * n, clamp(wave, 0., 1.));
  H = wave * .0011 * fbm(p + q.xy, vec2(16.), 2) + .00001 * m; if (wave > 1.) { vec4 c = cells(p, vec2(60.), 1.);
    C = mix(C, B * .55, .5 * step(.94, c.z) * smoothstep(.2, .1, c.x)); H += (q.x - .5) * p.x * .012 + (q.y - .5) * p.y * .012; }
  R = .04 * (m - .5);
}`,
  chess: `void surface(vec2 p, vec2 z, vec3 q){ bool k = mod(cell.x + cell.y, 2.) > .5; C = (k ? B : A) * (.95 + .1 * fbm(p + q.xy, vec2(9.), 4)); R = .05 * (vn(p, vec2(60.)) - .5); }`,
  brick: `
uniform float vary;
void surface(vec2 p, vec2 z, vec3 q){
  float n = fbm(p, vec2(22., 30.), 4); float g = vn(p, vec2(330.)); C = mix(A, B, clamp((n - .4) * 1.2 + vary * 1.3 * (q.z - .4), 0., 1.));
  float burnt = step(.82, q.x) * vary; C = mix(C, B * .62, burnt * smoothstep(.3, .75, n)); C *= .86 + .28 * g;
  vec4 c = cells(p, vec2(70.), 1.); float pit = step(.86, c.z) * smoothstep(.26, .12, c.x); C *= 1. - .3 * pit;
  H = .0016 * n + .0005 * g - .0015 * pit + .002 * (q.y - .5); R = .08 * (g - .5);
}`,
  bark: `
void surface(vec2 p, vec2 z, vec3 q){
  float a = 0.; vec2 d = vec2(fbm(p, vec2(16.), 2), fbm(p + .6, vec2(16.), 2)) - .5;
  float n = vn(p + d * .012, vec2(150., 26.)); float m = vn(p + d * .02 + .3, vec2(120., 20.)); a = smoothstep(.66, .78, n) + .7 * smoothstep(.7, .82, m);
  float g = vn(p, vec2(420.)); C = A * (1. - .2 * clamp(a, 0., 1.)) * (.95 + .1 * g); H = -.0017 * clamp(a, 0., 1.) + .0005 * g; R = 0.;
}`,
  motif: `
uniform float motif;
float shape(vec2 u, int k){
  vec2 a = abs(u); float r = length(u); float t = atan(u.y, u.x);
  if (k == 0) return max(step(r, .2 + .13 * cos(8. * t)), step(.44, r) * step(r, .49)) + step(length(a - .5), .16);
  if (k == 1) { float f = .3 + .17 * cos(4. * t); return step(r, f) - step(r, .09) + step(length(a - .5), .2) - step(length(a - .5), .11); }
  if (k == 2) return max(step(max(a.x, a.y), .42) * step(.33, max(a.x, a.y)), step(a.x + a.y, .3)) + step(1.62, (a.x + a.y) * 2.) ;
  if (k == 3) return step(abs(length(a - .5) - .5), .035) + step(abs(length(a - .5) - .34), .02) + step(r, .06);
  if (k == 4) return step(a.x + a.y, .5) - step(a.x + a.y, .36) + step(a.x + a.y, .2);
  return step(abs(a.x - a.y), .06) + step(r, .16);
}
void surface(vec2 p, vec2 z, vec3 q){
  vec2 u = p / z; int k = int(motif); if (k == 5) k = int(floor(q.x * 4.999)); float s = 0.;
  for (int i = 0; i < 4; i++) s += clamp(shape(u + (vec2(float(i & 1), float(i >> 1)) - .5) * px / z.x * .7, k), 0., 1.) * .25;
  vec3 ink = int(motif) == 5 ? mix(B, mix(B, A, .45), step(.55, q.y)) : B; float n = fbm(p + q.xy, vec2(30.), 4); C = mix(A, ink, s * (.88 + .12 * n)) * (.93 + .12 * n);
    R = .08 * (n - .5); H = .00004 * n;
}`,
  weave: `
uniform float weave, yarn;
void surface(vec2 p, vec2 z, vec3 q){
  int k = int(weave); float y = max(yarn, px * 3.2); vec2 f = floor(S / y / 4. + .5) * 4. / S; vec2 u = p * f;
  if (k == 0) u += (vec2(vn(p, vec2(12., 160.)), vn(p + .4, vec2(160., 12.))) - .5) * .5;
  float two = k == 1 ? 2. : 1.; vec2 i = floor(u / two); vec2 t = fract(u) - .5;
  bool over = k == 2 || k == 4 ? mod(floor(u.x) + floor(u.y), 4.) < 2. : mod(i.x + i.y, 2.) < .5;
  if (k == 3) over = mod(floor(u.x), 2.) < .5;
  vec2 w = over ? t : t.yx; float along = over ? u.y : u.x; float round_ = sqrt(max(0., 1. - 3.4 * w.x * w.x)); float lift = .55 + .45 * cos((w.y) * 3.1416 / two);
  vec2 yarnId = over ? vec2(floor(u.x), 7.) : vec2(floor(u.y), 1013.); float tone = hash(mod(yarnId, vec2(f.x * S.x, 9999.)));
  float ply = .5 + .5 * sin((along * 7. + w.x * 9.)); float fuzz = vn(p, vec2(900.));
  C = mix(B, A, clamp(.25 + .75 * round_ * lift, 0., 1.)); C = mix(C, over ? A * 1.04 : mix(A, B, .4), .35); C *= .9 + .13 * tone + .07 * ply + .08 * (fuzz - .5);
  C *= .96 + .08 * fbm(p, vec2(9.), 2); H = y * .32 * round_ * lift; R = .04 * fuzz; if (k == 4) R = -.1 * round_;
}`,
  velvet: `
uniform float fine;
void surface(vec2 p, vec2 z, vec3 q){
  vec2 d = vec2(fbm(p, vec2(5.), 3), fbm(p + .3, vec2(5.), 3)) - .5; float nap = fbm(p + d * .1, vec2(9., 4.), 4); float hair = vn(p + d * .01, vec2(900., 300.));
  C = mix(B, A, clamp(.45 + (nap - .5) * mix(1.5, .7, fine) + (hair - .5) * .35, 0., 1.)); H = .00014 * hair + .0003 * nap; R = .1 * (nap - .5);
}`,
  boucle: `
void surface(vec2 p, vec2 z, vec3 q){
  float h = 0.; float tone = 0.;
  for (int k = 0; k < 2; k++) { vec2 o = p + float(k) * .0171; o += (vec2(vn(o, vec2(90.)), vn(o + .2, vec2(90.))) - .5) * .008;
    vec4 c = cells(o, vec2(k == 0 ? 130. : 210.), 1.); float loop = smoothstep(.62, .3, abs(c.x - .26) * 2.6); float top = loop * (.7 + .3 * c.z); if (top > h) { h = top;
    tone = c.w; } }
  C = mix(B * .8, A * (.92 + .16 * tone), clamp(h * 1.15, 0., 1.)); C *= .94 + .1 * vn(p, vec2(900.)); H = .0024 * h; R = 0.;
}`,
  leather: `
void surface(vec2 p, vec2 z, vec3 q){
  vec2 o = p + (vec2(vn(p, vec2(60.)), vn(p + .1, vec2(60.))) - .5) * .004; vec4 c = cells(o, vec2(330.), .95), d = cells(o + .02, vec2(150.), .9);
  float crease = 1. - edge(c.y - c.x, .22); float big = 1. - edge(d.y - d.x, .12); float n = fbm(p, vec2(5.), 4);
  C = mix(A, B, clamp(crease * .5 + big * .3 + (n - .4) * .5, 0., 1.)); H = -.00016 * crease - .00016 * big + .0002 * n; R = .12 * crease - .1 * (n - .5);
}`,
  carpet: `
uniform float pile;
void surface(vec2 p, vec2 z, vec3 q){
  float f = mix(240., 330., pile); vec4 c = cells(p, vec2(f), .7); float tuft = 1. - smoothstep(.1, .72, c.x); float n = fbm(p, vec2(8.), 3); float hair = vn(p, vec2(900.));
  C = mix(B * .72, A, clamp(tuft * .9 + (c.z - .5) * .5 + (n - .5) * .5 * pile, 0., 1.)); C *= .9 + .18 * hair; H = .003 * tuft * (.6 + .4 * c.w) + .0014 * pile * n; R = 0.;
}`,
  wallpaper: `
uniform float motif;
float leafy(vec2 u){ float a = .7; u = mat2(cos(a), -sin(a), sin(a), cos(a)) * u; u.y /= .42 * (1. - u.x * u.x * 2.4); float d = length(u) - .46;
  return smoothstep(.02, .0, d) * (1. - smoothstep(.02, .0, abs(u.y) - .02) * .8); }
void surface(vec2 p, vec2 z, vec3 q){
  float s = 0.; int k = int(motif); vec2 n8 = floor(S * 8. + .5) / S; float g = vn(p, vec2(700.));
  if (k == 1) { float a = vn(p, vec2(26., 620.)), b = vn(p + .3, vec2(620., 26.)); s = .55 * (a * .5 + b * .5); }
  if (k == 2) { float u = fract(p.x * floor(S.x * 13. + .5) / S.x); s = smoothstep(.0, .02, u) * smoothstep(.5, .48, u); s = max(s * .8, step(.72, u) * step(u, .75)); }
  if (k == 3) { vec2 u = p * n8; vec2 c = fract(u) - .5; float a = abs(c.x) + abs(c.y); s = smoothstep(.03, .015, abs(a - .5)) + smoothstep(.03, .015, abs(a - .28)); }
  if (k == 4) { vec2 u = p * n8; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = floor(u) + vec2(float(i), float(j));
    vec3 r = hash3(mod(c, floor(S * 8. + .5))); vec2 v = u - c - .5 - (r.xy - .5) * .5; float a = r.z * 6.28; v = mat2(cos(a), -sin(a), sin(a), cos(a)) * v;
    s = max(s, leafy(v * .95) * (.55 + .45 * r.x)); } }
  if (k == 5) { vec2 m = floor(S * vec2(4.7, 3.) + .5) / S; vec2 u = p * m; float row = mod(floor(u.y), 2.); u.x += row * .5; vec2 c = fract(u) - .5;
    float r = length(c * vec2(1., 1.25)); float t = atan(c.x, c.y);
    float petal = .3 + .1 * cos(t * 6.) + .05 * cos(t * 12.);
      s = smoothstep(.015, 0., r - petal) - smoothstep(.015, 0., r - petal * .72) + smoothstep(.015, 0., r - petal * .45);
      s += smoothstep(.02, .0, abs(abs(c.x) + abs(c.y) * .8 - .47 - .02 * cos(c.y * 40.)) - .008); }
  if (k == 6) { vec2 m = floor(S * 16. + .5) / S; vec2 u = p * m; u.x += .5 * mod(floor(u.y), 2.); s = smoothstep(.2, .17, length(fract(u) - .5)); }
  if (k == 7) { vec2 u = fract(p * floor(S * 9. + .5) / S); s = .5 * step(u.x, .32) + .5 * step(u.y, .32); s = max(s, .9 * max(step(abs(u.x - .66), .012), step(abs(u.y - .66), .012))); }
  s = clamp(s, 0., 1.); C = mix(A, B, s * .85) * (.97 + .05 * g); H = .00012 * g + .00014 * s; R = -.12 * s;
}`,
  cork: `
void surface(vec2 p, vec2 z, vec3 q){ vec4 c = cells(p, vec2(170.), 1.), d = cells(p + .2, vec2(70.), 1.); C = mix(A, B, .5 * step(.75, c.z) + .35 * step(.8, d.z));
  C *= .84 + .3 * c.w; float e = 1. - edge(c.y - c.x, .12); C *= 1. - .22 * e; H = -.0003 * e + .0003 * c.w; R = 0.; }`,
  metal: `
void surface(vec2 p, vec2 z, vec3 q){ float a = vn(p, vec2(2.5, 210.)), b = vn(p + .3, vec2(9., 130.)); float n = fbm(p, vec2(6.), 3); float m = (a * .6 + b * .4 - .5);
  C = A * (.996 + .014 * m); H = .000003 * m; R = clamp(roughBase * .4, 0., .1) * m + .02 * (n - .5); }`,
};

/** Раскладки: по точке пола находят плитку, её середину, случайное число и расстояние до шва. */
const LAYOUTS = {
  none: `void place(vec2 p){ local = p; size = S; rnd = vec3(.5); border = 1.; cell = vec2(0.); }`,
  grid: `void place(vec2 p){ rect(p, vec2(0.)); }`,
  brick2: `void place(vec2 p){ float r = floor(p.y / tile.y); rect(p, vec2(mod(r, 2.) * .5 * tile.x, 0.)); }`,
  brick3: `void place(vec2 p){ float r = floor(p.y / tile.y); rect(p, vec2(mod(r, 3.) / 3. * tile.x, 0.)); }`,
  random: `void place(vec2 p){ float r = mod(floor(p.y / tile.y), floor(S.y / tile.y + .5)); rect(p, vec2(hash(vec2(r, 5.)) * tile.x, 0.)); }`,
  plank: `void place(vec2 p){ float r = mod(floor(p.y / tile.y), floor(S.y / tile.y + .5)); rect(p, vec2((fract(r * .381966) * .8 + hash(vec2(r, 5.)) * .2) * tile.x, 0.)); }`,
  strip: `void place(vec2 p){ float r = floor(p.y / tile.y); float n = mod(r, floor(S.y / tile.y + .5)); rnd = hash3(vec2(n, 3.)); cell = vec2(0., r);
    size = vec2(S.x, tile.y); local = vec2(p.x + rnd.x * 9., p.y - (r + .5) * tile.y); border = .5 * tile.y - abs(local.y); }`,
  herring: `
void place(vec2 p){
  float w = tile.y, k = floor(tile.x / tile.y + .5); vec2 c = floor(p / w); vec2 f = p / w - c; float s = mod(c.x - c.y, 2. * k); vec2 n = floor(S / w + .5);
  if (s < k) { vec2 o = vec2(c.x - s, c.y); local = vec2(s + f.x - .5 * k, f.y - .5) * w; cell = mod(o, n); }
  else { float t = 2. * k - 1. - s; vec2 o = vec2(c.x, c.y - t); local = vec2(t + f.y - .5 * k, f.x - .5) * w; cell = mod(o, n) + vec2(9000., 0.); }
  size = vec2(k * w, w); rnd = hash3(cell); vec2 e = .5 * size - abs(local); border = min(e.x, e.y);
}`,
  chevron: `
void place(vec2 p){
  float cw = tile.x * .70710678, rh = tile.y * 1.41421356; float col = floor(p.x / cw); float sg = mod(col, 2.) < .5 ? 1. : -1.; float u = p.x - (col + .5) * cw;
    float v = p.y - sg * u; float r = floor(v / rh);
  float y = (v - (r + .5) * rh) * .70710678; local = vec2(u * 1.41421356 + sg * y, y); size = tile;
    cell = vec2(mod(col, floor(S.x / cw + .5)), mod(r, floor(S.y / rh + .5))); rnd = hash3(cell); border = min(.5 * tile.y - abs(y), .5 * cw - abs(u));
}`,
  basket: `
void place(vec2 p){
  float k = floor(tile.x / tile.y + .5); vec2 b = floor(p / tile.x); vec2 f = p - (b + .5) * tile.x; bool flip = mod(b.x + b.y, 2.) > .5; if (flip) f = f.yx;
    float r = floor((f.y + .5 * tile.x) / tile.x * k);
  local = vec2(f.x, f.y + .5 * tile.x - (r + .5) * tile.x / k); size = vec2(tile.x, tile.x / k); vec2 n = floor(S / tile.x + .5);
    cell = mod(b, n) * vec2(64., 1.) + vec2(r, 0.); rnd = hash3(cell); vec2 e = .5 * size - abs(local); border = min(e.x, e.y);
}`,
  hex: `
void place(vec2 p){
  vec2 g = vec2(tile.x, tile.y * 1.5); vec2 a = mod(p, g) - g * .5, b = mod(p - g * .5, g) - g * .5; bool first = dot(a, a) < dot(b, b); local = first ? a : b;
  cell = floor((p - local) / g * 2. + .5); cell = mod(cell, floor(S / g + .5) * 2.); size = tile; rnd = hash3(cell); vec2 q = abs(local); border = .5 * tile.x - max(q.x, q.x * .5 + q.y * .8660254);
}`,
  penny: `
void place(vec2 p){
  vec2 g = vec2(tile.x, tile.x * 1.7320508); vec2 a = mod(p, g) - g * .5, b = mod(p - g * .5, g) - g * .5; local = dot(a, a) < dot(b, b) ? a : b;
    cell = mod(floor((p - local) / g * 2. + .5), floor(S / g + .5) * 2.);
  size = tile; rnd = hash3(cell); border = .5 * tile.x - length(local);
}`,
  scale: `
void place(vec2 p){
  float w = tile.x, h = w * .5; vec2 best = vec2(0.); border = -1.; cell = vec2(0.); float row = floor(p.y / h);
  for (int k = 1; k >= -1; k--) { float r = row + float(k); float sh = mod(r, 2.) * .5 * w; float c = floor((p.x - sh) / w); vec2 o = vec2((c + .5) * w + sh, r * h);
    float d = .5 * w - length(p - o); if (d > 0. && p.y >= o.y - .001 * w * 0. - h * 1.01) { border = d; best = p - o;
    cell = vec2(mod(c, floor(S.x / w + .5)), mod(r, floor(S.y / h + .5))); break; } }
  local = best; size = tile; rnd = hash3(cell);
}`,
  pebble: `void place(vec2 p){ vec4 c = cells(p, 1. / tile, .75); local = p; size = tile; rnd = vec3(c.z, c.w, fract(c.z * 7.3)); cell = floor(rnd.xy * 999.); border = (c.y - c.x) * .5 * tile.x; }`,
};

const RELIEFS = {
  none: `void relief(vec2 p){}`,
  slat: `void relief(vec2 p){ float n = floor(S.y / pitch + .5) / S.y; float t = abs(fract(p.y * n) - .5) * 2.; float gap = smoothstep(.62, .68, t);
    H += depth * (1. - gap) - depth * .12 * smoothstep(.5, .62, t); C *= 1. - .82 * gap; R += .2 * gap; }`,
  flute: `void relief(vec2 p){ float n = floor(S.y / pitch + .5) / S.y; float t = fract(p.y * n) - .5; H += depth * sqrt(max(0., 1. - 3.6 * t * t)); }`,
  wave: `void relief(vec2 p){ float n = floor(S.y / pitch + .5) / S.y; float m = floor(S.x * 1.5 + .5) / S.x; H += depth * (.5 + .5 * sin(6.2831853 * (p.y * n + .35 * sin(6.2831853 * p.x * m)))); }`,
  ledge: `void relief(vec2 p){ H += .02 * rnd.y; }`,
};

/** Код первого прохода под конкретный материал. */
export const paintShader = ({ recipe, lay = "none", relief = "none" }) => /* glsl */ `
precision highp float; precision highp int;
in vec2 vUv; layout(location = 0) out vec4 outColor; layout(location = 1) out vec4 outHeight;
uniform vec3 A, B, G; uniform vec2 tile; uniform float joint, bevel, roughBase, pitch, depth;
${NOISE}
vec2 local, size, cell; vec3 rnd; float border; vec3 C; float H = 0., R = 0.;
void rect(vec2 p, vec2 shift){ vec2 q = p + shift; vec2 i = floor(q / tile); local = q - (i + .5) * tile; size = tile; cell = mod(i, floor(S / tile + .5));
  rnd = hash3(cell); vec2 e = .5 * tile - abs(local); border = min(e.x, e.y); }
${LAYOUTS[lay]}
${RECIPES[recipe]}
${RELIEFS[relief]}
void main(){
  vec2 p = vUv * S; place(p); wrapNoise = ${lay === "none" || lay === "strip" ? "true" : "false"};
  C = A; ${lay === "none" ? "surface(p, size, rnd);" : "surface(local + (rnd.xy - .5) * vec2(17., 13.) * WANDER, size, rnd);"}
  relief(p);
  float seam = 0.;
  if (joint > 0.) {
    float aa = max(px * .75, .0002); seam = 1. - smoothstep(-aa, aa, border - .5 * joint);
    float round_ = bevel > 0. ? smoothstep(0., 1., clamp((border - .5 * joint) / max(bevel, px), 0., 1.)) : 1.;
    H -= max(bevel * .55, .0002) * (1. - round_); vec3 g = G * (.9 + .2 * hash(floor(p * 900.)));
    C = mix(C, g, seam); R = mix(R, .95 - roughBase, seam * GROUT); H = mix(H, H - max(bevel * .3, .0006), seam);
  }
  outColor = vec4(max(C, 0.), clamp(roughBase + R, .025, 1.)); outHeight = vec4(H, seam, 0., 1.);
}`;

/** Второй проход: сглаженный цвет в sRGB, нормали и «затенение, шероховатость, металл». */
export const RESOLVE_SHADER = /* glsl */ `
precision highp float; in vec2 vUv; layout(location = 0) out vec4 outColor; layout(location = 1) out vec4 outNormal; layout(location = 2) out vec4 outArm;
uniform sampler2D colorMap, heightMap; uniform vec2 S; uniform float metal, strength;
float h(ivec2 c, ivec2 n){ return texelFetch(heightMap, (c + n) % n, 0).r; }
void main(){
  ivec2 n = textureSize(heightMap, 0); ivec2 c = ivec2(gl_FragCoord.xy); vec2 step_ = S / vec2(n);
  float l = h(c - ivec2(1, 0), n), r = h(c + ivec2(1, 0), n), d = h(c - ivec2(0, 1), n), u = h(c + ivec2(0, 1), n), m = h(c, n);
  vec3 normal = normalize(vec3((l - r) / (2. * step_.x) * strength, (d - u) / (2. * step_.y) * strength, 1.));
  float around = 0.; for (int k = 0; k < 8; k++) { float a = float(k) * .785398; around += h(c + ivec2(round(vec2(cos(a), sin(a)) * 4.)), n); }
  float cave = max(0., around / 8. - m); float ao = 1. / (1. + cave * 160.);
  vec4 t = texelFetch(colorMap, c, 0); outColor = vec4(t.rgb, 1.); outNormal = vec4(normal * .5 + .5, 1.); outArm = vec4(ao, t.a, metal, 1.);
}`;
export const FULLSCREEN = "out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
