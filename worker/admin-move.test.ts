import assert from "node:assert/strict";
import test from "node:test";
import { movePicture, readMove } from "./admin-move.ts";
import type { Kv } from "./held.ts";

function memoryKv(): Kv & { rows: Map<string, string> } {
  const rows = new Map<string, string>();
  return {
    rows,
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

function seed(kv: Kv, key: string, ids: string[]) {
  return kv.put(key, JSON.stringify({ complete: true, ids }));
}

const review = {
  id: "note-aaaa",
  postId: 42,
  imageUrl: "https://cdn.donmai.us/original/a.jpg",
  artist: "painter",
  boardUrl: "https://danbooru.donmai.us/posts/42",
  sourceName: "Danbooru",
  score: 8,
  like: "the light",
  dislike: "the crop",
  savedAt: Date.parse("2026-01-02T00:00:00Z"),
  character: "natsuki",
};

async function ready() {
  const reviews = memoryKv();
  const rejected = memoryKv();
  await reviews.put(`review:${review.id}`, JSON.stringify(review));
  await seed(reviews, "catalog:reviews", [review.id]);
  await seed(reviews, "catalog:gone", []);
  await reviews.put("saved:Danbooru:42", JSON.stringify([review.id]));
  await seed(reviews, "catalog:saved:natsuki", ["Danbooru:42"]);
  await seed(rejected, "catalog:no:natsuki", []);
  await seed(rejected, "catalog:bad:natsuki", []);
  await seed(rejected, "catalog:back:natsuki", []);
  await seed(rejected, "catalog:okay:natsuki", []);
  await seed(rejected, "catalog:no:gojo", []);
  await seed(rejected, "catalog:bad:gojo", []);
  return { reviews, rejected };
}

test("moving a rated picture to not okay deletes that rating and leaves other notes", async () => {
  const { reviews, rejected } = await ready();
  const other = { ...review, id: "note-bbbb", postId: 7, boardUrl: "https://danbooru.donmai.us/posts/7" };
  await reviews.put(`review:${other.id}`, JSON.stringify(other));
  await seed(reviews, "catalog:reviews", [review.id, other.id]);

  const move = readMove({ character: "natsuki", from: "rated", to: "bad", id: review.id });
  assert.equal("error" in move, false);
  if ("error" in move) return;
  const result = await movePicture(reviews, rejected, move);
  assert.equal("error" in result, false);
  assert.equal(await reviews.get(`review:${review.id}`), null);
  assert.equal(await reviews.get(`gone:${review.id}`), "1");
  assert.ok(await reviews.get(`review:${other.id}`));
  assert.ok(await rejected.get("bad:Danbooru:42"));
  assert.equal(await rejected.get("no:Danbooru:42"), null);
  assert.equal(await rejected.get("gojo:bad:Danbooru:42"), null);
});

test("a rated picture cannot move back to the feed as rated", () => {
  const move = readMove({ character: "natsuki", from: "rated", to: "feed", id: review.id });
  assert.equal("error" in move, true);
});

test("an unrated picture can move between hide lists and back to the feed", async () => {
  const { reviews, rejected } = await ready();
  await rejected.put("no:Danbooru:42", JSON.stringify({ imageUrl: review.imageUrl, artist: review.artist }));
  await seed(rejected, "catalog:no:natsuki", ["Danbooru:42"]);

  const toBad = readMove({
    character: "natsuki",
    from: "no",
    to: "bad",
    sourceName: "Danbooru",
    postId: 42,
  });
  assert.equal("error" in toBad, false);
  if ("error" in toBad) return;
  assert.equal("error" in (await movePicture(reviews, rejected, toBad)), false);
  assert.equal(await rejected.get("no:Danbooru:42"), null);
  assert.ok(await rejected.get("bad:Danbooru:42"));

  const toFeed = readMove({
    character: "natsuki",
    from: "bad",
    to: "feed",
    sourceName: "Danbooru",
    postId: 42,
  });
  assert.equal("error" in toFeed, false);
  if ("error" in toFeed) return;
  assert.equal("error" in (await movePicture(reviews, rejected, toFeed)), false);
  assert.equal(await rejected.get("bad:Danbooru:42"), null);
  assert.equal(await rejected.get("okay:Danbooru:42"), "1");
  assert.equal(await reviews.get(`review:${review.id}`), JSON.stringify(review));
});

test("an unrated picture cannot move to rated", () => {
  const move = readMove({
    character: "gojo",
    from: "bad",
    to: "rated",
    sourceName: "Danbooru",
    postId: 42,
  });
  assert.equal("error" in move, true);
});

test("a Gojo move does not touch the Natsuki hide list", async () => {
  const { reviews, rejected } = await ready();
  await rejected.put("gojo:no:Safebooru:9", JSON.stringify({ imageUrl: null, artist: "gojo artist" }));
  await seed(rejected, "catalog:no:gojo", ["Safebooru:9"]);
  await rejected.put("no:Safebooru:9", JSON.stringify({ imageUrl: null, artist: "natsuki artist" }));
  await seed(rejected, "catalog:no:natsuki", ["Safebooru:9"]);

  const move = readMove({
    character: "gojo",
    from: "no",
    to: "bad",
    sourceName: "Safebooru",
    postId: 9,
  });
  assert.equal("error" in move, false);
  if ("error" in move) return;
  assert.equal("error" in (await movePicture(reviews, rejected, move)), false);
  assert.equal(await rejected.get("gojo:no:Safebooru:9"), null);
  assert.ok(await rejected.get("gojo:bad:Safebooru:9"));
  assert.ok(await rejected.get("no:Safebooru:9"));
});
