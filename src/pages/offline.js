/** Обновления и работа без сети: сервис-воркер хранит файлы приложения, проект и так лежит в браузере. */
import { updateBody, updateDialog } from "../components/dialogs/update-dialog.js";
import { VERSION } from "../data/release.js";
import { downloadBlob } from "../services/download.js";
import { isStandalone, latestRelease, standaloneFile } from "../services/updates.js";

const EVERY_MS = 60 * 60 * 1000;
/** Столько после открытия страницы новая версия включается сама: работа ещё не началась, и перезагрузка ничему не мешает. */
const FRESH_MS = 30_000;

export class Updates {
  constructor(studio) {
    this.studio = studio;
    this.standalone = isStandalone();
    this.state = {
      name: "idle", at: 0, progress: 0, release: null, error: "", auto: studio.preferences.autoUpdate ?? true, standalone: this.standalone,
      installable: false, installed: matchMedia("(display-mode: standalone)").matches, offline: false,
    };
    addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      this.prompt = event;
      this.#set({ installable: true });
    });
    addEventListener("appinstalled", () => this.#set({ installable: false, installed: true }));
    this.#register();
    if (this.enabled) this.#watch();
  }
  /** На адресе разработчика воркер показывал бы старый код, поэтому там он включается только параметром. */
  get enabled() {
    const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
    return !this.standalone && "serviceWorker" in navigator && location.protocol.startsWith("http") && !(isLocal && !location.search.includes("offline"));
  }
  #watch() {
    const due = () => this.state.auto && !document.hidden && navigator.onLine && Date.now() - this.state.at > EVERY_MS;
    const look = () => due() && this.check({ quiet: true });
    setInterval(look, EVERY_MS / 6);
    addEventListener("online", look);
    document.addEventListener("visibilitychange", () => {
      // Вкладку свернули, и терять нечего: к возвращению она уже новая.
      if (document.hidden && this.waiting && this.#isIdle()) this.waiting.postMessage("activate");
      else look();
    });
  }
  #register() {
    if (!this.enabled) return;
    const { serviceWorker } = navigator;
    const hadController = Boolean(serviceWorker.controller);
    this.#set({ offline: hadController });
    let reloading = false;
    serviceWorker.addEventListener("controllerchange", () => {
      this.#set({ offline: true });
      if (!hadController || reloading) return;
      reloading = true;
      this.studio.autosave.flush();
      location.reload();
    });
    serviceWorker.addEventListener("message", ({ data }) => {
      // Последнее «готово 100 %» может прийти уже после установки: оно не должно прятать кнопку обновления.
      if (data?.type === "progress" && this.registration?.installing && hadController && !this.waiting && !this.broken) this.#set({ name: "loading", progress: data.done / data.total });
    });
    serviceWorker.register("sw.js", { updateViaCache: "none" }).then((registration) => {
      this.registration = registration;
      const offer = (worker) => {
        if (!worker || !hadController) return;
        this.waiting = worker;
        this.#set({ name: "ready" });
        if (this.#isIdle(FRESH_MS)) {
          worker.postMessage("activate");
          return;
        }
        this.studio.notify("Обновление загружено.", { label: "Что нового", over: true, run: () => this.open() });
        this.#release().catch(() => null);
      };
      offer(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        this.broken = false;
        const follow = () => {
          if (worker.state === "installed") offer(worker);
          else if (worker.state === "redundant") this.#broke();
        };
        worker?.addEventListener("statechange", follow);
        // Firefox сообщает о находке с опозданием: установка к этому времени могла уже сорваться.
        if (worker?.state === "redundant") follow();
        else if (!worker && !registration.waiting && hadController) this.#broke();
      });
    }).catch((error) => console.info("Режим без сети недоступен:", error.message));
  }
  /** Можно перезагрузить страницу незаметно: правок в этом сеансе не было, окна закрыты, никто не подключён. */
  #isIdle(limit = Infinity) {
    const { store, collaboration, dialog, bench, picker, news, scene } = this.studio;
    const quiet = !store.history.canUndo && !collaboration.isActive && ![dialog, bench, picker, news].some((d) => d.isOpen) && !scene?.walking;
    return this.state.auto && quiet && performance.now() < limit;
  }
  /** После обновления один раз говорит, что изменилось. */
  greet() {
    const { preferences } = this.studio;
    if (preferences.version && preferences.version !== VERSION) this.studio.notify(`Atelier обновлён до версии ${VERSION}.`, { label: "Что нового", over: true, run: () => this.open() });
    if (preferences.version !== VERSION) this.studio.savePreference("version", VERSION);
  }
  /** Загрузка могла оборваться раньше, чем закончилась сама проверка: тогда об этом скажет check(). */
  #broke() {
    this.broken = true;
    if (this.state.name === "loading") this.#set({ name: "offline", error: navigator.onLine ? "загрузка оборвалась" : "нет сети" });
  }
  async #release() {
    const release = await latestRelease();
    this.#set({ release, at: Date.now() });
    return release;
  }
  #set(patch) {
    Object.assign(this.state, patch);
    if (this.opened) this.studio.news.update(updateBody(this.state));
  }

  /** Проверить сейчас. quiet — проверка по расписанию: о неудаче не сообщает. */
  async check({ quiet = false } = {}) {
    if (["checking", "loading", "ready"].includes(this.state.name)) return;
    const before = this.state.name;
    this.broken = false;
    if (!quiet) this.#set({ name: "checking" });
    try {
      const release = await this.#release();
      const found = await this.registration?.update();
      if (this.broken && !this.waiting) throw Error("загрузка оборвалась");
      if (this.waiting || found?.waiting || found?.installing) this.#set({ name: this.waiting || found.waiting ? "ready" : "loading" });
      if (found?.installing?.state === "redundant") this.#broke();
      else if (release.newer && !this.registration) this.#set({ name: this.standalone ? "file" : "idle" });
      else this.#set({ name: "latest" });
    } catch (error) {
      this.#set(quiet ? { name: before } : { name: "offline", error: navigator.onLine ? error.message : "нет сети" });
    }
  }
  open() {
    const { studio } = this;
    studio.news.open({
      ...updateDialog(this.state, {
        check: () => this.check(),
        // Страница откроется заново, поэтому сначала решается судьба правок в окнах под этим.
        apply: () => {
          studio.news.close();
          studio.closeDialogs(() => this.waiting?.postMessage("activate"));
        },
        auto: (auto) => {
          this.state.auto = auto;
          studio.savePreference("autoUpdate", auto);
        },
        backup: () => studio.files.exportJson(),
        download: () => this.#download(),
        install: () => this.#install(),
        repair: () => this.#repair(),
      }),
      onClose: () => (this.opened = false),
    });
    this.opened = true;
  }
  async #download() {
    if (this.saving) return;
    this.saving = true;
    try {
      downloadBlob("atelier-standalone.html", await this.studio.progress.run("Скачиваю файл приложения", (step) => standaloneFile(step)));
      this.studio.notify("Файл приложения сохранён.");
    } catch (error) {
      this.studio.notify(`Скачать не удалось: ${navigator.onLine ? error.message : "нет сети"}.`);
    }
    this.saving = false;
  }
  async #install() {
    await this.prompt?.prompt();
    this.prompt = null;
    this.#set({ installable: false });
  }
  /** Чистая установка: файлы приложения удаляются и загружаются снова, проекты остаются. */
  async #repair() {
    // Без сети удалять нечем заменить: сначала проверяем, что сайт отвечает.
    const alive = await latestRelease().catch(() => null);
    if (!alive) {
      this.#set({ name: "offline", error: "нет сети" });
      return;
    }
    this.studio.autosave.flush();
    for (const key of await caches.keys()) if (key.startsWith("atelier8-")) await caches.delete(key);
    await this.registration?.unregister();
    location.reload();
  }
}
