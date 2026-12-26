/** Цвета плана: светлая палитра служит и для печати, тёмная — для тёмной темы. */
import { mixColor } from "../../core/utils.js";

export const PLAN_FONT = '"Inter Variable", system-ui, sans-serif';

export const LIGHT = Object.freeze({
  paper: "#fbfcfb", grid: "#eceff0", wall: "#2b3d43", bearing: "#10191c", balcony: "#587d78", demolish: "#b83232", build: "#1f7a5c",
  door: "#8f5f41", window: "#3f8b98", glass: "#ffffff", note: "#4b6d79", dimension: "#5f7378", ink: "#4d6166", soft: "#ffffff59",
  label: "#22343a", labelMuted: "#4f6469", labelBalcony: "#2c6456", halo: "#ffffffd9", pattern: "#1c2a2f26", accent: "#2f5bd0", lit: "#ffd76a", danger: "#a83a3a",
  tone: (color) => color,
});
const NIGHT = "#141c1f";
export const DARK = Object.freeze({
  paper: "#141c1f", grid: "#1f2a2e", wall: "#c3d0d3", bearing: "#f2f6f6", balcony: "#7fa59f", demolish: "#f08a8a", build: "#6fd0ac",
  door: "#d5a27f", window: "#7cc5d2", glass: "#141c1f", note: "#a3c0ca", dimension: "#a9bbc0", ink: "#dfe8ea", soft: "#ffffff24",
  label: "#edf3f4", labelMuted: "#b4c4c8", labelBalcony: "#a5d3c6", halo: "#141c1fd9", pattern: "#ffffff24", accent: "#8fb0ff", lit: "#e8b93c", danger: "#ff9c9c",
  tone: (color) => mixColor(color, NIGHT, 0.72),
});
