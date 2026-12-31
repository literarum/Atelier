/** Составляет docs/PROJECT_TREE.md: дерево проекта, где у каждого файла есть описание из его первого комментария. */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ROOT = new URL("..", import.meta.url);
/** Файлы, в которых комментарию не место, и папки одинаковых файлов. */
const NOTES = {
  ".github/workflows/apple.yml": "Проверка приложения для iPhone на Mac", ".github/workflows/pages.yml": "Тесты в трёх браузерах, публикация и проверка живого сайта", ".github/workflows/speed.yml": "Замер скорости 3D",
  ".gitignore": "Что не попадает в репозиторий", ".nojekyll": "GitHub Pages отдаёт файлы как есть", "404.html": "Страница для ошибочных адресов", "CHANGELOG.md": "История изменений", "README.md": "Возможности, запуск, тесты, публикация",
  "index.html": "Страница приложения, метаданные, политика безопасности", "package.json": "Команды и инструменты разработки", "package-lock.json": "Точные версии инструментов", "site.webmanifest": "Установка на домашний экран",
  "sitemap.xml": "Карта сайта", "version.json": "Номер версии: по нему открытые копии узнают об обновлении", "download/atelier-standalone.html": "Автономный файл последнего выпуска", "download/atelier8-standalone.html": "Тот же файл по прежнему адресу: его ищут копии, скачанные до версии 10.2",
  "docs/ARCHITECTURE_MAP.md": "Устройство исходного файла и куда перешла каждая часть", "docs/AUDIT_REPORT.md": "Аудит исходного файла: 56 находок", "docs/REFACTORING_PLAN.md": "План переработки по этапам", "docs/PROJECT_TREE.md": "Этот список",
  "vendor/three.js": "Нужные части three.js, собранные из npm", "vendor/LICENSE-three.txt": "Лицензия three.js", "assets/fonts/OFL.txt": "Лицензия шрифта Inter", "assets/fonts/inter-cyrillic.woff2": "Inter, кириллица", "assets/fonts/inter-latin.woff2": "Inter, латиница",
  "assets/images/apple-touch-icon.png": "Значок для iPhone", "assets/images/favicon.svg": "Значок вкладки", "assets/images/icon-192.png": "Значок приложения, 192 px", "assets/images/icon-512.png": "Значок приложения, 512 px",
  "assets/images/icons.svg": "Все значки интерфейса", "assets/images/og-cover.png": "Обложка для соцсетей", "assets/images/reference-plan.jpg": "Чертёж для примера с подложкой",
  "ios/Atelier.swiftpm/Package.swift": "Описание приложения для Swift Playgrounds и Xcode", "ios/Atelier.swiftpm/README.md": "Как установить приложение на iPhone", "ios/check/run.sh": "Сборка и запуск проверок на Mac",
};
const FOLDERS = {
  "assets/thumbs": "Картинки каталога и покрытий: по листу на раздел", "ios/Atelier.swiftpm/Assets.xcassets": "Значок приложения для iPhone", "ios/Atelier.swiftpm/Editor": "Сюда сборка кладёт редактор", "tests/unit/fixtures": "Записанные данные для проверок",
};
const IGNORED = new Set([".git", "node_modules", "dist", "artifacts"]);

async function filesIn(folder = "") {
  const list = [];
  for (const entry of await readdir(new URL(folder || ".", ROOT), { withFileTypes: true })) {
    const path = folder + entry.name;
    if (IGNORED.has(path) || entry.name === ".DS_Store") continue;
    if (!entry.isDirectory()) list.push(path);
    else if (FOLDERS[path]) list.push(`${path}/`);
    else list.push(...(await filesIn(`${path}/`)));
  }
  return list.sort();
}
/** Первое предложение первого комментария. */
function headline(source) {
  const comment = source.match(/^(?:#!.*\n)?(?:"use strict";\n)?\s*(?:\/\*\*?([\s\S]*?)\*\/|((?:\/\/.*\n)+)|((?:#.*\n)+))/);
  const text = (comment?.[1] ?? comment?.[2] ?? comment?.[3] ?? "").replace(/^\s*(?:\*|\/{2,}|#)\s?/gm, "").replace(/\s+/g, " ").trim();
  return text.split(/(?<=[^.\d]\.)\s(?=[А-ЯЁA-Z])/)[0].replace(/\.$/, "").replaceAll("|", "\\|");
}
/** @returns {Promise<{text, silent: string[]}>} silent — файлы без описания */
export async function projectTree() {
  const silent = [];
  const groups = new Map();
  for (const path of await filesIn()) {
    const folder = path.replace(/[^/]+\/?$/, "") || "./";
    const about = path.endsWith("/") ? FOLDERS[path.slice(0, -1)] : NOTES[path] ?? headline(await readFile(new URL(path, ROOT), "utf8"));
    if (!about) silent.push(path);
    if (!groups.has(folder)) groups.set(folder, []);
    groups.get(folder).push(`| \`${path.slice(folder === "./" ? 0 : folder.length)}\` | ${about} |`);
  }
  const body = [...groups].map(([folder, rows]) => `## \`${folder}\`\n\n| Файл | Что в нём |\n|---|---|\n${rows.join("\n")}\n`).join("\n");
  return { silent, text: `# Дерево проекта\n\nСписок составляет \`npm run tree\` из первых комментариев файлов, вручную его не правят.\n\n${body}` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { text, silent } = await projectTree();
  if (silent.length) throw Error(`Нет описания: ${silent.join(", ")}`);
  await writeFile(new URL("docs/PROJECT_TREE.md", ROOT), text);
}
