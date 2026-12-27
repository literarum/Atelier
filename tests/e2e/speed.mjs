/**
 * Скорость 3D на обставленном примере: node tests/e2e/speed.mjs [папка другой версии…]. Проект один и тот же для всех версий.
 * BROWSER=webkit меряет в движке Safari. На Mac Chromium работает через Metal, то есть на настоящей видеокарте.
 */
import playwright from "playwright";
import { serve } from "../../scripts/serve.mjs";

const BROWSER = process.env.BROWSER ?? "chromium";
const KEY = "atelier8_project_reference_v4";
const roots = [null, ...process.argv.slice(2)];
const args = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--enable-unsafe-swiftshader"];
const browser = await playwright[BROWSER].launch(BROWSER === "chromium" ? { channel: "chromium", args } : {});

/** Кадры подряд; чтение одной точки ждёт, пока видеокарта действительно закончит. */
const frames = `(e, step) => {
  const gl = e.renderer.getContext();
  const px = new Uint8Array(4);
  e.renderer.info.autoReset = false;
  const series = [];
  // Машина общая: серия, которой помешали соседи, медленнее, поэтому сравнивается лучшая медиана из пяти.
  for (let k = 0; k < 5; k++) {
  const times = [];
  for (let i = 0; i < 60; i++) {
    step(i);
    e.renderer.info.reset();
    const start = performance.now();
    e.frame({ seconds: 0.016, moving: true });
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  series.push([times[30], times[56]]);
  }
  series.sort((a, b) => a[0] - b[0]);
  const [best, middle] = [series[0], series[2]];
  return { best: +best[0].toFixed(1), median: +middle[0].toFixed(1), slow: +middle[1].toFixed(1), triangles: e.renderer.info.render.triangles, calls: e.renderer.info.render.calls };
}`;
let saved;
// Первый проход — разогрев и не считается. Затем версии чередуются, и порядок каждый раз обратный: иначе первой достаётся холодная машина.
const rounds = [roots.slice(0, 1), roots, roots.toReversed(), roots];
for (const [round, order] of rounds.entries()) for (const quality of round ? ["low", "mid", "high"] : ["low"]) {
  for (const root of order) {
    const server = root ? await serve(0, root) : await serve();
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
    page.setDefaultTimeout(180000);
    await page.addInitScript(([key, value, q]) => {
      if (value) localStorage[key] ??= value;
      localStorage.atelier8_preferences_v1 = JSON.stringify({ welcomed: true, quality: q });
    }, [KEY, saved, quality]);
    const run = (body) => page.evaluate(`import(new URL("src/main.js", document.baseURI)).then(async ({ studio }) => { ${body} })`);
    await page.goto(server.url);
    await page.waitForFunction(() => document.querySelector("#planScale")?.textContent);
    if (!saved) {
      saved = await run(`studio.projects.demo(); studio.autosave.flush?.(); await new Promise((r) => setTimeout(r, 1500)); return localStorage["${KEY}"];`);
      await page.reload();
      await page.waitForFunction(() => document.querySelector("#planScale")?.textContent);
    }
    const ready = await run(`await studio.sceneHost.load(); while (studio.scene.stale || document.querySelector("#sceneLoader").dataset.state === "loading") await new Promise(requestAnimationFrame);
      return Math.round(performance.now());`);
    await page.waitForTimeout(4000);
    const result = await run(`const e = studio.scene.engine; const gl = e.renderer.getContext(); const about = gl.getExtension("WEBGL_debug_renderer_info");
      const run = ${frames};
      const turn = run(e, (i) => { e.camera.position.x += i % 2 ? 0.05 : -0.05; e.pipeline.restart(); });
      e.sync(studio.store.data, { cutSides: [], hidden: new Set(), ceiling: true, walking: true });
      e.look({ eye: [4, 1.6, 3.5], target: [6, 1.3, 1.5], fov: 1.15 });
      for (let i = 0; i < 4000 && !e.ready; i++) e.frame({ covered: true });
      const walk = run(e, (i) => e.look({ eye: [4 + (i % 10) * 0.03, 1.6, 3.5], target: [6, 1.3, 1.5], fov: 1.15 }));
      return { gpu: gl.getParameter(about ? about.UNMASKED_RENDERER_WEBGL : gl.RENDERER), objects: studio.store.committed.objects.length, turn, walk };`);
    console.log(JSON.stringify({ browser: BROWSER, round, version: root ?? "сейчас", quality, ready, ...result }));
    if (!root) await page.screenshot({ path: `artifacts/speed-${BROWSER}-${quality}.png` });
    await page.context().close();
    server.close();
  }
}
await browser.close();
