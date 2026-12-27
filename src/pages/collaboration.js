/**
 * Совместная работа. Пригласивший хранит основную версию: участник отправляет свою вместе с номером
 * версии, от которой он отталкивался, получает общий итог и продолжает от него.
 */
import { SITE, VIEW_SETTINGS } from "../core/constants.js";
import { $ } from "../core/dom.js";
import { uid } from "../core/utils.js";
import { syncBody } from "../components/dialogs/sync-dialog.js";
import { describeChanges } from "../services/changes.js";
import { database } from "../services/database.js";
import { mergeProjects } from "../services/merge.js";
import { SharedFile, supportsSharedFile } from "../services/sync-file.js";
import { Peer } from "../services/sync-peer.js";
import { normalizeProject, projectValid } from "../services/validation.js";
import { Presence } from "./presence.js";

const FILE_POLL_MS = 4000;
const SEND_DELAY_MS = 150;
const KEPT_REVISIONS = 60;
const JOIN = "#join=";
const VIEW_ONLY = "Вам открыт только просмотр: проект правит пригласивший";
const FILE_AUTHOR = { name: "Общий файл", color: "#0f7285" };

export class Collaboration {
  constructor(studio) {
    this.studio = studio;
    this.peers = new Set();
    this.role = "";
    this.internet = false;
    this.file = null;
    this.presence = new Presence({
      studio,
      send: (message) => this.#tell(message),
      changed: () => this.#refresh(),
    });
    this.presence.isShown = () => this.shown;
    this.#resetPeers();
    studio.store.guard = (before, next) => (this.isViewer && !sameContent(before, next) ? VIEW_ONLY : "");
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
  /** Участнику оставили только просмотр: своё проект принимает, а правки — нет. */
  get isViewer() {
    return this.role === "guest" && Boolean(this.presence.myself?.viewer);
  }
  #resetPeers() {
    this.presence.clear();
    Object.assign(this, { role: "", invite: "", answer: "", pending: null, revision: 0, revisions: new Map(), base: null, sent: null, sentImages: new Set() });
  }

  // --- окно ---------------------------------------------------------------

  open() {
    this.studio.dialog.open({
      title: "Совместная работа", action: "Закрыть", wide: true, body: this.#body(),
      onReady: () => {
        this.shown = true;
        this.presence.unread = 0;
        this.presence.refresh();
      },
      onClose: () => (this.shown = false),
      onChange: (input) => this.#change(input),
      onEnter: (input) => input.id === "syncMessage" && (this.#actions.say(), true),
      onAct: ({ act, value }) => this.#actions[act](value),
    });
  }
  #body() {
    const { file, peers, role, invite, answer, internet, presence } = this;
    return syncBody({
      file: file?.name, peers: peers.size, role, invite, answer, internet, supportsFile: supportsSharedFile(), site: true, viewer: this.isViewer, name: this.studio.preferences.personName ?? "",
      people: [...presence.people.values()], me: presence.me, following: presence.following, chat: presence.chat, log: presence.log,
    });
  }
  #refresh() {
    if (!this.shown) return;
    this.studio.dialog.update(this.#body());
    const chat = $("syncChat");
    if (chat) chat.scrollTop = chat.scrollHeight;
  }
  #change(input) {
    if (input.id === "syncInternet") this.internet = input.checked;
    else if (input.id === "syncName") this.#rename(input.value);
    else if (input.dataset.role) {
      this.presence.people.get(input.dataset.role).viewer = input.value === "view";
      this.#sharePeople();
    }
  }
  #rename(name) {
    this.presence.rename(name);
    if (this.role === "guest") this.#tell({ type: "hello", name: this.presence.name });
    else if (this.presence.myself) {
      this.presence.myself.name = this.presence.name;
      this.#sharePeople();
    }
  }
  /** Приглашение ссылкой: код уже внутри, остаётся ответить. */
  receiveLink() {
    if (!location.hash.startsWith(JOIN)) return false;
    const code = location.hash.slice(JOIN.length);
    history.replaceState(null, "", location.pathname + location.search);
    this.open();
    $("syncJoin").value = code;
    return true;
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
      const code = $("syncJoin").value.split(JOIN).at(-1);
      if (!code.trim()) throw Error("Вставьте код приглашения");
      this.pending = this.#peer();
      this.answer = await this.pending.answer(code);
      this.role = "guest";
      this.#refresh();
    },
    peerStop: () => this.stop(),
    say: () => {
      const input = $("syncMessage");
      const { value } = input;
      input.value = "";
      this.presence.say(value);
      input.focus();
    },
    follow: (id) => this.presence.follow(id),
    kick: (id) => [...this.peers].find((peer) => peer.id === id)?.close(),
    copyLink: () => this.studio.copyText(`${location.protocol === "file:" ? SITE : location.href.split("#")[0]}${JOIN}${this.invite}`),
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
    if (this.role === "guest") peer.send({ type: "hello", name: this.presence.name });
    else {
      if (!this.role) this.presence.add(uid(), this.presence.name, true);
      this.role = "host";
      peer.id = uid();
      this.presence.add(peer.id, "Участник");
      this.#sharePeople();
      this.#publishRevision();
      this.#sendState(peer);
    }
    if (this.role === "guest") this.studio.notify("Соединение установлено");
    this.#refresh();
  }
  #closed(peer) {
    if (this.pending === peer) this.pending = null;
    if (!this.peers.delete(peer)) return;
    this.studio.notify(`Участник отключился: ${this.presence.people.get(peer.id)?.name ?? "связь прервана"}. Проект остался у вас`);
    if (this.peers.size) {
      this.presence.remove(peer.id);
      this.#sharePeople();
    } else this.#resetPeers();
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

  /** Всем, кто на связи; у пригласившего — кроме того, от кого пришло. */
  #tell(message, except) {
    for (const peer of this.peers) if (peer !== except) peer.send(message);
  }
  #sharePeople() {
    for (const peer of this.peers) peer.send({ type: "people", list: this.presence.list, you: peer.id });
    this.presence.refresh();
  }
  #log(id, before, after) {
    const lines = describeChanges(before, after);
    if (!lines.length) return;
    this.presence.note(id, lines);
    this.#tell({ type: "note", who: id, lines });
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
      const before = this.revisions.get(this.revision);
      if (before) this.#log(this.presence.me, before, this.store.committed);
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
    if (this.#social(peer, message)) return;
    if (message.type !== "state" && message.type !== "edit") return;
    const theirs = normalizeProject(projectValid(message.project));
    if (this.role === "host" && message.type === "edit") this.#acceptEdit(peer, theirs, message.base);
    else if (this.role === "guest" && message.type === "state") this.#acceptState(theirs, message);
  }
  /** Люди, курсоры, чат и журнал. Имя отправителя ставит пригласивший, поэтому выдать себя за другого нельзя. */
  #social(peer, message) {
    const host = this.role === "host";
    const who = host ? peer.id : message.who;
    const { presence } = this;
    switch (message.type) {
      case "hello":
        if (host && typeof message.name === "string") {
          const isNew = presence.people.get(who).name === "Участник";
          presence.people.get(who).name = message.name.trim().slice(0, 40) || "Участник";
          this.#sharePeople();
          if (isNew) this.studio.notify(`Участник подключился: ${presence.people.get(who).name}`);
        }
        break;
      case "people": if (!host) presence.receivePeople(message.list, message.you); break;
      case "pulse": presence.receivePulse(who, message); break;
      case "chat": presence.receiveChat(who, message.text); break;
      case "note": if (!host) presence.note(who, message.lines); break;
      default: return false;
    }
    if (host && ["pulse", "chat"].includes(message.type)) this.#tell({ ...message, who }, peer);
    return true;
  }
  #acceptEdit(peer, theirs, revision) {
    const before = this.store.committed;
    if (!this.presence.people.get(peer.id)?.viewer) {
      this.#apply(mergeProjects(this.revisions.get(revision) ?? before, before, theirs).project);
      this.#log(peer.id, before, this.store.committed);
    }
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
        const before = this.store.committed;
        this.#apply(mergeProjects(this.fileBase, before, theirs).project);
        this.presence.write(FILE_AUTHOR, describeChanges(before, this.store.committed));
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
