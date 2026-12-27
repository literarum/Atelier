/**
 * Совместная работа. Пригласивший хранит основную версию: участник отправляет свою вместе с номером
 * версии, от которой он отталкивался, получает общий итог и продолжает от него.
 */
import { VIEW_SETTINGS } from "../core/constants.js";
import { $ } from "../core/dom.js";
import { syncBody } from "../components/dialogs/tool-dialogs.js";
import { database } from "../services/database.js";
import { mergeProjects } from "../services/merge.js";
import { SharedFile, supportsSharedFile } from "../services/sync-file.js";
import { Peer } from "../services/sync-peer.js";
import { normalizeProject, projectValid } from "../services/validation.js";

const FILE_POLL_MS = 4000;
const SEND_DELAY_MS = 150;
const KEPT_REVISIONS = 60;

export class Collaboration {
  constructor(studio) {
    this.studio = studio;
    this.peers = new Set();
    this.role = "";
    this.internet = false;
    this.file = null;
    this.#resetPeers();
    studio.store.subscribe((reason) => reason === "commit" && this.#changed());
    // Без прощания собеседник узнал бы о закрытой вкладке только по таймауту.
    addEventListener("pagehide", () => this.stop());
  }
  get store() {
    return this.studio.store;
  }
  get isActive() {
    return this.peers.size > 0 || Boolean(this.file);
  }
  /** Правка ещё в пути: к участнику или в общий файл. */
  get isSending() {
    return Boolean((this.peers.size && this.sent) || (this.file && this.fileDirty));
  }
  #resetPeers() {
    Object.assign(this, { role: "", invite: "", answer: "", pending: null, revision: 0, revisions: new Map(), base: null, sent: null, sentImages: new Set() });
  }

  // --- окно ---------------------------------------------------------------

  open() {
    this.studio.dialog.open({
      title: "Совместная работа", action: "Закрыть", wide: true, body: this.#body(),
      onReady: () => (this.shown = true),
      onClose: () => (this.shown = false),
      onChange: (input) => input.id === "syncInternet" && (this.internet = input.checked),
      onAct: ({ act }) => this.#actions[act](),
    });
  }
  #body() {
    const { file, peers, role, invite, answer, internet } = this;
    return syncBody({ file: file?.name, peers: peers.size, role, invite, answer, internet, supportsFile: supportsSharedFile() });
  }
  #refresh() {
    if (this.shown) this.studio.dialog.update(this.#body());
  }
  #actions = {
    fileCreate: () => this.#connectFile(SharedFile.create),
    fileOpen: () => this.#connectFile(SharedFile.open),
    fileStop: () => this.#stopFile(),
    peerInvite: async () => {
      this.pending = this.#peer();
      this.invite = await this.pending.invite();
      this.#refresh();
    },
    peerFinish: () => this.pending.accept($("syncAnswer").value),
    peerJoin: async () => {
      const code = $("syncJoin").value;
      if (!code.trim()) throw Error("Вставьте код приглашения");
      this.pending = this.#peer();
      this.answer = await this.pending.answer(code);
      this.role = "guest";
      this.#refresh();
    },
    peerStop: () => this.stop(),
    copyInvite: () => this.studio.copyText(this.invite),
    copyAnswer: () => this.studio.copyText(this.answer),
  };

  // --- соединение ---------------------------------------------------------

  #peer() {
    return new Peer({
      onOpen: (peer) => this.#opened(peer),
      onMessage: (peer, message) => this.#receive(peer, message),
      onClose: (peer) => this.#closed(peer),
    }, { internet: this.internet });
  }
  #opened(peer) {
    this.peers.add(peer);
    Object.assign(this, { pending: null, invite: "", answer: "" });
    if (this.role !== "guest") {
      this.role = "host";
      this.#publishRevision();
      this.#sendState(peer);
    }
    this.studio.notify("Участник подключился");
    this.#refresh();
  }
  #closed(peer) {
    if (this.pending === peer) this.pending = null;
    if (!this.peers.delete(peer)) return;
    this.studio.notify("Участник отключился. Проект остался у вас");
    if (!this.peers.size) this.#resetPeers();
    this.#refresh();
  }
  stop() {
    this.pending?.close();
    for (const peer of [...this.peers]) peer.close();
    this.#resetPeers();
  }
  /** Проект сменился: прежние соединения к нему не относятся. */
  leave() {
    this.stop();
    this.#stopFile();
  }

  /** Адрес квартиры собеседнику не передаётся. */
  #outgoing() {
    const { address, ...meta } = this.store.committed.meta;
    void address;
    return { ...this.store.committed, meta };
  }
  async #sendImage(peer) {
    const { image } = this.store.committed.underlay ?? {};
    if (!image || this.sentImages.has(image)) return;
    this.sentImages.add(image);
    const data = await database.get("images", image);
    if (data) peer.send({ type: "image", image, data });
  }
  #publishRevision() {
    this.revision += 1;
    this.revisions.set(this.revision, this.store.committed);
    this.revisions.delete(this.revision - KEPT_REVISIONS);
  }
  #sendState(peer, ack = 0) {
    this.#sendImage(peer);
    peer.send({ type: "state", project: this.#outgoing(), revision: this.revision, ack });
  }

  #changed() {
    if (this.applying) return;
    clearTimeout(this.timer);
    if (this.peers.size) this.timer = setTimeout(() => this.#broadcast(), SEND_DELAY_MS);
    this.fileDirty = true;
  }
  #broadcast() {
    if (this.role === "host") {
      this.#publishRevision();
      for (const peer of this.peers) this.#sendState(peer);
    } else this.#offer();
  }
  /** Участник ждёт ответа на прошлую отправку, иначе ответы перепутались бы. */
  #offer() {
    if (this.sent || !this.base) return;
    const [host] = this.peers;
    if (!host) return;
    this.#sendImage(host);
    this.sent = this.store.committed;
    host.send({ type: "edit", project: this.#outgoing(), base: this.base });
  }

  async #receive(peer, message) {
    try {
      await this.#handle(peer, message);
    } catch (error) {
      this.studio.notify(`Правка участника не принята: ${error.message}`);
    }
  }
  async #handle(peer, message) {
    if (message.type === "image" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(message.data) && typeof message.image === "string") {
      await database.set("images", message.image, message.data);
      this.studio.underlay.load();
      return;
    }
    if (message.type !== "state" && message.type !== "edit") return;
    const theirs = normalizeProject(projectValid(message.project));
    if (this.role === "host" && message.type === "edit") this.#acceptEdit(peer, theirs, message.base);
    else if (this.role === "guest" && message.type === "state") this.#acceptState(theirs, message);
  }
  #acceptEdit(peer, theirs, revision) {
    const base = this.revisions.get(revision) ?? this.store.committed;
    this.#apply(mergeProjects(base, this.store.committed, theirs).project);
    this.#publishRevision();
    for (const other of this.peers) this.#sendState(other, other === peer ? 1 : 0);
  }
  #acceptState(theirs, { revision, ack }) {
    if (!this.base) {
      this.studio.projects.openCopy(theirs, { keepId: true, keepConnection: true });
      this.base = revision;
      this.studio.notify("Открыт общий проект. Ваш прежний — в списке «Мои проекты»");
      this.known = theirs;
      return;
    }
    // Пока своя отправка в пути, чужие состояния её не содержат; ответ придёт следом и будет полнее.
    if (this.sent && !ack) return;
    const base = this.sent ?? this.known;
    const mine = this.store.committed;
    this.sent = null;
    this.base = revision;
    this.known = theirs;
    // При споре побеждает версия пригласившего, поэтому она стоит на месте «своей».
    this.#apply(mergeProjects(base, theirs, mine).project);
    if (!sameContent(this.store.committed, theirs)) this.#offer();
  }
  #apply(project) {
    const { meta, settings } = this.store.committed;
    this.applying = true;
    this.store.receive({ ...project, meta: { ...project.meta, ...personalMeta(meta) }, settings: { ...project.settings, ...personalView(settings) } });
    this.applying = false;
    this.fileDirty = true;
  }

  // --- общий файл ---------------------------------------------------------

  async #connectFile(getFile) {
    let file;
    try {
      file = await getFile();
    } catch (error) {
      if (error.name === "AbortError") return;
      throw error;
    }
    const existing = getFile === SharedFile.open ? await file.readChanged() : null;
    if (existing) this.studio.projects.openCopy(existing, { keepId: true });
    else await file.write(this.#outgoing());
    this.file = file;
    this.fileBase = this.store.committed;
    this.fileDirty = false;
    this.poll = setInterval(() => this.#syncFile(), FILE_POLL_MS);
    this.studio.notify(existing ? "Файл подключён" : "Файл создан и подключён");
    this.#refresh();
  }
  #stopFile() {
    clearInterval(this.poll);
    this.file = null;
    this.#refresh();
  }
  async #syncFile() {
    if (this.fileBusy || !this.file) return;
    this.fileBusy = true;
    const { file } = this;
    try {
      const theirs = await file.readChanged();
      if (theirs) {
        this.#apply(mergeProjects(this.fileBase, this.store.committed, theirs).project);
        this.fileBase = theirs;
        this.fileDirty = !sameContent(this.store.committed, theirs);
      }
      if (this.fileDirty) {
        const { committed } = this.store;
        await file.write(this.#outgoing());
        this.fileBase = committed;
        this.fileDirty = this.store.committed !== committed;
      }
    } catch (error) {
      this.#stopFile();
      this.studio.notify(`Общий файл отключён: ${error.message}`);
    } finally {
      this.fileBusy = false;
    }
  }
}

/** Адрес, номер в библиотеке и вид на экране у каждого свои. */
const personalMeta = ({ id, address, group }) => Object.fromEntries(Object.entries({ id, address, group }).filter(([, value]) => value !== undefined));
const personalView = (settings) => Object.fromEntries(VIEW_SETTINGS.filter((key) => key in settings).map((key) => [key, settings[key]]));

/** Сравнение без личного и без учёта порядка ключей: он меняется при слиянии. */
const canonical = (key, value) => (value && typeof value === "object" && !Array.isArray(value)
  ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))) : value);
const contentOf = ({ meta, settings, ...rest }) => JSON.stringify({
  ...rest, meta: { title: meta.title, calibration: meta.calibration },
  settings: Object.fromEntries(Object.entries(settings).filter(([key]) => !VIEW_SETTINGS.includes(key))),
}, canonical);
const sameContent = (a, b) => contentOf(a) === contentOf(b);
