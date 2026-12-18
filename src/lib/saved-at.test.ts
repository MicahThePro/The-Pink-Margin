import assert from "node:assert/strict";
import test from "node:test";
import { savedWhen } from "./saved-at.ts";

test("a winter save shows the hour and minute in CST", () => {
  const text = savedWhen(Date.parse("2026-12-18T00:50:00.000Z"));
  assert.match(text, /6:50/);
  assert.match(text, /PM/);
  assert.match(text, /CST/);
  assert.match(text, /Dec 17, 2026/);
});

test("a summer save is labeled Central daylight time", () => {
  const text = savedWhen(Date.parse("2026-07-18T00:50:00.000Z"));
  assert.match(text, /7:50/);
  assert.match(text, /PM/);
  assert.match(text, /CDT/);
});
