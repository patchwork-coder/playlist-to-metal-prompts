import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("./", import.meta.url));
const output = source;
for (const file of await readdir(source)) {
  if (!file.endsWith(".ts")) continue;
  const text = (await readFile(resolve(source, file), "utf8")).replaceAll('.ts"', '.mjs"');
  await writeFile(resolve(output, file.replace(/\.ts$/, ".mjs")), text);
}
