// Только для проверки в симуляторе: нажимает то, что нажал бы человек, и пишет ход в журнал приложения.
const say = (text) => webkit.messageHandlers.probe.postMessage(String(text));
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
localStorage.atelier8_preferences_v1 = JSON.stringify({ welcomed: true, quality: "low" });
addEventListener("error", (e) => say(`ошибка страницы: ${e.message}`));
addEventListener("unhandledrejection", (e) => say(`ошибка страницы: ${e.reason?.message}`));
addEventListener("DOMContentLoaded", async () => {
  const start = performance.now();
  while (!document.querySelector("#planScale")?.textContent) await pause(200);
  say(`план готов: ${Math.round(performance.now() - start)} мс, лидар: ${atelierShell.lidar}`);
  while (!document.querySelector("#boot")?.hidden && performance.now() - start < 120000) await pause(200);
  say(`загрузка закончена: ${Math.round(performance.now() - start)} мс`);
  const gl = document.createElement("canvas").getContext("webgl2");
  say(`видеокарта: ${gl?.getParameter(gl.RENDERER)}`);
  const refused = new Promise((done) => addEventListener("atelier:scan", ({ detail }) => done(detail.error), { once: true }));
  webkit.messageHandlers.atelier.postMessage({ action: "scan" });
  say(`ответ на запрос скана: ${await Promise.race([refused, pause(8000).then(() => "нет ответа")])}`);
  await pause(1500);
  dispatchEvent(new CustomEvent("atelier:scan", { detail: { json: JSON.stringify(SCAN) } }));
  await pause(5000);
  say(`после скана: ${document.body.innerText.includes("Скан квартиры") ? "проект «Скан квартиры» открыт" : "проект не открылся"}`);
  await pause(9000);
  const link = Object.assign(document.createElement("a"), { download: "проверка.json", href: URL.createObjectURL(new Blob(["{}"], { type: "application/json" })) });
  document.body.append(link);
  link.click();
  await pause(4000);
  say("конец");
});
