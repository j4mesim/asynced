// Loads the built package by its own name, as an app would, with `import` and with `require`.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

import * as imported from "@j4mesim/asynced";

const required = createRequire(import.meta.url)("@j4mesim/asynced");
assert.deepEqual(Object.keys(required).sort(), Object.keys(imported).sort());

for (const { AsyncQueue } of [imported, required]) {
  const queue = new AsyncQueue();
  queue.enqueue(1);
  assert.equal(await queue.dequeue(), 1);
}
// Without this, `require` could be given the ESM build.
assert.notEqual(required.AsyncQueue, imported.AsyncQueue);
