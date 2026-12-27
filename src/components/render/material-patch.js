/**
 * Дополнения к материалам three.js: рисунок в метрах, свет и отражения конкретной комнаты.
 * Комната хранит объёмную сетку отражённого света, карту окружения и список ламп — соседние комнаты не засвечивают друг друга сквозь стены.
 */
import { Color, Matrix3, ShaderChunk, Vector3, Vector4 } from "../../../vendor/three.js";

export const ROOM_LAMPS = 8;
/** Сдвиг узора выборки теней: меняется каждый кадр, поэтому при накоплении край тени становится гладким. */
export const GRAIN = { value: 0 };
const TAPS = 12;

/** Второй набор параметров проёма: у двери одна сторона смотрит в одну комнату, другая — в другую. */
const SHARED = ["probeMap", "probeMin", "probeMax", "probeRes", "probeGain", "skyGain", "lampAt", "lampColor"];
export function twinUniforms(main, other, plane, reach) {
  const second = Object.fromEntries(SHARED.map((name) => [`${name}2`, other[name]]));
  return { ...main, ...second, twinPlane: { value: new Vector4(...plane) }, twinReach: { value: reach } };
}

/** Общие для всех материалов комнаты параметры: меняются в одном месте и сразу видны всем. */
export function roomUniforms() {
  return {
    probeMap: { value: null },
    probeMin: { value: new Vector3() },
    probeMax: { value: new Vector3(1, 1, 1) },
    probeRes: { value: new Vector3(1, 1, 1) },
    probeGain: { value: 0 },
    skyGain: { value: 1 },
    boxMin: { value: new Vector3() },
    boxMax: { value: new Vector3(1, 1, 1) },
    boxPos: { value: new Vector3() },
    boxOn: { value: 0 },
    lampAt: { value: Array.from({ length: ROOM_LAMPS }, () => new Vector4()) },
    lampColor: { value: Array.from({ length: ROOM_LAMPS }, () => new Color(0, 0, 0)) },
  };
}

const probePars = ShaderChunk.lightprobes_pars_fragment.replace(/#if NUM_LIGHT_PROBE_GRIDS > 0[\s\S]*?(?=vec3 getLightProbeGridIrradiance)/, "").replace(/#endif\s*$/, "");
const PARS = `
uniform highp sampler3D probeMap; uniform vec3 probeMin, probeMax, probeRes, boxMin, boxMax, boxPos; uniform float probeGain, skyGain, boxOn;
uniform vec4 lampAt[${ROOM_LAMPS}]; uniform vec3 lampColor[${ROOM_LAMPS}];
${probePars}
#ifdef TWIN
uniform highp sampler3D probeMap2; uniform vec3 probeMin2, probeMax2, probeRes2; uniform float probeGain2, skyGain2, twinReach; uniform vec4 twinPlane;
uniform vec4 lampAt2[${ROOM_LAMPS}]; uniform vec3 lampColor2[${ROOM_LAMPS}];
// Сторона решается по точке, отодвинутой по нормали: у закрытой двери стороны делит стена, а раскрытое полотно целиком в одной комнате.
bool otherSide(vec3 normal) { return dot(roomAt + normal * twinReach, twinPlane.xyz) > twinPlane.w; }
#endif
// Отражение комнаты: луч пересекается со стенами, поэтому окно в глянце стоит на своём месте.
vec3 intoBox(vec3 dir, vec3 at) {
  dir += vec3(lessThan(abs(dir), vec3(1e-4))) * 2e-4;
  vec3 a = (boxMax - at) / dir, b = (boxMin - at) / dir;
  vec3 far = max(a, b);
  float reach = min(min(far.x, far.y), far.z);
  return mix(dir, at + dir * max(reach, 0.) - boxPos, boxOn);
}
`;
const ENV = ShaderChunk.envmap_physical_pars_fragment.replace(
  "vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );",
  "reflectVec = intoBox(reflectVec, roomAt); vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );",
);
/** Лампы комнаты без карт теней: далёкие от зрителя. Свет затухает к границе комнаты и не проходит сквозь стены. */
const LAMPS = `
#if defined( RE_Direct )
#ifdef TWIN
bool beyond = otherSide(transformNormalByInverseViewMatrix( geometryNormal, viewMatrix ));
#endif
for (int i = 0; i < ${ROOM_LAMPS}; i++) {
  vec4 lamp = lampAt[i];
  vec3 tone = lampColor[i];
#ifdef TWIN
  if (beyond) { lamp = lampAt2[i]; tone = lampColor2[i]; }
#endif
  if (lamp.w == 0.) continue;
  vec3 to = (viewMatrix * vec4(lamp.xyz, 1.)).xyz - geometryPosition;
  float far = length(to);
  directLight.direction = to / far;
  float down = lamp.w > 1. ? smoothstep(-.12, .5, transformDirectionByInverseViewMatrix(directLight.direction, viewMatrix).y) : 1.;
  directLight.color = tone * down / max(far * far, .05);
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
}
#endif
`;
const MAPS = ShaderChunk.lights_fragment_maps.replace(
  "irradiance += getIBLIrradiance( geometryNormal );",
  `
  irradiance += vec3(.0015, .0017, .0022);
  vec3 roomNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
#ifdef TWIN
  bool across = otherSide(roomNormal);
  vec3 mine = getIBLIrradiance( geometryNormal ) * skyGain, theirs = getIBLIrradiance( geometryNormal ) * skyGain2;
  if (probeGain > 0.) mine += getLightProbeGridIrradiance( probeMap, probeMin, probeMax, probeRes, roomAt, roomNormal ) * probeGain;
  if (probeGain2 > 0.) theirs += getLightProbeGridIrradiance( probeMap2, probeMin2, probeMax2, probeRes2, roomAt, roomNormal ) * probeGain2;
  irradiance += across ? theirs : mine;
  // Карта отражений одна, от первой комнаты: для второй стороны её яркость приводится к свету второй комнаты.
  float twinShine = across ? clamp(dot(theirs, vec3(1.)) / max(dot(mine, vec3(1.)), 1e-4), 0., 4.) : 1.;
#else
  if (skyGain > 0.) irradiance += getIBLIrradiance( geometryNormal ) * skyGain;
  if (probeGain > 0.) irradiance += getLightProbeGridIrradiance( probeMap, probeMin, probeMax, probeRes, roomAt, roomNormal ) * probeGain;
#endif
`,
).replace("radiance += iblRadiance;", "#ifdef TWIN\niblRadiance *= twinShine;\n#endif\nradiance += iblRadiance;");
const AO = ShaderChunk.aomap_fragment.replace("#ifdef USE_AOMAP", "#ifdef USE_ROUGHNESSMAP").replace("( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0", "texelRoughness.r");

/** Лампа, светящая вниз, помечена чуть большим decay: на потолок рядом с собой она не светит. */
const POINTS = ShaderChunk.lights_pars_begin.replace(
  "light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );",
  `light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
  if (pointLight.decay > 2.0005) light.color *= smoothstep(-.12, .5, normalize((vec4(light.direction, 0.) * viewMatrix).xyz).y);`,
);

const SOFT_SHADOW = `shadow = 0.;
for (int i = 0; i < ${TAPS}; i++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, ${TAPS}, phi) * radius, shadowCoord.z));
shadow /= ${TAPS}.;`;
/** Больше проб на тень и подвижный узор: край тени лампы мягкий, без зубцов и постоянной ряби. */
const SHADOWS = ShaderChunk.shadowmap_pars_fragment
  .replace("dot( position, vec2( 0.06711056, 0.00583715 ) )", "dot( position + grain * 5.588238, vec2( 0.06711056, 0.00583715 ) )")
  .replace(/shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/, SOFT_SHADOW)
  .replace("for ( int i = 0; i < 5; i ++ ) {\n\t\t\t\tvec2 offset = vogelDiskSample( i, 5, phi );", `for ( int i = 0; i < ${TAPS}; i ++ ) {\n\t\t\t\tvec2 offset = vogelDiskSample( i, ${TAPS}, phi );`)
  .replace("shadow *= 0.2;", `shadow /= ${TAPS}.;`);

/**
 * На скруглённых рёбрах сглаженная нормаль уходит за горизонт: лак отражает там всё, а краска под ним гаснет — получался тёмный пунктир.
 * Такая нормаль доворачивается к глазу.
 */
const FACING = `#include <clearcoat_normal_fragment_maps>
vec3 toEye = normalize(vViewPosition);
normal = normalize(normal + toEye * max(0., .12 - dot(normal, toEye)));
#ifdef USE_CLEARCOAT
clearcoatNormal = normalize(clearcoatNormal + toEye * max(0., .12 - dot(clearcoatNormal, toEye)));
#endif`;

/** @param room параметры комнаты; tile — поворот и масштаб рисунка; glass — блики не тускнеют вместе с прозрачностью */
export function patchMaterial(material, room, { tile = null, glass = false, mirror = null } = {}) {
  const own = { tileMatrix: { value: tile ?? new Matrix3() } };
  if (mirror) Object.assign(own, mirror);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, room, own, { grain: GRAIN });
    if (room.twinPlane) shader.defines = { ...shader.defines, TWIN: 1 };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat3 tileMatrix; varying vec3 roomAt;")
      .replace(
        "#include <uv_vertex>",
        ["#include <uv_vertex>", ...[["MAP", "Map"], ["NORMALMAP", "NormalMap"], ["ROUGHNESSMAP", "RoughnessMap"]].map(([flag, name]) =>
          `#ifdef USE_${flag}\nv${name}Uv = (tileMatrix * vec3(uv, 1.)).xy;\n#endif`)].join("\n"),
      )
      .replace("#include <project_vertex>", "#include <project_vertex>\nroomAt = (modelMatrix * vec4(transformed, 1.)).xyz;");
    let f = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 roomAt; uniform float grain;")
      .replace("#include <lights_pars_begin>", POINTS)
      .replace("#include <shadowmap_pars_fragment>", SHADOWS)
      .replace("#include <envmap_physical_pars_fragment>", `${PARS}\n${ENV}`)
      .replace("#include <clearcoat_normal_fragment_maps>", FACING)
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness;\n#ifdef USE_ROUGHNESSMAP\nmetalnessFactor *= texelRoughness.b;\n#endif")
      .replace("#include <lights_fragment_begin>", ShaderChunk.lights_fragment_begin.replace("#if defined( RE_IndirectDiffuse )", `${LAMPS}\n#if defined( RE_IndirectDiffuse )`))
      .replace("#include <lights_fragment_maps>", MAPS)
      .replace("#include <aomap_fragment>", AO);
    if (glass)
      f = f
        .replace(
          "#include <opaque_fragment>",
          "float seen = max(max(totalSpecular.r, totalSpecular.g), totalSpecular.b);\ngl_FragColor = vec4(totalDiffuse * opacity + totalSpecular + totalEmissiveRadiance, clamp(opacity + min(seen, 1.) * .35, 0., 1.));",
        )
        .replace("#include <premultiplied_alpha_fragment>", "");
    if (mirror)
      f = f
        .replace("#include <common>", "#include <common>\nuniform sampler2D mirrorMap; uniform float mirrorOn; uniform vec2 mirrorSize;")
        .replace("#include <opaque_fragment>", "if (mirrorOn > 0.) { vec2 at = gl_FragCoord.xy / mirrorSize; outgoingLight = texture2D(mirrorMap, vec2(1. - at.x, at.y)).rgb * .9; }\n#include <opaque_fragment>");
    shader.fragmentShader = f;
  };
  material.customProgramCacheKey = () => `atelier${glass ? "-glass" : ""}${mirror ? "-mirror" : ""}${room.twinPlane ? "-twin" : ""}`;
  return material;
}
