/** Смета в редакторе: одна цена меняет итог везде, где она видна. */
import assert from "node:assert/strict";
import { after, before } from "node:test";
import { act, download, inStudio, launch, project, run, scenarios, toast } from "./helpers.js";

let env;
before(async () => (env = await launch()));
after(() => env.close());
const scenario = scenarios(() => env);

const demo = (page) => inStudio(page, (studio) => {
  studio.projects.demo();
  studio.dialog.close();
  studio.toast.hide();
});
const open = (page) => page.locator('[data-view="budget"]').click();
const digits = (text) => Number(text.replace(/[^\d-]/g, ""));
const total = async (page) => digits(await page.locator(".budget__sum").textContent());
const cost = (page) => inStudio(page, (studio) => {
  const { total: all, sum, paid, missing, left, rest } = studio.finance.cost;
  return { total: all, sum, paid, missing, left, rest };
});
const find = (page, text) => page.locator("#budgetSearch").fill(text);
const row = (page, name) => page.locator(".cost-line", { hasText: name });

scenario("цена в строке меняет итог, панель свойств и закупку; отмена возвращает", {}, async (page) => {
  await demo(page);
  await open(page);
  const start = await total(page);
  assert.equal(start, (await cost(page)).total);
  await find(page, "матовая краска белый");
  assert.ok(await page.locator(".cost-line").count() > 1);
  const price = page.locator(".cost-line input").first();
  assert.equal(await price.inputValue(), "", "ориентир не выдаёт себя за введённую цену");
  assert.match(await price.getAttribute("placeholder"), /^\d+$/);
  await price.fill("2000");
  await price.press("Enter");
  assert.match(await toast(page), /Цена применена к \d+ строк/);
  const changed = await total(page);
  assert.ok(changed > start);
  assert.equal(digits(await page.locator("#inspectorBody .cost-section .label span").textContent()), changed, "обзор показывает тот же итог");
  assert.equal(await page.locator(".cost-line input").nth(1).inputValue(), "2000", "цена действует во всех комнатах");
  await page.locator('[data-act="group"][data-value="buy"]').click();
  assert.equal(await page.locator(".cost-line").count(), 1, "в закупке это одна позиция");
  await page.locator('.topbar [data-command="undo"]').click();
  assert.equal(await total(page), start);
});

scenario("строка ведёт к предмету, предмет — к строке, инструмент — обратно к плану", {}, async (page) => {
  await demo(page);
  await open(page);
  await find(page, "диван");
  await row(page, "Диван").locator(".cost-line__name").click();
  assert.equal(await page.locator("#inspectorTitle").textContent(), "Диван на высоких ножках");
  assert.equal(await row(page, "Диван").getAttribute("aria-current"), "true");
  const shown = digits(await page.locator("#inspectorBody .row__sum").first().textContent());
  await page.locator('#inspectorBody [data-action="costLine"]').first().click();
  await page.locator("#cost-price").fill("51000");
  await page.locator("#dialogConfirm").click();
  assert.notEqual(shown, 51000);
  assert.equal(digits(await page.locator("#inspectorBody .row__sum").first().textContent()), 51000);
  await row(page, "Диван").locator('[data-act="line"]').click();
  await act(page, "show").click();
  assert.equal(await page.locator("#stage").getAttribute("data-layout"), "split");
  assert.equal(await page.locator("#planCanvas").isVisible(), true);
  await inStudio(page, (studio) => studio.select({ kind: "object", id: studio.store.data.objects.find((o) => o.modules).id }));
  await page.locator('#inspectorBody [data-action="costSelection"]').click();
  assert.equal(await page.locator("#stage").getAttribute("data-layout"), "budget");
  assert.equal(await page.locator(".budget__group").count(), 2, "у кухни строки в разделах «Кухня» и «Техника»");
  await page.locator('[data-act="everything"]').click();
  assert.ok(await page.locator(".budget__group").count() > 5);
  await page.locator('.tool[data-tool="wall"]').click();
  assert.equal(await page.locator("#stage").getAttribute("data-layout"), "split");
});

scenario("окно строки: область цены, ссылка, оплата; всё переживает перезагрузку", {}, async (page) => {
  await demo(page);
  await open(page);
  await find(page, "инженерная доска");
  await page.locator('.cost-line [data-act="line"]').first().click();
  await page.locator("#cost-price").fill("6000");
  await page.locator("#cost-scope").selectOption("family");
  await page.locator("#cost-link").fill("javascript:alert(1)");
  await page.locator("#dialogConfirm").click();
  assert.match(await page.locator("#dialogError").textContent(), /Ссылка/);
  await page.locator("#cost-link").fill("example.com/doska");
  await page.locator("#dialogConfirm").click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
  assert.deepEqual((await project(page)).budget.rates, { "m:board": { price: 6000, link: "https://example.com/doska" } });
  await page.locator('.cost-line [data-act="line"]').first().click();
  await page.locator("#cost-status").selectOption("paid");
  await page.locator("#dialogConfirm").click();
  const { paid } = await cost(page);
  assert.ok(paid > 0);
  assert.equal(await page.locator(".cost-line__badge").first().textContent(), "Оплачено");
  // Без цены оплату подтвердить нельзя: сумму взять неоткуда.
  await find(page, "картина горизонтальная");
  await page.locator('.cost-line [data-act="line"]').first().click();
  await page.locator("#cost-status").selectOption("paid");
  await page.locator("#dialogConfirm").click();
  assert.match(await page.locator("#dialogError").textContent(), /сколько оплачено/);
  await page.locator("#cost-paid").fill("4200");
  await page.locator("#dialogConfirm").click();
  await page.locator("#dialog").waitFor({ state: "hidden" });
  assert.equal((await cost(page)).paid, paid + 4200);
  // Аванс — это ещё не вся сумма: отметка «Оплачено» закрывает строку целиком, возврат к плану стирает оплату.
  await find(page, "диван");
  const sofa = async (change) => {
    await page.locator('.cost-line [data-act="line"]').first().click();
    await change();
    await page.locator("#dialogConfirm").click();
    await page.locator("#dialog").waitFor({ state: "hidden" });
    return (await cost(page)).paid - paid - 4200;
  };
  assert.equal(await sofa(() => page.locator("#cost-paid").fill("5000")), 5000);
  assert.ok(await sofa(() => page.locator("#cost-status").selectOption("paid")) > 5000);
  assert.equal(await sofa(() => page.locator("#cost-status").selectOption("plan")), 0);
  await inStudio(page, (studio) => studio.autosave.flush());
  const saved = await cost(page);
  await page.reload();
  await page.locator('[data-view="budget"]').waitFor();
  assert.deepEqual(await cost(page), saved);
});

scenario("настройки, лимит, свои строки и удаление с возвратом", {}, async (page) => {
  await demo(page);
  await open(page);
  await page.locator('#budgetView [data-act="settings"]').first().click();
  await page.locator("#budget-limit").fill("100000");
  await page.locator("#budget-reserve").fill("0");
  await page.locator("#budget-works").uncheck();
  await page.locator("#section-finish").uncheck();
  await page.locator("#dialogConfirm").click();
  assert.match(await page.locator(".budget__facts .is-over").textContent(), /Сверх лимита/);
  assert.match(await page.locator('.budget__toggle[data-id="finish"]').textContent(), /не входит в итог/);
  const { total: start } = await cost(page);
  await page.locator('#budgetView [data-act="addExtra"]').click();
  await page.locator("#dialogConfirm").click();
  assert.match(await page.locator("#dialogError").textContent(), /Напишите/);
  await page.locator("#extra-name").fill("Доставка мебели");
  await page.locator("#extra-qty").fill("2");
  await page.locator("#extra-price").fill("1500");
  await page.locator("#dialogConfirm").click();
  assert.equal(await total(page), start + 3000);
  await page.locator('.budget__toggle[data-id="other"]').click();
  await row(page, "Доставка мебели").locator('[data-act="line"]').click();
  await act(page, "edit").click();
  await page.locator("#extra-qty").fill("3");
  await page.locator("#dialogConfirm").click();
  assert.equal(await total(page), start + 4500);
  await row(page, "Доставка мебели").locator('[data-act="line"]').click();
  await act(page, "remove").click();
  assert.equal(await total(page), start);
  await page.locator("#toastAction").click();
  assert.equal(await total(page), start + 4500);
});

scenario("цена в выборе материала и стоимость в мастерских — из той же сметы", {}, async (page) => {
  await demo(page);
  await inStudio(page, (studio) => studio.select({ kind: "room", id: studio.store.data.rooms[0].id }));
  await page.locator('#inspectorBody [data-target="floor"]').click();
  await page.locator("#pick-price").fill("4321");
  await page.locator("#pick-price").press("Tab");
  await page.locator("#pickerConfirm").click();
  assert.ok(Object.values((await project(page)).budget.rates).some((r) => r.price === 4321));
  await run(page, "clearSelection");
  await inStudio(page, (studio) => void studio.commands.workshops.create("cabinet"));
  await page.locator('#dialog [data-act="tab"][data-value="cut"]').click();
  assert.match(await page.locator("#dialogBody .stats__total").textContent(), /Итого.*₽/s);
  await page.locator("#dialogClose").click();
  await inStudio(page, (studio) => void studio.commands.workshops.create("worktop"));
  await page.locator('#dialog [data-act="tab"][data-value="result"]').click();
  assert.match(await page.locator("#dialogBody .stats__total").textContent(), /Итого.*₽/s);
});

scenario("файлы сметы, ссылка и сравнение вариантов", {}, async (page) => {
  await demo(page);
  await inStudio(page, (studio) => studio.edits.commit((p) => void (p.budget = { limit: 777000 })));
  await open(page);
  const csv = await download(page, () => page.locator('#budgetView [data-act="csv"]').click());
  assert.equal(csv.name, "atelier8-budget.csv");
  assert.match(csv.body.toString(), new RegExp(`"Итого";"${(await cost(page)).total}"`));
  const pdf = await download(page, () => page.locator('#budgetView [data-act="pdf"]').click());
  assert.equal(pdf.name, "atelier8-budget.pdf");
  assert.equal(pdf.body.subarray(0, 5).toString(), "%PDF-");
  assert.ok((pdf.body.toString("latin1").match(/\/Type ?\/Page\b/g) ?? []).length > 1, "длинная смета занимает несколько листов");
  await run(page, "share");
  const short = await page.locator("#shareLink").inputValue();
  await page.locator("#shareBudget").check();
  await page.waitForFunction((old) => document.querySelector("#shareLink").value !== old, short);
  assert.equal(await page.locator("#shareBudget").isChecked(), true);
  const read = (link) => page.evaluate(`import(new URL("src/services/share.js", document.baseURI)).then((m) => m.readSharedProject(new URL(${JSON.stringify(link)}).hash)).then((p) => p.budget ?? null)`);
  assert.equal(await read(short), null);
  assert.deepEqual(await read(await page.locator("#shareLink").inputValue()), { limit: 777000 });
  await page.locator("#dialogClose").click();
  await inStudio(page, (studio) => studio.dialog.isOpen || studio.projects.open());
  await act(page, "variant").click();
  await run(page, "projects");
  await act(page, "compare").first().click();
  await page.locator("#dialogBody", { hasText: "Смета с резервом" }).waitFor();
});
