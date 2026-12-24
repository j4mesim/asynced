// Writes each build's package.json: the base one, with that build's module type.
// Node reads "type" from the nearest package.json, so each build folder needs its own.
import { readFileSync, writeFileSync } from "node:fs";

const base = JSON.parse(readFileSync("package.json", "utf8"));
const types = { esm: "module", cjs: "commonjs" };

for (const [build, type] of Object.entries(types)) {
  const contents = JSON.stringify({ ...base, type }, null, 2);
  writeFileSync(`package.${build}.json`, `${contents}\n`);
}
