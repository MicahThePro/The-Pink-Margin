import assert from "node:assert/strict";
import test from "node:test";
import { skipFreshPiece } from "./skip-fresh.ts";

const shelved = { sourceName: "Safebooru", postId: 10 };
const scored = { sourceName: "Danbooru", postId: 20 };
const open = { sourceName: "Danbooru", postId: 30 };

test("a saved picture stays out of a fresh next", () => {
  assert.equal(skipFreshPiece(shelved, [shelved], new Set(), new Set()), true);
});

test("a score stays out until that picture is taken off the shelf", () => {
  const key = "Danbooru:20";
  assert.equal(skipFreshPiece(scored, [], new Set([key]), new Set()), true);
  assert.equal(skipFreshPiece(scored, [], new Set([key]), new Set([key])), false);
});

test("saving again after a removal keeps it out", () => {
  const key = "Danbooru:20";
  assert.equal(skipFreshPiece(scored, [scored], new Set([key]), new Set([key])), true);
});

test("an untouched picture can still come up", () => {
  assert.equal(skipFreshPiece(open, [shelved], new Set(["Danbooru:20"]), new Set()), false);
});
