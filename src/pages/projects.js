/** Библиотека проектов: переключение, варианты, сравнение, история версий, ссылки, напоминания о копии. */
import { SITE, STORAGE_KEYS } from "../core/constants.js";
import { $ } from "../core/dom.js";
import { html } from "../core/html.js";
import { deep, uid } from "../core/utils.js";
import { compareDialog, projectsDialog, shareDialog, templatesDialog, versionsDialog } from "../components/dialogs/project-dialogs.js";
import { demoProject } from "../data/demo-project.js";
import { Backup } from "../services/backup.js";
import { database } from "../services/database.js";
import { isBlank, newObject } from "../services/editing.js";
import { hasSharedProject, LONG_LINK, projectLink, readSharedProject } from "../services/share.js";
import { itemValid, normalizeProject, parseProject } from "../services/validation.js";
import { Versions } from "../services/versions.js";

export class Projects {
  constructor(studio) {
    this.studio = studio;
    this.backup = new Backup(studio.storage);
    this.versions = new Versions();
    this.lastSaved = studio.store.committed;
    studio.store.subscribe((reason) => reason === "commit" && this.#edited());
  }
  get store() {
    return this.studio.store;
  }
  get id() {
    return this.store.committed.meta.id;
  }

  // --- напоминание и история ----------------------------------------------

  #edited() {
    const { committed } = this.store;
    if (committed === this.lastSaved) return;
    const sameProject = committed.meta.id === this.lastSaved.meta.id;
    this.lastSaved = committed;
    if (!sameProject) return;
    this.versions.capture(committed);
    if (this.backup.edited(this.id)) this.#remind();
  }
  #remind() {
    this.backup.snooze(this.id);
    this.studio.notify("Проект давно не скачивали. Браузер может удалить данные сайта — сохраните файл.", {
      label: "Скачать",
      run: () => {
        this.studio.files.exportJson();
        // Разрешение не удалять данные браузеры дают охотнее в ответ на действие пользователя.
        navigator.storage?.persist?.();
      },
    });
  }
  async openVersions() {
    const [list, persistent] = await Promise.all([this.versions.list(this.id), database.isPersistent()]);
    this.studio.dialog.open(versionsDialog(list, persistent, {
      capture: async () => {
        await this.versions.capture(this.store.committed, { force: true });
        await this.openVersions();
      },
      restore: async (key) => {
        const project = parseProject(await this.versions.read(key));
        // Нынешнее состояние тоже остаётся в истории: возврат к версии ничего не теряет.
        await this.versions.capture(this.store.committed, { force: true });
        this.store.commit(() => project);
        this.#opened("Версия возвращена. Прежнее состояние — в истории");
      },
    }));
  }
  #opened(message) {
    this.studio.dialog.close();
    this.store.select(null);
    this.studio.underlay.load();
    this.studio.fitViews();
    this.studio.notify(message);
  }

  // --- переключение -------------------------------------------------------

  #shelf() {
    return this.studio.storage.shelf().filter((e) => e.id !== this.id).map((entry) => {
      try {
        return { ...entry, project: this.studio.storage.takeOff(entry.id) };
      } catch {
        return { ...entry, project: null };
      }
    });
  }
  open() {
    const { studio } = this;
    const shelf = this.#shelf();
    const find = (id) => shelf.find((e) => e.id === id).project;
    studio.dialog.open(projectsDialog(this.store.committed, shelf, studio.palette, {
      open: (id) => {
        this.#switch(find(id));
        studio.storage.forget(id);
        this.#opened("Проект открыт");
      },
      create: () => this.create(),
      variant: () => this.#variant(),
      compare: (id) => studio.dialog.open(compareDialog(this.store.committed, find(id), studio.palette)),
      remove: (id) => this.#remove(shelf.find((e) => e.id === id)),
    }));
  }
  /** Нынешний проект уходит на полку, другой становится открытым. */
  #switch(project, { keepConnection = false } = {}) {
    if (!isBlank(this.store.committed)) this.studio.storage.shelve(this.store.committed);
    if (!keepConnection) this.studio.collaboration.leave();
    this.lastSaved = project;
    // В пустом проекте готовить нечего: экран загрузки перехватил бы первые нажатия чертежа.
    if (project.rooms.length || project.objects.length) this.studio.prepare(project.meta.title || "Без названия");
    this.store.reset(project);
    this.studio.autosave.flush();
  }
  #variant() {
    const group = this.store.committed.meta.group ?? uid();
    const count = this.studio.storage.shelf().filter((e) => e.group === group).length;
    const base = (this.store.committed.meta.title || "Без названия").replace(/ — вариант \d+$/, "");
    this.store.commit((project) => void (project.meta.group = group));
    const copy = deep(this.store.committed);
    Object.assign(copy.meta, { id: uid(), title: `${base} — вариант ${count + 2}`.slice(0, 120) });
    this.#switch(copy);
    this.#opened("Создан вариант. Прежний — в списке «Мои проекты»");
  }
  create() {
    this.studio.dialog.open(templatesDialog(this.studio.palette, !isBlank(this.store.committed), (project) => {
      this.openCopy(project);
      this.#opened(project.rooms.length ? "Планировка открыта" : "Пустой проект. Начните с обмера или инструмента «Комната»");
    }, () => {
      this.studio.dialog.close();
      $("fileInput").click();
    }));
  }
  demo() {
    const kept = !isBlank(this.store.committed);
    this.openCopy(demoProject(newObject));
    this.#opened(`Обставленный пример открыт.${kept ? " Прежний проект — в списке «Мои проекты»" : " Меняйте в нём что угодно"}`);
  }
  /** Открывает проект рядом с нынешним, не заменяя его. */
  openCopy(project, { keepId = false, ...options } = {}) {
    const copy = normalizeProject(deep(project));
    const taken = copy.meta.id === this.id || this.studio.storage.shelf().some((e) => e.id === copy.meta.id);
    if (keepId && copy.meta.id === this.id) {
      this.store.commit(() => copy);
      return;
    }
    if (!keepId || taken) copy.meta.id = uid();
    this.#switch(copy, options);
    this.studio.underlay.load();
    this.studio.fitViews();
  }
  #remove(entry) {
    this.studio.dialog.open({
      title: `Удалить «${entry.title}»?`,
      body: html`<p>Проект и его история версий исчезнут из этого браузера. Отменить удаление нельзя.</p>`,
      action: "Удалить",
      danger: true,
      onConfirm: () => {
        this.studio.storage.forget(entry.id);
        this.versions.forget(entry.id);
        this.studio.notify("Проект удалён");
      },
    });
  }

  // --- ссылка -------------------------------------------------------------

  async share({ budget = false } = {}) {
    if (typeof CompressionStream !== "function") {
      this.studio.notify("Этот браузер не умеет создавать ссылки. Скачайте JSON");
      return;
    }
    const { committed } = this.store;
    const page = location.protocol === "file:" ? SITE : location.href;
    const link = await projectLink(committed, page, { budget });
    this.studio.dialog.open(shareDialog({ link, long: link.length > LONG_LINK, hasUnderlay: Boolean(committed.underlay), hasBudget: Boolean(committed.budget), budget }, {
      copy: () => this.studio.copyText(link), budget: (include) => this.share({ budget: include }),
    }));
  }
  /** Ссылка с проектом открывается после согласия и отдельным проектом: чужие данные ничего не заменят. */
  async receiveLink() {
    const { hash } = location;
    if (!hasSharedProject(hash)) return false;
    history.replaceState(null, "", location.pathname + location.search);
    try {
      const project = await readSharedProject(hash);
      await this.studio.loader.opened;
      this.studio.dialog.open({
        title: "Открыть проект из ссылки?",
        body: html`<p>«${project.meta.title || "Без названия"}», помещений: ${project.rooms.length}, предметов: ${project.objects.length}. Он откроется отдельно, ваш текущий проект останется в списке «Мои проекты».</p>`,
        action: "Открыть",
        onConfirm: () => {
          this.openCopy(project);
          this.studio.notify("Проект из ссылки открыт");
        },
      });
    } catch (error) {
      this.studio.notify(`Ссылка не читается: ${error.message}. Возможно, она обрезана`);
    }
    return true;
  }
  customItems() {
    const items = this.studio.storage.readJson(STORAGE_KEYS.customItems, []);
    return Array.isArray(items) ? items.filter((i) => typeof i?.id === "string" && typeof i.name === "string" && itemValid(i)) : [];
  }
  /** Добавляет предмет в «Мои предметы» или обновляет его. @returns {boolean} удалось ли сохранить */
  saveCustomItem(item) {
    const items = this.customItems();
    const known = items.some((i) => i.id === item.id);
    return this.studio.storage.writeJson(STORAGE_KEYS.customItems, known ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item]);
  }
}
