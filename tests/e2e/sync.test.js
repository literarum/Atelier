/** Совместная работа двух браузеров напрямую и через общий файл. */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { BROWSER, act, inStudio, launch, openStudio, project, run } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());

async function connect(host, guest) {
  // Перекрытое окно Firefox не рисует, и кнопка в нём не считается готовой к нажатию.
  await host.bringToFront();
  await run(host, "sync");
  await act(host, "peerInvite").click();
  const invite = await host.locator("#syncInvite").inputValue();
  await guest.bringToFront();
  await run(guest, "sync");
  await guest.locator("#syncJoin").fill(invite);
  await act(guest, "peerJoin").click();
  const answer = await guest.locator("#syncReply").inputValue();
  await host.bringToFront();
  await host.locator("#syncAnswer").fill(answer);
  await act(host, "peerFinish").click();
  await host.locator("#dialog").getByText("Подключено участников: 1").waitFor();
  await guest.locator("#dialog").getByText("Вы подключены").waitFor();
  for (const page of [host, guest]) {
    await page.bringToFront();
    await page.locator("#dialogConfirm").click();
  }
}
const rename = (page, index, name) => inStudio(page, ({ store }, [i, value]) => void store.commit((p) => void (p.rooms[i].name = value)), [index, name]);
const names = async (page) => (await project(page)).rooms.map((r) => r.name);
async function waitNames(page, ...wanted) {
  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    const found = await names(page);
    if (wanted.every((name) => found.includes(name))) return;
    await page.waitForTimeout(100);
  }
  assert.fail(`не дождались: ${wanted}; есть: ${await names(page)}`);
}

test("двое правят один проект: правки приходят обоим, адрес не передаётся", { skip: BROWSER === "webkit" && "Playwright WebKit для Linux собран без WebRTC" }, async () => {
  const [host, guest] = [await openStudio(env), await openStudio(env)];
  await inStudio(host, ({ store }) => void store.commit((p) => void (p.meta.address = "Секретный адрес")));
  await connect(host, guest);
  assert.ok(!JSON.stringify(await project(guest)).includes("Секретный"));
  await rename(host, 0, "Кабинет");
  await waitNames(guest, "Кабинет");
  await rename(guest, 1, "Гардероб");
  await waitNames(host, "Гардероб");
  // Одновременные правки разных комнат не затирают друг друга.
  await Promise.all([rename(host, 2, "Зал"), rename(guest, 3, "Столовая")]);
  for (const page of [host, guest]) await waitNames(page, "Кабинет", "Гардероб", "Зал", "Столовая");
  assert.deepEqual(await names(host), await names(guest));
  // Отмена у одного возвращает только его правку.
  await guest.keyboard.press("Control+z");
  await guest.waitForTimeout(600);
  assert.ok((await names(host)).includes("Зал"));
  assert.ok(!(await names(host)).includes("Столовая"));
  assert.equal((await project(host)).meta.address, "Секретный адрес", "у хозяина адрес остаётся");
  await guest.goto("about:blank");
  await host.waitForFunction(() => /отключился/.test(document.querySelector("#toastText").textContent), null, { timeout: 15000 });
  assert.deepEqual(host.problems, []);
  await host.context().close();
});

test("участники видят друг друга: имена, выделение, чат, замечания, журнал и просмотр без правок", { skip: BROWSER === "webkit" && "Playwright WebKit для Linux собран без WebRTC" }, async () => {
  const [host, guest] = [await openStudio(env), await openStudio(env)];
  for (const [page, name] of [[host, "Аня"], [guest, "Борис Котов"]]) await inStudio(page, (studio, value) => studio.savePreference("personName", value), name);
  await connect(host, guest);
  const people = (page) => inStudio(page, ({ collaboration }) => collaboration.presence.list.map((p) => p.name).sort());
  assert.deepEqual(await people(host), ["Аня", "Борис Котов"]);
  assert.deepEqual(await people(guest), ["Аня", "Борис Котов"]);
  assert.equal(await host.locator("#people .avatar").textContent(), "БК");
  // Выделение и курсор одного видны на плане другого.
  const chosen = await inStudio(guest, (studio) => {
    const [object] = studio.store.data.objects;
    studio.select({ kind: "object", id: object.id });
    studio.collaboration.presence.point({ x: 1.5, y: 2 });
    return object.id;
  });
  await host.waitForTimeout(400);
  const seen = await inStudio(host, ({ plan }) => plan.people.map(({ at, selection }) => ({ at, id: selection?.id })));
  assert.deepEqual(seen, [{ at: [1.5, 2], id: chosen }]);
  // Замечание приходит вместе с проектом, правка попадает в журнал с именем автора.
  await inStudio(guest, ({ edits }) => {
    edits.placeComment(null, [1, 1]);
    edits.changeField("text", "Сдвинуть розетку");
  });
  await host.waitForTimeout(800);
  const [comment] = (await project(host)).comments;
  assert.equal(comment.text, "Сдвинуть розетку");
  assert.equal(comment.author, "Борис Котов");
  assert.ok((await inStudio(host, ({ collaboration }) => collaboration.presence.log.map((l) => `${l.name}: ${l.text}`))).some((l) => /^Борис Котов: Добавлено: замечание/.test(l)));
  // Сообщение в чат: Enter отправляет, окно остаётся открытым.
  await run(guest, "sync");
  await guest.locator("#syncMessage").fill("Привет!");
  await guest.locator("#syncMessage").press("Enter");
  await guest.locator("#syncChat").getByText("Привет!").waitFor();
  assert.ok(await guest.locator("#dialog").isVisible());
  await host.waitForFunction(() => /Борис Котов: Привет!/.test(document.querySelector("#toastText").textContent));
  // Просмотр: правка гостя отклоняется у него и не доходит до пригласившего.
  await run(host, "sync");
  await host.locator("[data-role]").selectOption("view");
  await guest.locator("#dialog").getByText("Вам открыт просмотр").waitFor();
  const before = await names(host);
  assert.match(await inStudio(guest, ({ store }) => store.commit((p) => void (p.rooms[0].name = "Чужое")).error), /просмотр/);
  await guest.waitForTimeout(400);
  assert.deepEqual(await names(host), before);
  assert.deepEqual([...host.problems, ...guest.problems], []);
  for (const page of [host, guest]) await page.context().close();
});

test("неверный код приглашения объясняется", async () => {
  const page = await openStudio(env);
  await run(page, "sync");
  await page.locator("#syncJoin").fill("не код");
  await act(page, "peerJoin").click();
  await page.waitForFunction(() => document.querySelector("#dialogError").textContent.length > 5);
  await page.context().close();
});

test("общий файл: правки двух устройств сходятся", { skip: BROWSER !== "chromium" && "File System Access есть только в Chromium" }, async () => {
  const page = await openStudio(env);
  await inStudio(page, ({ store }) => void store.commit((p) => void (p.meta.address = "Секретный адрес")));
  // Диалог выбора файла автоматизировать нельзя, поэтому вместо него — файл из частного хранилища браузера.
  await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const handle = await root.getFileHandle("shared.json", { create: true });
    window.showSaveFilePicker = async () => handle;
    window.showOpenFilePicker = async () => [handle];
  });
  await run(page, "sync");
  await act(page, "fileCreate").click();
  await page.locator("#dialog").getByText("shared.json").waitFor();
  await page.locator("#dialogConfirm").click();
  await rename(page, 0, "Кабинет");
  await page.waitForFunction(async () => {
    const root = await navigator.storage.getDirectory();
    return (await (await (await root.getFileHandle("shared.json")).getFile()).text()).includes("Кабинет");
  }, null, { timeout: 12000, polling: 500 });
  assert.ok(!(await page.evaluate(async () => (await (await (await navigator.storage.getDirectory()).getFileHandle("shared.json")).getFile()).text())).includes("Секретный"));
  await page.evaluate(async () => {
    const handle = await (await navigator.storage.getDirectory()).getFileHandle("shared.json");
    const text = (await (await handle.getFile()).text()).replace("Гостиная", "Зал");
    const stream = await handle.createWritable();
    await stream.write(text);
    await stream.close();
  });
  await waitNames(page, "Зал", "Кабинет");
  assert.equal((await project(page)).meta.address, "Секретный адрес");
  assert.deepEqual(page.problems, []);
  await page.context().close();
});
