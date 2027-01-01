/** Первый запуск: новый человек начинает с пустого проекта, прежние сохранения остаются как были. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { STORAGE_KEYS } from "../../src/core/constants.js";
import { demoProject } from "../../src/data/demo-project.js";
import { INITIAL } from "../../src/data/initial-project.js";
import { hasReference } from "../../src/data/reference-image.js";
import { TEMPLATES } from "../../src/data/templates.js";
import { clearProject, isBlank, newObject } from "../../src/services/editing.js";
import { ProjectStorage } from "../../src/services/storage.js";
import { normalizeProject } from "../../src/services/validation.js";

const memory = (entries = {}) => {
  const data = new Map(Object.entries(entries));
  globalThis.localStorage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: (key) => data.delete(key), key: (i) => [...data.keys()][i], get length() { return data.size; } };
};
const loaded = () => {
  const result = new ProjectStorage().load();
  return result.project ?? result;
};

test("первый запуск — пустой новый проект без чужого названия и адреса", () => {
  memory();
  const project = loaded();
  assert.ok(isBlank(project));
  assert.deepEqual([project.meta.title, project.meta.address, hasReference(project)], ["Новый проект", "", false]);
});

test("сохранённая квартира открывается как была", () => {
  memory({ [STORAGE_KEYS.current]: JSON.stringify(normalizeProject(structuredClone(INITIAL))) });
  const project = loaded();
  assert.equal(project.meta.title, INITIAL.meta.title);
  assert.equal(project.rooms.length, INITIAL.rooms.length);
  assert.ok(hasReference(project));
});

test("заготовки не называют чужую квартиру и не ссылаются на её чертёж", () => {
  for (const { id, create } of TEMPLATES) {
    const project = create(newObject);
    assert.notEqual(project.meta.title, INITIAL.meta.title, id);
    assert.equal(project.meta.address ?? "", "", id);
    assert.equal(hasReference(project), false, id);
  }
  assert.equal(isBlank(demoProject(newObject)), false);
});

test("в коде нет сведений об исходной квартире: номера, адреса и справки о доме", async () => {
  assert.deepEqual([INITIAL.meta.title, INITIAL.meta.address], ["Исходный план", ""]);
  const page = await readFile(new URL("../../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(page, /data-command="dossier"|Досье/);
});

test("после очистки проект снова пустой и чертёж к нему не относится", () => {
  const project = structuredClone(INITIAL);
  clearProject(project);
  assert.ok(isBlank(project));
  assert.equal(hasReference(project), false);
});
