import { expect, test } from "bun:test";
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
