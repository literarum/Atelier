/** Работа без сети: сервис-воркер хранит файлы приложения, проект и так лежит в браузере. */
export function registerOffline(studio) {
  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
  // В автономном файле воркер невозможен, а при разработке он показывал бы старый код.
  if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http") || (isLocal && !location.search.includes("offline"))) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloading) return;
    reloading = true;
    studio.autosave.flush();
    location.reload();
  });
  navigator.serviceWorker.register("sw.js").then((registration) => {
    const offer = (worker) => worker && hadController && studio.notify("Доступна новая версия редактора.", { label: "Обновить", run: () => worker.postMessage("activate") });
    offer(registration.waiting);
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      worker?.addEventListener("statechange", () => worker.state === "installed" && offer(worker));
    });
  }).catch((error) => console.info("Режим без сети недоступен:", error.message));
}
