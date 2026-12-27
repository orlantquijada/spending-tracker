import { expect, test } from "bun:test";
import { sleep } from "bun";
import { ConvexError } from "convex/values";
import type { Id } from "../convex/_generated/dataModel";
import type { NewEntry, Storage } from "./outbox";
import { createOutbox, Interrupted } from "./outbox";

const entry = (amount: number): NewEntry => ({
  accountId: "cash" as Id<"accounts">,
  amount,
  categoryId: "food" as Id<"categories">,
  date: "2026-12-27",
  kind: "spending",
});
const item = (requestId: string, userId = "me") => ({
  entry: entry(100),
  requestId,
  userId,
});

/** A phone whose storage outlives the app, and a server that can say no. */
function phone(refuse: Record<string, string> = {}) {
  const files = new Map<string, string>();
  const storage: Storage = {
    get: (name) => files.get(name) ?? null,
    set: (name, text) => {
      files.set(name, text);
    },
  };
  const sent: string[] = [];
  const open = () =>
    createOutbox(storage, async ({ requestId }) => {
      sent.push(requestId);
      await Promise.resolve();
      if (refuse[requestId]) {
        throw new ConvexError(refuse[requestId]);
      }
    });
  return { files, open, refuse, sent, storage };
}

const settle = () => sleep(1);
const ids = (box: ReturnType<typeof createOutbox>) =>
  box.list().map(({ requestId }) => requestId);

test("entries survive closing the app, and leave once the server has them", async () => {
  const { open, sent } = phone();
  const before = open();
  before.add(item("a"));
  before.add(item("b"));
  before.add(item("hers", "her"));

  const after = open();
  expect(ids(after)).toEqual(["a", "b", "hers"]);
  after.flush("me");
  // The connection can change again while they're on their way.
  after.flush("me");
  // Saved while the others were being sent.
  after.add(item("c"));
  await settle();
  expect(sent).toEqual(["a", "b"]);
  expect(ids(after)).toEqual(["hers", "c"]);
  expect(ids(open())).toEqual(["hers", "c"]);
});

test("a refused entry stays with its reason, and waits for someone to retry", async () => {
  const { open, refuse, sent } = phone({ a: "Restore this account first" });
  const box = open();
  box.add(item("a"));
  box.flush("me");
  await settle();
  box.flush("me");
  await settle();
  expect(sent).toEqual(["a"]);
  expect(open().list()[0]?.refused).toBe("Restore this account first");

  refuse.a = "";
  box.reopen("a");
  box.flush("me");
  await settle();
  expect(ids(box)).toEqual([]);
});

test.each(['[{"entry":', "{}"])(
  "a damaged file doesn't stop the app or the next entry: %s",
  (text) => {
    const { files, open } = phone();
    files.set("outbox", text);
    const box = open();
    box.add(item("a"));
    expect(ids(open())).toEqual(["a"]);
  }
);

test("an entry stopped by signing out is sent again, not refused", async () => {
  const { storage } = phone();
  const problems = [new Interrupted()];
  const box = createOutbox(storage, async () => {
    await Promise.resolve();
    const problem = problems.pop();
    if (problem) {
      throw problem;
    }
  });
  box.add(item("a"));
  box.flush("me");
  // It may still save, so deleting it now would be a lie.
  box.drop("a");
  await settle();
  expect(ids(box)).toEqual(["a"]);

  box.flush("me");
  await settle();
  expect(ids(box)).toEqual([]);
});

test("an entry can still be sent or deleted when the device is full", async () => {
  const { open, sent, storage } = phone();
  const box = open();
  box.add(item("a"));
  const { set } = storage;
  storage.set = () => {
    throw new Error("No space left on device");
  };
  box.flush("me");
  await settle();
  expect(box.list()[0]?.sending).toBe(false);

  storage.set = set;
  box.flush("me");
  await settle();
  expect(sent).toEqual(["a", "a"]);
  expect(ids(open())).toEqual([]);
});
