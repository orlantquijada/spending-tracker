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

/** A phone whose storage outlives the app, and a server that can say no. It
 * starts offline. */
function phone(refuse: Record<string, string> = {}) {
  const files = new Map<string, string>();
  const storage: Storage = {
    get: (name) => files.get(name) ?? null,
    set: (name, text) => {
      files.set(name, text);
    },
  };
  const sent: string[] = [];
  let online = false;
  const server = {
    isReady: () => online,
    // Forever, unless a test runs out of it.
    patience: () => new Promise<undefined>(() => undefined),
    send: async ({ requestId }: { requestId: string }) => {
      sent.push(requestId);
      await Promise.resolve();
      if (refuse[requestId]) {
        throw new ConvexError(refuse[requestId]);
      }
    },
  };
  return {
    connect: () => {
      online = true;
    },
    files,
    open: () => createOutbox(storage, server),
    refuse,
    sent,
    server,
    storage,
  };
}

const settle = () => sleep(1);
const ids = (box: ReturnType<typeof createOutbox>) =>
  box.list().map(({ requestId }) => requestId);

test("entries survive closing the app, and leave once the server has them", async () => {
  const { connect, open, sent } = phone();
  const before = open();
  await before.save(item("a"));
  await before.save(item("b"));
  await before.save(item("hers", "her"));

  const after = open();
  expect(ids(after)).toEqual(["a", "b", "hers"]);
  // Convex would hold them, and then nobody could delete them.
  after.flush("me");
  expect(sent).toEqual([]);
  connect();
  after.flush("me");
  // The connection can change again while they're on their way.
  after.flush("me");
  // Saved while the others were being sent.
  await after.save(item("c"));
  await settle();
  expect(sent).toEqual(["a", "b", "c"]);
  expect(ids(after)).toEqual(["hers"]);
  expect(ids(open())).toEqual(["hers"]);
});

test("a refused entry stays with its reason, and waits for someone to retry", async () => {
  const { connect, open, refuse, sent } = phone({
    a: "Restore this account first",
  });
  const box = open();
  await box.save(item("a"));
  connect();
  box.flush("me");
  await settle();
  box.flush("me");
  await settle();
  expect(sent).toEqual(["a"]);
  expect(open().list()[0]?.refused).toBe("Restore this account first");

  refuse.a = "";
  box.retry("a");
  await settle();
  expect(sent).toEqual(["a", "a"]);
  expect(ids(box)).toEqual([]);
});

test("a refusal goes to the form while it's open, and stays on the entry after", async () => {
  const { connect, open, server } = phone({ a: "Choose a category" });
  connect();
  const box = open();
  await expect(box.save(item("a"))).rejects.toThrow("Choose a category");
  // Fixing it in the form saves it again, so this one must not wait too.
  expect(ids(box)).toEqual([]);

  // A weak signal: Save stops waiting, and the answer comes later.
  const { send } = server;
  const answer = Promise.withResolvers<undefined>();
  server.patience = () => Promise.resolve(undefined);
  server.send = async (sending) => {
    await answer.promise;
    await send(sending);
  };
  const weak = open();
  await weak.save(item("a"));
  expect(weak.list()).toMatchObject([{ requestId: "a", sending: true }]);
  answer.resolve(undefined);
  await settle();
  expect(weak.list()).toMatchObject([
    { refused: "Choose a category", sending: false },
  ]);
});

test.each(['[{"entry":', "{}"])(
  "a damaged file doesn't stop the app or the next entry: %s",
  async (text) => {
    const { files, open } = phone();
    files.set("outbox", text);
    await open().save(item("a"));
    expect(ids(open())).toEqual(["a"]);
  }
);

test("an entry stopped by signing out is sent again, not refused", async () => {
  const { connect, open, server } = phone();
  connect();
  const { send } = server;
  server.send = () => Promise.reject(new Interrupted());
  const box = open();
  const saving = box.save(item("a"));
  // It may still save, so deleting it now would be a lie.
  box.drop("a");
  await saving;
  expect(ids(box)).toEqual(["a"]);

  server.send = send;
  const next = open();
  next.flush("me");
  await settle();
  expect(ids(next)).toEqual([]);
});

test("a full device can still send and delete, but never pretends to save", async () => {
  const { connect, open, sent, storage } = phone();
  const box = open();
  await box.save(item("a"));
  const { set } = storage;
  storage.set = () => {
    throw new Error("No space left on device");
  };
  await expect(box.save(item("b"))).rejects.toThrow("No space");

  connect();
  await box.save(item("b"));
  expect(sent).toEqual(["b"]);
  box.flush("me");
  await settle();
  expect(box.list()[0]?.sending).toBe(false);

  storage.set = set;
  box.flush("me");
  await settle();
  expect(sent).toEqual(["b", "a", "a"]);
  expect(ids(open())).toEqual([]);
});
