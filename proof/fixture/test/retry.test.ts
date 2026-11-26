import assert from "node:assert/strict";
import test from "node:test";

import { retryDelayMs, shouldRetry } from "../src/retry.ts";

test("retries until the limit", () => {
  assert.equal(shouldRetry(0, 3), true);
  assert.equal(shouldRetry(2, 3), true);
  assert.equal(shouldRetry(3, 3), false);
});

test("caps the retry delay", () => {
  assert.equal(retryDelayMs(10), 5000);
});
