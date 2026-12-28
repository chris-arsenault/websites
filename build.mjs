import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "vite";
import { voltaflora } from "voltaflora/vite";

// A standalone page can include a local JS/TS entry without losing its file:// export.
async function inlineScript(root, entry, name) {
  const [result] = await build({
    root,
    base: "./",
    publicDir: false,
    plugins: [voltaflora()],
    build: {
      write: false,
      target: "es2022",
      lib: { entry: resolve(root, entry), name, formats: ["iife"] },
    },
  });
  const [chunk, ...extra] = result.output;
  if (extra.length || chunk.type !== "chunk")
    throw Error(`Expected one inline script for ${entry}`);
  return chunk.code.replace(/<\/script/gi, "<\\/script");
}

await rm("dist/apps", { recursive: true, force: true });
for (const dir of await readdir("apps", { withFileTypes: true })) {
  if (!dir.isDirectory() || dir.name.startsWith(".")) continue;
  const root = resolve("apps", dir.name);
  const out = resolve("dist/apps", dir.name);
  const html = await readFile(`${root}/index.html`, "utf8");
  const marker = html.match(/<!-- bundle ([\w.-]+\.[jt]s) as (\w+) -->/);
  if (!marker) {
    await cp(root, out, { recursive: true });
    continue;
  }
  const code = await inlineScript(root, marker[1], marker[2]);
  await mkdir(out, { recursive: true });
  await writeFile(
    `${out}/index.html`,
    html.replace(marker[0], () => code),
  );
}
