/** Смета в редакторе: связывает экран «Смета», окна цен, панель свойств и мастерские с одним расчётом. */
import { LIMITS, STORAGE_KEYS } from "../core/constants.js";
import { $ } from "../core/dom.js";
import { plural, uid } from "../core/utils.js";
import { extraDialog, lineDialog, settingsDialog } from "../components/budget/budget-dialogs.js";
import { budgetSheets } from "../components/budget/budget-sheet.js";
import { priceDialog } from "../components/budget/price-dialog.js";
import { BudgetView } from "../components/budget/budget-view.js";
import { describeSelection } from "../components/inspector/panels.js";
import { BUDGET_DEFAULTS, NORMS } from "../data/budget-options.js";
import { addExtra, changeExtra, dropLine, removeExtra, setBudget, setLine, setRate, setStatus } from "../services/budget-edit.js";
import { clearPrices, fillFromGuide, importPrices, priceCsv, priceRows, scalePrices, startFromZero } from "../services/price-list.js";
import { budgetCsv } from "../services/budget-files.js";
import { budgetOf, compute, costOf, familyOf, linesFor, quote, unitCost } from "../services/cost.js";
import { downloadBlob, downloadText } from "../services/download.js";
import { imagePdf, sheetImage } from "../services/pdf.js";
import { materialUnit, normsOf } from "../services/quantities.js";
import { cabinetLines, worktopLines } from "../services/quantities-items.js";
import { zoneKey } from "../services/zones.js";

const PLAIN = { section: "furniture", room: "", ref: null, place: "" };

export class Finance {
  constructor(studio) {
    this.studio = studio;
    this.view = new BudgetView($("budgetView"), {
      setPrice: (line, value) => this.setPrice(line, value),
      openLine: (key) => this.openLine(key),
      select: (ref) => studio.select(ref),
      settings: () => this.openSettings(),
      prices: () => this.openPrices(),
      addExtra: () => this.#editExtra(null),
      csv: () => this.exportCsv(),
      pdf: () => this.exportPdf(),
    });
  }
  get data() {
    return this.studio.store.committed;
  }
  get cost() {
    return costOf(this.data);
  }
  /** Помещения, к которым относятся строки: ключ зоны → название. */
  get names() {
    const names = new Map(this.data.rooms.filter((r) => r.label !== false).map((r) => [zoneKey(r), r.name]));
    for (const room of this.data.rooms) if (!names.has(zoneKey(room))) names.set(zoneKey(room), room.name);
    return names;
  }
  /** Скрытый экран не пересчитывается. */
  update() {
    if (this.studio.view === "budget") this.view.show(this.cost, this.studio.store.selection, { names: this.names });
  }
  open() {
    this.studio.setView("budget");
  }
  /** Смета только по выделенному. */
  openSelection() {
    const { selection, selected } = this.studio.store;
    if (!selected) return;
    this.view.focusOn({ title: describeSelection(selection, selected).title, keys: linesFor(this.data, selection).map((l) => l.key) });
    this.studio.panels.closeAll();
    this.open();
  }

  // --- цены -----------------------------------------------------------------------

  #line(key) {
    return this.cost.lines.find((l) => l.key === key);
  }
  #sharing(article) {
    return article ? this.cost.lines.filter((l) => l.article === article).length : 0;
  }
  /** Цена из поля в таблице: у строки с отдельной ценой меняется она, иначе — цена позиции. */
  setPrice(line, value) {
    const own = !line.group && (line.source === "line" || line.extra);
    const family = line.source === "family" && value === null;
    const price = value ?? undefined;
    const changed = this.studio.edits.commit((project) => {
      if (own) setLine(project, line, { price });
      else setRate(project, family ? familyOf(line.article) : line.article, { price });
    });
    if (!changed) {
      this.update();
      return;
    }
    const count = this.#sharing(line.article);
    if (value === null) this.studio.notify("Своя цена убрана");
    else if (!own && count > 1) this.studio.notify(`Цена применена к ${count} ${plural(count, ["строке", "строкам", "строкам"])}`);
  }
  openLine(key) {
    const line = this.#line(key);
    if (!line) return;
    const { studio } = this;
    studio.dialog.open(lineDialog(line, { count: this.#sharing(line.article), place: this.names.get(line.room), canShow: Boolean(line.ref) }, {
      save: (patch) => studio.store.commit((project) => this.#applyLine(project, line, patch)).error,
      show: () => {
        studio.dialog.close();
        this.#showOnPlan(line.ref);
      },
      edit: () => this.#editExtra(line.extra),
      remove: () => {
        studio.dialog.close();
        if (studio.edits.commit((project) => removeExtra(project, line.extra))) studio.notify(`${line.name}: удалено.`, { label: "Вернуть", run: () => studio.undo() });
      },
    }));
  }
  /** Цена, ссылка и заметка записываются туда, к чему относятся: к позиции, коллекции или одной строке. */
  #applyLine(project, line, { scope, price, link, note, qty, pack, paid, status, memo, links }) {
    if (line.orphan) {
      if (paid) setLine(project, line, { paid });
      else dropLine(project, line.key);
      return;
    }
    const own = scope === "line" || scope === "total";
    setLine(project, line, { price: scope === "line" ? price : undefined, total: scope === "total" ? price : undefined, link: own ? link : undefined, note: own ? note : undefined, qty, memo, links });
    if (!own) {
      const family = familyOf(line.article);
      // Цена позиции важнее цены коллекции, поэтому прежняя мешала бы новой.
      if (scope === "family") setRate(project, line.article, { price: undefined, link: undefined, note: undefined });
      setRate(project, scope === "family" ? family : line.article, { price, link, note });
    }
    if (!line.extra && line.pack !== 1) setRate(project, line.article, { pack });
    this.#applyPayment(project, line, status, paid);
  }
  #applyPayment(project, line, status, paid) {
    const fresh = compute(project).lines.find((l) => l.key === line.key);
    const settled = status === "paid";
    const untouched = paid === line.entry?.paid;
    if (settled && line.status !== "paid") {
      // Прежний аванс в поле — не вся сумма: полная стоимость берётся из расчёта, если человек её не исправил.
      const whole = (untouched ? undefined : paid) ?? unitCost(fresh) ?? paid ?? null;
      if (whole === null) throw Error("Укажите, сколько оплачено: цены у этой строки нет");
      setStatus(project, { ...fresh, sum: whole }, status);
      return;
    }
    if (settled && paid === undefined) throw Error("Укажите, сколько оплачено, или смените состояние");
    if (status !== line.status) setStatus(project, fresh, status);
    // Сумма закрытой оплаты при возврате к плану стирается вместе с состоянием.
    if (status === "have" || (line.status === "paid" && !settled && untouched)) return;
    setLine(project, line, { paid });
  }
  #showOnPlan(ref) {
    this.studio.showPlan();
    this.studio.select(ref);
  }
  #editExtra(id) {
    const extra = id ? this.data.budget.extra.find((e) => e.id === id) : null;
    this.studio.dialog.open(extraDialog(extra, [...this.names], (fields, price) =>
      this.studio.store.commit((project) => (extra ? changeExtra(project, id, fields) : addExtra(project, { id: uid(), ...fields }, price))).error));
  }
  openSettings() {
    const budget = budgetOf(this.data);
    this.studio.dialog.open(settingsDialog(budget, normsOf(budget), (next) => this.studio.store.commit((project) => {
      // Обычные значения в проект не пишутся.
      setBudget(project, Object.fromEntries(Object.entries(next).map(([key, value]) => [key, value === BUDGET_DEFAULTS[key] || (Array.isArray(value) && !value.length) ? undefined : value])));
    }).error));
  }
  /** Прайс: цены всего, что есть в базе и в проекте. Мой прайс хранится в браузере и подставляется в любой проект. */
  openPrices() {
    const { studio } = this;
    const { store, storage, dialog } = studio;
    const change = (run) => {
      let result;
      const { error } = store.commit((project) => void (result = run(project)));
      if (error) throw Error(error);
      return result;
    };
    dialog.open(priceDialog({
      rows: () => priceRows(this.data), budget: () => budgetOf(this.data), hasMine: () => Boolean(storage.readJson(STORAGE_KEYS.prices, null)),
      setPrice: (article, price) => change((project) => setRate(project, article, { price: price ?? undefined })),
      setGuide: (guide) => change((project) => setBudget(project, { guide: guide ? undefined : false })),
      fill: (rows) => change((project) => fillFromGuide(project, rows)),
      scale: (rows, percent) => change((project) => scalePrices(project, rows, percent)),
      clear: (rows) => change((project) => clearPrices(project, rows)),
      zero: () => change((project) => startFromZero(project)),
      details: (article, patch) => change((project) => setRate(project, article, patch)),
      saveMine: () => storage.writeJson(STORAGE_KEYS.prices, this.data.budget?.rates ?? {}),
      loadMine: () => change((project) => {
        const mine = storage.readJson(STORAGE_KEYS.prices, {});
        setBudget(project, { rates: { ...project.budget?.rates, ...mine } });
        return Object.keys(mine).length;
      }),
      exportCsv: (rows) => downloadText("atelier-prices.csv", priceCsv(rows), "text/csv;charset=utf-8"),
      importCsv: async (file) => {
        if (file.size > LIMITS.importBytes) throw Error("Файл слишком большой");
        const text = await file.text();
        return change((project) => importPrices(project, text, priceRows(this.data)));
      },
      undo: () => studio.undo(),
    }));
  }
  setNorms(norms) {
    const next = Object.entries({ ...this.data.budget?.norms, ...norms }).filter(([key, value]) => value !== NORMS[key][0]);
    this.studio.edits.commit((project) => setBudget(project, { norms: Object.fromEntries(next) }));
  }

  // --- мастерские и выбор материала ---------------------------------------------------

  /** Стоимость шкафа, который собирают в мастерской. */
  quoteCabinet(spec) {
    return quote(this.data, cabinetLines(spec, PLAIN, "quote"));
  }
  quoteLines(lines) {
    return quote(this.data, lines);
  }
  quoteWorktop(spec, material) {
    return quote(this.data, worktopLines([spec], material, PLAIN, "quote"));
  }
  /** Цена материала в окне выбора. @param kind "m" — отделка, "t" — столешница */
  materialPrice(kind) {
    const article = (id) => `${kind}:${id}`;
    return {
      read: (id) => {
        const unit = kind === "t" ? "м²" : materialUnit(id);
        const { lines: [line] } = quote(this.data, [{ ...PLAIN, key: "quote", article: article(id), kind: "material", name: "", net: 1, unit }]);
        return { price: line.price, source: line.source, unit };
      },
      write: (id, price) => this.studio.store.commit((project) => setRate(project, article(id), { price })).error,
    };
  }

  // --- файлы ----------------------------------------------------------------------------

  exportCsv() {
    downloadText("atelier-budget.csv", budgetCsv(this.cost, this.names), "text/csv;charset=utf-8");
    this.studio.notify("Смета скачана в CSV");
  }
  async exportPdf() {
    const { data } = this;
    const sheets = await this.studio.progress.run("Готовлю смету", async (step) => {
      const ready = [];
      const { count, sheets: drawn } = budgetSheets(this.cost, this.names, data.meta?.title || "Без названия");
      for (const canvas of drawn) {
        await step((ready.length + 0.5) / (count + 0.5), `Лист ${ready.length + 1} из ${count}`);
        ready.push(await sheetImage(canvas, [210, 297]));
      }
      return ready;
    });
    downloadBlob("atelier-budget.pdf", new Blob([imagePdf(sheets, "Смета")], { type: "application/pdf" }));
    this.studio.notify(`Смета скачана в PDF, листов: ${sheets.length}`);
  }
}
