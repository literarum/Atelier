/**
 * Собирает vendor/three.js: в него попадает только то, что импортирует приложение.
 * Библиотека лежит в репозитории, внешние серверы не нужны. Запуск: npm run vendor.
 */
import { build } from "esbuild";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const ROOT = new URL("..", import.meta.url);
const EXTRAS = { USDZExporter: "three/examples/jsm/exporters/USDZExporter.js", LightProbeGridWebGL: "three/examples/jsm/lighting/LightProbeGridWebGL.js", mergeGeometries: "three/examples/jsm/utils/BufferGeometryUtils.js" };

const names = new Set((process.env.VENDOR_EXTRA ?? "").split(",").filter(Boolean));
for (const file of (await readdir(new URL("src", ROOT), { recursive: true })).filter((f) => f.endsWith(".js"))) {
  const source = await readFile(new URL(`src/${file}`, ROOT), "utf8");
  for (const [, list] of source.matchAll(/import \{([^}]+)\} from "[./]*vendor\/three\.js"/g)) list.split(",").map((n) => n.trim().split(" as ")[0]).filter(Boolean).forEach((n) => names.add(n));
}
const sorted = [...names].sort();
const contents = [
  `export { ${sorted.filter((n) => !EXTRAS[n]).join(", ")} } from "three";`,
  ...sorted.filter((n) => EXTRAS[n]).map((n) => `export { ${n} } from "${EXTRAS[n]}";`),
].join("\n");
/** USDZ хранит числа текстом: десятых долей миллиметра достаточно, а файл квартиры становится на треть легче. */
const shortNumbers = {
  name: "short-numbers",
  setup: ({ onLoad }) => onLoad({ filter: /USDZExporter\.js$/ }, async ({ path }) => ({ contents: (await readFile(path, "utf8")).replace(/\.toPrecision\(\s*PRECISION\s*\)/g, ".toFixed( 4 )") })),
};
await mkdir(new URL("vendor", ROOT), { recursive: true });
await build({ stdin: { contents, resolveDir: new URL(".", ROOT).pathname }, bundle: true, plugins: [shortNumbers], format: "esm", minify: true, target: "es2022", legalComments: "none", logLevel: "warning", outfile: "vendor/three.js" });
const { version } = JSON.parse(await readFile(new URL("node_modules/three/package.json", ROOT), "utf8"));
await writeFile(new URL("vendor/LICENSE-three.txt", ROOT), `three.js ${version}\nhttps://threejs.org\n\n${await readFile(new URL("node_modules/three/LICENSE", ROOT), "utf8")}`);
