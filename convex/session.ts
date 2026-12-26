import { query } from "./_generated/server";
import { requireUserId } from "./auth";

/** Proves the login reaches the backend. Throws when signed out. */
export const check = query({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    return true;
  },
});
