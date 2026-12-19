import assert from "node:assert/strict";
import test from "node:test";
import { holdPicture, heldPieceIds, heldReviewIds, pieceIsHeld, releasePicture, type Kv } from "./held.ts";

function memoryKv(): Kv {
  const rows = new Map<string, string>();
  return {
    async get(key) {
      return rows.get(key) ?? null;
    },
    async put(key, value) {
      rows.set(key, value);
    },
    async delete(key) {
      rows.delete(key);
    },
    async list({ prefix } = {}) {
      const keys = [...rows.keys()]
        .filter((name) => !prefix || name.startsWith(prefix))
        .map((name) => ({ name }));
      return { keys, list_complete: true };
    },
  };
}

const saved = { sourceName: "Danbooru", postId: 42 };
const other = { sourceName: "Safebooru", postId: 7 };

test("a saved picture is skipped for the next draw", async () => {
  const kv = memoryKv();
  await holdPicture(kv, saved.sourceName, saved.postId, "abcdefgh");
  const held = await heldPieceIds(kv);
  const next = [saved, other].find((piece) => !pieceIsHeld(held, piece.sourceName, piece.postId));
  assert.equal(next?.postId, other.postId);
});

test("deleting the last note lets that picture show again", async () => {
  const kv = memoryKv();
  await holdPicture(kv, saved.sourceName, saved.postId, "abcdefgh");
  await releasePicture(kv, saved.sourceName, saved.postId, "abcdefgh");
  const held = await heldPieceIds(kv);
  assert.equal(pieceIsHeld(held, saved.sourceName, saved.postId), false);
});

test("one remaining note still keeps the picture back", async () => {
  const kv = memoryKv();
  await holdPicture(kv, saved.sourceName, saved.postId, "abcdefgh");
  await holdPicture(kv, saved.sourceName, saved.postId, "ijklmnop");
  await releasePicture(kv, saved.sourceName, saved.postId, "abcdefgh");
  const held = await heldPieceIds(kv);
  assert.equal(pieceIsHeld(held, saved.sourceName, saved.postId), true);
});

test("a held picture lists the note that saved it", async () => {
  const kv = memoryKv();
  await holdPicture(kv, saved.sourceName, saved.postId, "abcdefgh", "gojo");
  assert.deepEqual(await heldReviewIds(kv, saved.sourceName, saved.postId, "gojo"), ["abcdefgh"]);
  assert.deepEqual(await heldReviewIds(kv, saved.sourceName, saved.postId, "natsuki"), []);
});

test("a saved Gojo picture does not hide the same Natsuki post", async () => {
  const kv = memoryKv();
  await holdPicture(kv, saved.sourceName, saved.postId, "abcdefgh", "gojo");
  const natsuki = await heldPieceIds(kv, "natsuki");
  const gojo = await heldPieceIds(kv, "gojo");
  assert.equal(pieceIsHeld(natsuki, saved.sourceName, saved.postId), false);
  assert.equal(pieceIsHeld(gojo, saved.sourceName, saved.postId), true);
});
