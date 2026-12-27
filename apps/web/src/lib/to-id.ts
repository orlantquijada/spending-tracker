import type { Id, TableNames } from "@/convex/_generated/dataModel";

/** An ID from the address, which anyone can edit. The server checks that it's
 * real and theirs. */
export const toId = <T extends TableNames>(_table: T, text: unknown) =>
  // biome-ignore lint/nursery/noUnsafeTypeAssertion: only the server can tell.
  String(text ?? "") as Id<T>;
