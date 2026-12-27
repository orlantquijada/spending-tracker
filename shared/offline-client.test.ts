import { expect, test } from "bun:test";
import { serve, sleep } from "bun";
import { OfflineClient } from "./offline-client";

test("a late answer for one person doesn't take over from the next one", async () => {
  const client = new OfflineClient("https://example.convex.cloud", {
    storage: { get: () => null, set: () => undefined },
    version: "1",
  });
  const answer = Promise.withResolvers<string>();
  const hers = client.patiently(() => answer.promise, "her")({});
  const mine = client.patiently(() => Promise.resolve("my token"), "me")({});
  expect(await mine).toBe("my token");

  answer.resolve("her token");
  expect(await hers).toBeNull();
  // Entries are saved, sent, and shown under this ID.
  expect(client.userId).toBe("me");
  await client.close();
});

test("reconnect tries at once, instead of waiting for Convex", async () => {
  // Nothing listens here, so every try fails.
  const client = new OfflineClient("http://127.0.0.1:9", {
    storage: { get: () => null, set: () => undefined },
    version: "1",
  });
  const tries = () => client.connectionState().connectionRetries;
  while (tries() < 2) {
    // biome-ignore lint/performance/noAwaitInLoops: It waits for the next try.
    await sleep(20);
  }
  const before = tries();
  client.reconnect();
  // The next try by itself is at least a second away.
  await sleep(200);
  expect(tries()).toBeGreaterThan(before);
  await client.close();
});

test("reconnect replaces a connection that only looks alive", async () => {
  let opened = 0;
  const server = serve({
    fetch: (request, self) =>
      self.upgrade(request) ? undefined : new Response(),
    port: 0,
    websocket: {
      // Says nothing, like a server that can't be reached anymore.
      message: () => undefined,
      open: () => {
        opened += 1;
      },
    },
  });
  const client = new OfflineClient(`http://127.0.0.1:${server.port}`, {
    storage: { get: () => null, set: () => undefined },
    version: "1",
  });
  client.connectionState();
  await sleep(200);
  client.reconnect();
  await sleep(200);
  expect(opened).toBe(2);
  await client.close();
  await server.stop(true);
});
