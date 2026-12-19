import assert from "node:assert/strict";
import test from "node:test";
import { axisLock, horizontalCommit, panLift, verticalCommit, wheelDirection } from "./feed-gesture.ts";

test("a short nudge does not pick an axis", () => {
  assert.equal(axisLock(2, 3), null);
  assert.equal(axisLock(-40, 8), "x");
  assert.equal(axisLock(6, -30), "y");
});

test("swipe up is next and swipe down is previous", () => {
  assert.equal(verticalCommit(-80, 800), "next");
  assert.equal(verticalCommit(80, 800), "prev");
  assert.equal(verticalCommit(-10, 800), null);
});

test("swipe left opens the rating screen and swipe right closes it", () => {
  assert.equal(horizontalCommit(-90, 390, false), "open");
  assert.equal(horizontalCommit(90, 390, false), null);
  assert.equal(horizontalCommit(90, 390, true), "close");
  assert.equal(horizontalCommit(-90, 390, true), null);
});

test("pulling down on the first picture stays a small rubber-band", () => {
  const pulled = panLift(0, 180, 800, false);
  assert.ok(pulled > 0);
  assert.ok(pulled < 80);
  assert.equal(panLift(0, -100, 800, false), -100);
});

test("wheel down is next", () => {
  assert.equal(wheelDirection(40), "next");
  assert.equal(wheelDirection(-40), "prev");
  assert.equal(wheelDirection(0), null);
});
