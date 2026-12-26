/**
 * Прямое соединение двух браузеров (WebRTC). Сервера-посредника нет, поэтому приглашение и ответ
 * люди передают сами. Большие сообщения режутся на части: канал ограничивает размер одной.
 */
import { uid } from "../core/utils.js";
import { packText, unpackText } from "./share.js";

const STUN = [{ urls: "stun:stun.l.google.com:19302" }];
const CHUNK = 16000;
const GATHER_MS = 4000;
const MAX_MESSAGE = 40 * 1024 * 1024;
const BUFFER_LIMIT = 4 * 1024 * 1024;

export class Peer {
  /** @param handlers {{onOpen(peer), onMessage(peer, message), onClose(peer)}} */
  constructor(handlers, { internet = false } = {}) {
    if (!globalThis.RTCPeerConnection) throw Error("Этот браузер не поддерживает прямое соединение");
    Object.assign(this, { handlers, incoming: new Map(), channel: null, closed: false, queue: Promise.resolve() });
    this.connection = new RTCPeerConnection({ iceServers: internet ? STUN : [] });
    this.connection.addEventListener("connectionstatechange", () => ["failed", "closed"].includes(this.connection.connectionState) && this.close());
  }
  get isOpen() {
    return this.channel?.readyState === "open";
  }

  async invite() {
    this.#use(this.connection.createDataChannel("project"));
    await this.connection.setLocalDescription();
    return this.#code();
  }
  async answer(code) {
    this.connection.addEventListener("datachannel", ({ channel }) => this.#use(channel));
    await this.connection.setRemoteDescription(await description(code, "offer"));
    await this.connection.setLocalDescription();
    return this.#code();
  }
  async accept(code) {
    await this.connection.setRemoteDescription(await description(code, "answer"));
  }

  /** Код содержит все найденные адреса, поэтому сначала дожидаемся окончания поиска. */
  async #code() {
    if (this.connection.iceGatheringState !== "complete") {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, GATHER_MS);
        this.connection.addEventListener("icegatheringstatechange", () => {
          if (this.connection.iceGatheringState !== "complete") return;
          clearTimeout(timer);
          resolve();
        });
      });
    }
    return packText(JSON.stringify(this.connection.localDescription));
  }
  #use(channel) {
    this.channel = channel;
    channel.addEventListener("open", () => this.handlers.onOpen(this));
    channel.addEventListener("close", () => this.close());
    channel.addEventListener("message", ({ data }) => this.#receive(data));
  }
  #receive(data) {
    try {
      const { id, index, count, part } = JSON.parse(data);
      if (![index, count].every(Number.isInteger) || index < 0 || index >= count || count * CHUNK > MAX_MESSAGE || typeof part !== "string") return;
      const parts = this.incoming.get(id) ?? [];
      parts[index] = part;
      this.incoming.set(id, parts);
      if (index !== count - 1) return;
      // Канал упорядочен: последняя часть приходит последней.
      this.incoming.delete(id);
      this.handlers.onMessage(this, JSON.parse(parts.join("")));
    } catch (error) {
      console.info("Непонятное сообщение от участника пропущено:", error.message);
    }
  }
  /** Сообщения уходят по очереди: части двух разных сообщений не должны опережать друг друга. */
  send(message) {
    this.queue = this.queue.then(() => this.#transmit(JSON.stringify(message))).catch(() => this.close());
  }
  async #transmit(text) {
    const count = Math.max(1, Math.ceil(text.length / CHUNK));
    const id = uid();
    for (let index = 0; index < count; index++) {
      while (this.isOpen && this.channel.bufferedAmount > BUFFER_LIMIT) await new Promise((resolve) => setTimeout(resolve, 20));
      if (!this.isOpen) return;
      this.channel.send(JSON.stringify({ id, index, count, part: text.slice(index * CHUNK, (index + 1) * CHUNK) }));
    }
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.channel?.close();
    this.connection.close();
    this.handlers.onClose(this);
  }
}

async function description(code, type) {
  let value;
  try {
    value = JSON.parse(await unpackText(code.trim()));
  } catch {
    throw Error("Код не читается. Скопируйте его целиком");
  }
  if (value?.type !== type || typeof value.sdp !== "string") throw Error(type === "offer" ? "Это не приглашение, а ответ. Он вставляется у пригласившего" : "Это не ответ, а приглашение. Его вставляет второй участник");
  return value;
}
