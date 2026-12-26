/**
 * Работа без сети. Файлы приложения кладутся в кэш целиком и отдаются только из него, поэтому
 * страница никогда не собирается из модулей разных версий. Новая версия ждёт согласия пользователя.
 * Список и номер версии обновляет npm run preload.
 */
const VERSION = "a2d6f7e9b47e";
const FILES = [
  "./",
  "index.html",
  "site.webmanifest",
  "src/theme-early.js",
  "src/file-guard.js",
  "assets/styles/tokens.css",
  "assets/styles/base.css",
  "assets/styles/layout.css",
  "assets/styles/components/controls.css",
  "assets/styles/components/panels.css",
  "assets/styles/components/stage.css",
  "assets/styles/components/overlays.css",
  "assets/styles/components/dialogs.css",
  "assets/fonts/inter-cyrillic.woff2",
  "assets/fonts/inter-latin.woff2",
  "assets/images/apple-touch-icon.png",
  "assets/images/favicon.svg",
  "assets/images/icon-192.png",
  "assets/images/icon-512.png",
  "assets/images/icons.svg",
  "assets/images/reference-plan.jpg",
  "src/main.js",
  "src/pages/studio.js",
  "src/core/constants.js",
  "src/core/dom.js",
  "src/core/utils.js",
  "src/components/dialog.js",
  "src/core/html.js",
  "src/components/inspector/inspector.js",
  "src/components/inspector/item-panels.js",
  "src/data/catalog.js",
  "src/data/utilities.js",
  "src/services/diagnostics.js",
  "src/services/geometry.js",
  "src/services/polygon.js",
  "src/services/openings.js",
  "src/services/lines.js",
  "src/services/walls.js",
  "src/services/zones.js",
  "src/services/placement.js",
  "src/services/validation.js",
  "src/data/materials.js",
  "src/services/arrange.js",
  "src/components/inspector/fields.js",
  "src/components/inspector/panels.js",
  "src/services/survey.js",
  "src/services/reshape.js",
  "src/components/inspector/space-panels.js",
  "src/components/library/library.js",
  "src/components/library/catalog-drag.js",
  "src/components/panels.js",
  "src/components/plan/plan-palette.js",
  "src/components/plan/plan-view.js",
  "src/data/reference-image.js",
  "src/services/editing.js",
  "src/services/snapping.js",
  "src/services/underlay.js",
  "src/services/database.js",
  "src/services/utilities.js",
  "src/components/pointer-gestures.js",
  "src/components/plan/hit-test.js",
  "src/components/plan/plan-drags.js",
  "src/components/plan/plan-overlays.js",
  "src/services/ergonomics.js",
  "src/components/plan/plan-floors.js",
  "src/components/plan/plan-text.js",
  "src/components/plan/plan-symbols.js",
  "src/components/plan/kitchen-symbols.js",
  "src/components/plan/plan-points.js",
  "src/components/plan/plan-painter.js",
  "src/components/plan/label-space.js",
  "src/components/plan/plan-labels.js",
  "src/components/plan/plan-openings.js",
  "src/state/store.js",
  "src/services/merge.js",
  "src/state/history.js",
  "src/components/plan/tool-options.js",
  "src/components/theme.js",
  "src/components/toast.js",
  "src/services/storage.js",
  "src/data/initial-project.js",
  "src/state/autosave.js",
  "src/pages/collaboration.js",
  "src/components/dialogs/tool-dialogs.js",
  "src/components/plan/print-sheet.js",
  "src/components/dialogs/form-parts.js",
  "src/services/sync-file.js",
  "src/services/sync-peer.js",
  "src/services/share.js",
  "src/pages/commands.js",
  "src/components/dialogs/form-dialogs.js",
  "src/services/calibration.js",
  "src/components/dialogs/info-dialogs.js",
  "src/components/dialogs/report-dialogs.js",
  "src/services/estimate.js",
  "src/services/faces.js",
  "src/services/renovation.js",
  "src/components/dialogs/survey-dialog.js",
  "src/pages/edits.js",
  "src/pages/offline.js",
  "src/pages/project-files.js",
  "src/services/download.js",
  "src/services/drawing.js",
  "src/services/pdf.js",
  "src/services/schedule.js",
  "src/pages/projects.js",
  "src/components/dialogs/project-dialogs.js",
  "src/data/templates.js",
  "src/components/plan/thumbnail.js",
  "src/services/backup.js",
  "src/services/versions.js",
  "src/pages/scene-host.js",
  "src/components/scene/scene-module.js",
  "src/components/scene/light-panel.js",
  "src/services/sun.js",
  "src/components/scene/scene-view.js",
  "src/components/scene/lighting.js",
  "src/components/scene/math3d.js",
  "src/components/scene/orbit-camera.js",
  "src/components/scene/scene-mesh.js",
  "src/components/scene/furniture-models.js",
  "src/components/scene/furniture-models-more.js",
  "src/components/scene/mesh-builder.js",
  "src/components/scene/scene-walls.js",
  "src/components/scene/scene-picking.js",
  "src/components/scene/software-renderer.js",
  "src/components/scene/walk-camera.js",
  "src/components/scene/walk-controls.js",
  "src/components/scene/webgl-renderer.js",
  "src/components/scene/shaders.js",
  "src/pages/shortcuts.js",
  "src/pages/underlay-controller.js",
];
const CACHE = `atelier8-${VERSION}`;

self.addEventListener("install", (event) => {
  // Без cache: "reload" браузер мог бы подмешать файлы прошлой версии из своего HTTP-кэша.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("atelier8-") && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("message", ({ data }) => {
  if (data === "activate") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(url.origin + url.pathname))
    .then((cached) => cached ?? fetch(event.request)));
});
