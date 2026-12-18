import assert from "node:assert/strict";
import test from "node:test";
import { mergeNotes } from "./merge-notes.ts";

const shared = { id: "shared-note", savedAt: 20, like: "from the list" };
const older = { id: "phone-note", savedAt: 10, like: "from this phone" };
const newest = { id: "newer-phone", savedAt: 30, like: "also here" };

test("an empty shared list still shows this browser's shelf", () => {
  const notes = mergeNotes([], [older, newest]);
  assert.deepEqual(
    notes.map((note) => note.id),
    ["newer-phone", "phone-note"],
  );
});

test("a note already stored is not listed twice", () => {
  const notes = mergeNotes([shared], [shared, older]);
  assert.deepEqual(
    notes.map((note) => note.id),
    ["shared-note", "phone-note"],
  );
});

test("notes saved by other browsers stay in the list", () => {
  const notes = mergeNotes([shared], []);
  assert.deepEqual(notes, [shared]);
});
