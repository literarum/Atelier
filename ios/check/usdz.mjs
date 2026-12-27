/** Собирает файлы AR теми же кнопками, что и человек, и записывает размеры, которые показал редактор. */
import { writeFile } from "node:fs/promises";
import { act, addItem, inStudio, launch, openStudio } from "../../tests/e2e/helpers.js";

const folder = process.argv[2];
const env = await launch();
const page = await openStudio(env, { quality: "low" });
await addItem(page, "sofa");
const sizes = {};
for (const [name, what, scale] of [["sofa", "item", "1"], ["flat", "flat", "0.04"]]) {
  const { bytes, size } = await inStudio(page, async ({ ar, dialog }, [kind, k]) => {
    await ar.open();
    Object.assign(ar.state, { what: kind, scale: k });
    document.querySelector("#dialog [data-act=prepare]").click();
    while (!ar.state.ready && !ar.state.error) await new Promise((done) => setTimeout(done, 100));
    if (ar.state.error) throw new Error(ar.state.error);
    const data = [...new Uint8Array(await ar.blob.arrayBuffer())];
    dialog.close();
    return { bytes: data, size: ar.state.ready.size };
  }, [what, scale]);
  await writeFile(`${folder}/${name}.usdz`, Uint8Array.from(bytes));
  sizes[name] = size;
}
await writeFile(`${folder}/sizes.json`, JSON.stringify(sizes));
console.log(JSON.stringify(sizes));
await env.close();
