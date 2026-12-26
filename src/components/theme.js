/** Тема оформления: системная, светлая или тёмная. */
import { $ } from "../core/dom.js";

const SYSTEM = matchMedia("(prefers-color-scheme: dark)");

export class Theme {
  /** @param onChange вызывается с true, когда экран тёмный */
  constructor(saved, onChange, onSave) {
    this.onChange = onChange;
    this.select = $("themeSelect");
    this.select.value = ["light", "dark"].includes(saved) ? saved : "system";
    this.select.addEventListener("change", () => {
      onSave(this.select.value);
      this.apply();
    });
    SYSTEM.addEventListener("change", () => this.apply());
    this.apply();
  }
  get isDark() {
    return this.select.value === "system" ? SYSTEM.matches : this.select.value === "dark";
  }
  apply() {
    const { value } = this.select;
    if (value === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = value;
    document.querySelector('meta[name="theme-color"]').content = this.isDark ? "#182124" : "#ffffff";
    this.onChange(this.isDark);
  }
}
