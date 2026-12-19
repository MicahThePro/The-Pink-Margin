import assert from "node:assert/strict";
import test from "node:test";
import { trailAccept, trailBack, trailForward, trailHide, type Trail } from "./feed-trail.ts";

type Note = { id: string; draft: string };

function visit(id: string, draft = "", rejected = false) {
  return { item: { id, draft } satisfies Note, rejected };
}

function ids(trail: Trail<Note>) {
  return {
    back: trail.back.map((item) => item.item.id),
    current: trail.current?.item.id ?? null,
    forward: trail.forward.map((item) => item.item.id),
    draft: trail.current?.item.draft ?? null,
  };
}

test("next then previous returns the same picture and its draft", () => {
  const start: Trail<Note> = { back: [], forward: [], current: visit("a", "ribbon") };
  const fetched = trailAccept(trailForward(start), visit("b"));
  const back = trailBack(fetched);
  assert.deepEqual(ids(back), { back: [], current: "a", forward: ["b"], draft: "ribbon" });
  const again = trailForward(back);
  assert.equal(again.fetch, false);
  assert.deepEqual(ids(again), { back: ["a"], current: "b", forward: [], draft: "" });
});

test("a brand-new fetch happens only when the forward trail is empty", () => {
  const start: Trail<Note> = { back: [], forward: [visit("c")], current: visit("a", "hands") };
  const stepped = trailForward(start);
  assert.equal(stepped.fetch, false);
  assert.equal(stepped.current?.item.id, "c");
  assert.equal(stepped.back.at(-1)?.item.draft, "hands");
  const fresh = trailForward({ back: [], forward: [], current: visit("a") });
  assert.equal(fresh.fetch, true);
  assert.equal(fresh.current?.item.id, "a");
  assert.deepEqual(fresh.back.map((item) => item.item.id), []);
});

test("a hidden picture is not placed on the back trail", () => {
  const hidden = trailHide({
    back: [visit("a")],
    forward: [],
    current: visit("bad", "nope"),
  });
  assert.equal(hidden.fetch, true);
  assert.equal(hidden.current, null);
  assert.deepEqual(hidden.back.map((item) => item.item.id), ["a"]);
  assert.equal(
    hidden.back.some((item) => item.item.id === "bad"),
    false,
  );

  const skipped = trailHide({
    back: [visit("a", "kept")],
    forward: [visit("c")],
    current: visit("bad"),
  });
  assert.equal(skipped.fetch, false);
  assert.equal(skipped.current?.item.id, "c");
  assert.deepEqual(skipped.back.map((item) => item.item.id), ["a"]);
});

test("accepting a fetch keeps the picture you left", () => {
  const waiting = trailForward({ back: [], forward: [], current: visit("a", "light") });
  assert.equal(waiting.fetch, true);
  const landed = trailAccept(waiting, visit("b"));
  assert.deepEqual(ids(landed), { back: ["a"], current: "b", forward: [], draft: "" });
  assert.equal(landed.back[0]?.item.draft, "light");
});
