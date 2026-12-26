import { clickPlan, emptyProject, inStudio, launch, openStudio } from "./helpers.js";
const env = await launch();
let bad = 0;
const one = async (i) => {
  const page = await openStudio(env, {});
  await inStudio(page, ({ plan }) => {
    window.trace = [];
    const now = () => Math.round(performance.now());
    for (const type of ["pointerdown", "pointerup", "pointermove", "pointercancel", "lostpointercapture", "gotpointercapture", "pointerleave"])
      document.addEventListener(type, (e) => window.trace.push([now(), type, e.target.id || e.target.className || e.target.tagName, Math.round(e.clientX), Math.round(e.clientY), e.pointerId, e.button, plan.draft?.points?.length ?? "-", Math.round(plan.camera.ox)].join(" ")), true);
    addEventListener("blur", () => window.trace.push(`${now()} BLUR`));
    addEventListener("keydown", (e) => window.trace.push(`${now()} KEY ${e.code}`), true);
  });
  await emptyProject(page);
  await page.keyboard.press("p");
  for (const [x, y] of [[0, 1], [4, 1], [5, 3], [0, 4]]) await clickPlan(page, x, y);
  const r = await inStudio(page, ({ plan }) => ({ n: plan.draft?.points.length, points: plan.draft?.points, trace: window.trace }));
  if (r.n !== 4 && ++bad < 4) console.log("PROBE", i, r.n, JSON.stringify(r.points), "\n" + r.trace.join("\n"));
  await page.context().close();
};
const load = process.env.LOAD ? 4 : 1;
for (let i = 0; i < 160; i += load) await Promise.all(Array.from({ length: load }, (_, k) => one(i + k).catch((e) => console.log("ERR", e.message))));
console.log("PROBE bad", bad, "of 160");
await env.close();
