/** Состояния интерфейса, общие для проверок доступности и раскладки. */
import { inStudio, loadScene } from "./helpers.js";

/** Состояния, в которых интерфейс проверяется целиком. */
export const STATES = {
  обзор: async () => {},
  "выбран предмет": (page) => select(page, "object"),
  "выбран проём": (page) => select(page, "opening"),
  "выбрано помещение": (page) => select(page, "room"),
  каталог: (page) => openLibrary(page),
  слои: async (page) => {
    await openLibrary(page);
    await page.getByRole("tab", { name: "Слои" }).click();
  },
  проект: async (page) => {
    await openLibrary(page);
    await page.getByRole("tab", { name: "Проект" }).click();
  },
  // Обставленная квартира даёт семизначные суммы и предупреждение о строках без цены.
  смета: async (page) => {
    await inStudio(page, (studio) => {
      studio.projects.demo();
      studio.dialog.close();
      studio.toast.hide();
    });
    await budget(page);
  },
  ремонт: async (page) => {
    await openLibrary(page);
    await page.getByRole("tab", { name: "Ремонт" }).click();
  },
  // На самых узких экранах кнопка справки есть только на вкладке «Проект».
  справка: (page) => inStudio(page, (studio) => studio.commands.run("help")),
  форма: async (page) => {
    if (await page.locator("#inspectorToggle").isVisible()) await page.locator("#inspectorToggle").click();
    await page.getByRole("button", { name: "Помещение по размерам" }).click();
  },
};
const command = (name) => (page) => inStudio(page, (studio, key) => studio.commands.run(key), name);

const budget = (page) => page.locator('[data-view="budget"]').click();
const inspector = (action) => async (page) => {
  await inStudio(page, action);
  if (await page.locator("#inspectorToggle").isVisible() && (await page.locator("#inspectorToggle").getAttribute("aria-expanded")) !== "true") {
    await page.locator("#inspectorToggle").click();
  }
};

/** Окна и панели, которые открываются поверх редактора. */
export const DIALOGS = {
  "мои проекты": command("projects"),
  "новый проект": command("newProject"),
  обмер: command("survey"),
  "сети и крепёж": command("networks"),
  "список креплений": command("mountList"),
  "AR и обмер": command("ar"),
  автообзор: async (page) => {
    await page.locator('.segment [data-view="scene"]').click();
    await loadScene(page);
    await inStudio(page, (studio) => studio.commands.run("tour"));
    await page.locator("#tour-pace, #dialogBody").first().waitFor();
  },
  прайс: (page) => inStudio(page, (studio) => studio.finance.openPrices()),
  "мастерская кухни": (page) => inStudio(page, (studio) => void studio.commands.workshops.create("kitchen")),
  "мастерская потолка": async (page) => {
    await select(page, "room");
    await inStudio(page, (studio) => void studio.commands.run("ceiling"));
    await page.locator("#dialog[open]").waitFor();
  },
  "свой чертёж": command("underlay"),
  материалы: command("estimate"),
  "смета по строкам": async (page) => {
    await budget(page);
    await page.locator('#budgetView [data-act="expand"]').click();
  },
  закупка: async (page) => {
    await budget(page);
    await page.locator('#budgetView [data-act="showMissing"]').click();
  },
  "строка сметы": (page) => inStudio(page, (studio) => studio.finance.openLine(studio.finance.cost.lines.find((l) => l.source === "guide" && l.ref?.kind === "object").key)),
  "настройки сметы": (page) => inStudio(page, (studio) => studio.finance.openSettings()),
  "своя строка": async (page) => {
    await budget(page);
    await page.locator('#budgetView [data-act="addExtra"]').click();
  },
  проверка: command("diagnose"),
  перепланировка: command("renovation"),
  PDF: command("pdf"),
  версии: command("versions"),
  ссылка: command("share"),
  "совместная работа": command("sync"),
  "свой предмет": (page) => inStudio(page, (studio) => studio.commands.editCustomItem(null)),
  знакомство: command("onboarding"),
  приветствие: (page) => inStudio(page, (studio) => {
    studio.files.reset();
    document.querySelector("#dialogConfirm").click();
    studio.commands.run("onboarding");
  }),
  "пустой план": (page) => inStudio(page, (studio) => {
    studio.files.reset();
    document.querySelector("#dialogConfirm").click();
  }),
  "выбрана стена": inspector(async (studio) => {
    const { allWalls } = await import(new URL("src/services/walls.js", document.baseURI));
    studio.select({ kind: "wall", id: allWalls(studio.store.data)[0].id });
  }),
  "кухня из модулей": inspector((studio) => {
    studio.edits.addObject("kitchenrun");
    studio.toast.hide();
  }),
  "мастерская мебели": (page) => inStudio(page, (studio) => void studio.commands.workshops.create("cabinet")),
  "мастерская столешниц": (page) => inStudio(page, (studio) => void studio.commands.workshops.create("worktop")),
  "выбор материала": async (page) => {
    await select(page, "room");
    await page.locator('#inspectorBody [data-action="material"]').first().click();
  },
  "несколько предметов": inspector((studio) => studio.select({ kind: "group", ids: studio.store.data.objects.slice(0, 3).map((o) => o.id) })),
  "инструмент стены": (page) => page.locator('.tool[data-tool="wall"]').click(),
  "точные размеры": async (page) => {
    await select(page, "object");
    await inStudio(page, (studio) => studio.commands.run("size"));
  },
  "размеры квартиры": command("size"),
  калибровка: command("calibrate"),
  "сдвиг границы": command("boundary"),
  "дверь по координатам": command("addOpening"),
  "размер по координатам": command("addMeasurement"),
  "ведомость проёмов": command("openingSchedule"),
  обновления: command("updates"),
  точки: async (page) => {
    await command("networks")(page);
    await page.locator('#dialog [data-act="add"]').click();
    await page.locator('#dialog [data-id="points"]').click();
  },
  трубы: async (page) => {
    await command("networks")(page);
    await page.locator('#dialog [data-id="pipes"]').click();
  },
  сравнение: async (page) => {
    await inStudio(page, (studio) => studio.projects.demo());
    await command("projects")(page);
    await page.locator('#dialog [data-act="compare"]').click();
  },
  "удаление помещения": async (page) => {
    await select(page, "room");
    await inStudio(page, (studio) => studio.commands.run("remove"));
  },
  очистка: command("reset"),
  "остекление балкона": (page) => inStudio(page, async (studio) => {
    const { glazing } = await import(new URL("src/services/walls.js", document.baseURI));
    const balcony = studio.store.data.rooms.find((room) => room.kind === "balcony");
    studio.store.commit((project) => void (project.rooms.find((room) => room.id === balcony.id).shell = { glass: "warm" }));
    studio.commands.run("glazing", { value: glazing({ ...studio.store.data, openings: [] })[0].glazing });
  }),
  "столешница предмета": async (page) => {
    await inStudio(page, (studio) => {
      studio.edits.addObject("kitchenrun");
      studio.toast.hide();
      studio.commands.run("worktop");
    });
    await page.locator("#dialog[open]").waitFor();
  },
  "материал предмета": async (page) => {
    await select(page, "object");
    await page.locator('#inspectorBody [data-action="material"]').first().click();
  },
  "выбран свет": inspector((studio) => {
    studio.edits.addObject("chandelier");
    studio.toast.hide();
  }),
  "меню инструментов": (page) => page.locator("#toolMore").click(),
  "свет в 3D": async (page) => {
    await page.locator('.segment [data-view="scene"]').click();
    await loadScene(page);
    await page.locator("#lightToggle").click();
  },
};
export async function select(page, kind) {
  if (await page.locator("#inspectorToggle").isVisible()) await page.locator("#inspectorToggle").click();
  await page.locator(`#inspectorBody [data-kind="${kind}"]`).first().click();
}
export async function openLibrary(page) {
  if (await page.locator("#libraryToggle").isVisible()) await page.locator("#libraryToggle").click();
}
export const everyState = (sizes, check, states = STATES) =>
  sizes.flatMap(([width, height]) => Object.entries(states).map(([name, prepare]) => () => check(width, height, name, prepare)));
/** Панели и окна доехали. Фиксированной паузы мало: в Firefox и WebKit без видеокарты анимация запаздывает. */
export async function settle(page) {
  await page.waitForTimeout(450);
  // Анимация может начаться позже проверки, поэтому покой должен продержаться пять кадров, а открытое окно — стать непрозрачным.
  await page.waitForFunction(() => {
    const still = document.getAnimations().every((a) => a.playState !== "running" || a.effect.getComputedTiming().iterations === Infinity);
    const solid = [...document.querySelectorAll("dialog[open]")].every((d) => getComputedStyle(d).opacity === "1");
    globalThis.stillFrames = still && solid ? (globalThis.stillFrames ?? 0) + 1 : 0;
    if (globalThis.stillFrames < 5) return false;
    globalThis.stillFrames = 0;
    return true;
  }, null, { polling: "raf" });
}

