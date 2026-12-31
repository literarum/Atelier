/**
 * Собирает dist/atelier-standalone.html — один файл, который открывается двойным щелчком.
 * Для GitHub Pages сборка не нужна: сайт работает прямо из исходников.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const ROOT = new URL("..", import.meta.url);
const text = (path) => readFile(new URL(path, ROOT), "utf8");
const dataUrl = async (path, type) => `data:${type};base64,${(await readFile(new URL(path, ROOT))).toString("base64")}`;
const hash = (source) => `'sha256-${createHash("sha256").update(source).digest("base64")}'`;

/** new URL("…", import.meta.url) в одном файле не работает — картинка встраивается как data:. */
const inlineReference = {
  name: "inline-reference",
  setup(bundler) {
    bundler.onLoad({ filter: /reference-image\.js$/ }, async ({ path }) => {
      const source = await readFile(path, "utf8");
      const image = await dataUrl("assets/images/reference-plan.jpg", "image/jpeg");
      return { contents: source.replace(/new URL\([^)]*\)\.href/, JSON.stringify(image)), loader: "js" };
    });
  },
};

export async function buildStandalone() {
  const page = await text("index.html");
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL("src/main.js", ROOT))],
    bundle: true, format: "iife", minify: true, write: false, charset: "utf8", target: "es2022", plugins: [inlineReference],
  });
  // Последовательность </script внутри кода закрыла бы тег раньше времени.
  const script = bundle.outputFiles[0].text.replaceAll("</script", "<\\/script");
  const styles = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
  let css = (await Promise.all(styles.map(text))).join("\n");
  for (const [match, name] of [...css.matchAll(/url\("\.\.\/fonts\/([^"]+)"\)/g)]) {
    css = css.replace(match, `url("${await dataUrl(`assets/fonts/${name}`, "font/woff2")}")`);
  }
  const sprite = (await text("assets/images/icons.svg")).replace(/<svg\b/, "<svg hidden");
  const sheets = (await readdir(new URL("assets/thumbs/", ROOT))).filter((name) => name.endsWith(".webp"));
  const thumbs = Object.fromEntries(await Promise.all(sheets.map(async (name) => [name.slice(0, -5), await dataUrl(`assets/thumbs/${name}`, "image/webp")])));
  const early = await text("src/theme-early.js");
  const policy = `default-src 'none'; script-src ${hash(early)} ${hash(script)}; style-src ${hash(css)}; img-src data: blob:; font-src data:; connect-src https://literarum.github.io; base-uri 'none'; form-action 'none'`;

  return page
    .replace(/(http-equiv="Content-Security-Policy" content=")[^"]*/, `$1${policy}`)
    .replace(/ *<!-- GitHub Pages[^\n]*\n/, "")
    .replace(/ *<!-- modulepreload:start[\s\S]*?modulepreload:end -->\n/, "")
    .replace(/ *<link rel="(?:stylesheet|preload|manifest|apple-touch-icon|canonical)"[^\n]*\n/g, "")
    .replace(/ *<meta (?:property="og:|name="twitter:)[^\n]*\n/g, "")
    .replace(/ *<script type="application\/ld\+json">[\s\S]*?<\/script>\n/, "")
    .replace(/ *<script src="src\/theme-early\.js"><\/script>/, () => `<script>${early}</script>`)
    .replace(/ *<script [^\n]*src="[^\n]*\n/g, "")
    .replaceAll("assets/images/icons.svg#", "#")
    .replace('<html lang="ru">', '<html lang="ru" data-sprite="">')
    .replace("assets/images/favicon.svg", await dataUrl("assets/images/favicon.svg", "image/svg+xml"))
    .replace("</head>", () => `<style>${css}</style>\n</head>`)
    .replace("</body>", () => `${sprite}\n<script id="thumbSheets" type="application/json">${JSON.stringify(thumbs)}</script>\n<script>${script}</script>\n</body>`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // С --release файл ложится рядом с сайтом: оттуда его скачивает окно «Обновления и установка».
  const release = process.argv.includes("--release");
  const target = new URL(`${release ? "download" : "dist"}/atelier-standalone.html`, ROOT);
  await mkdir(new URL(".", target), { recursive: true });
  const content = await buildStandalone();
  await writeFile(target, content);
  // Копии, скачанные до версии 10.2, ищут обновление по прежнему адресу.
  if (release) await writeFile(new URL("atelier8-standalone.html", target), content);
  console.log(`${fileURLToPath(target)} — ${Math.round(Buffer.byteLength(content) / 1024)} КБ`);
}
