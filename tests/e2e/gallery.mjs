/** Снимки основных экранов в выбранном движке: BROWSER=firefox node tests/e2e/gallery.mjs. Складываются в artifacts/. */
import { mkdir } from "node:fs/promises";
import { BROWSER, inStudio, launch, loadScene, openStudio, run } from "./helpers.js";
import { settle } from "./states.js";

const showEverything = (page) => inStudio(page, ({ store }) => void store.commit((p) => {
  Object.assign(p.settings, { dimensions: true, sun: true });
  p.rooms.forEach((r, i) => (r.floor = ["laminate", "tile", "parquet"][i % 3]));
}));
const SHOTS = {
  desktop: [{ quality: "low" }, async (page) => { await showEverything(page); await loadScene(page); }],
  opening: [{}, (page) => inStudio(page, (studio) => studio.select({ kind: "opening", id: studio.store.data.openings[0].id }))],
  dark: [{ colorScheme: "dark" }, async (page) => { await loadScene(page); await run(page, "pdf"); }],
  phone: [{ width: 375, height: 667, touch: true }, showEverything],
  "phone-3d": [{ width: 375, height: 667, touch: true }, async (page) => { await showEverything(page); await page.locator('[data-view="scene"]').click(); await loadScene(page); }],
};

await mkdir("artifacts", { recursive: true });
const env = await launch();
for (const [name, [options, prepare]] of Object.entries(SHOTS)) {
  const page = await openStudio(env, options);
  await prepare(page);
  await settle(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `artifacts/${BROWSER}-${name}.png` });
  await page.context().close();
}
await env.close();
