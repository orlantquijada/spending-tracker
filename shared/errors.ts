import { ConvexError } from "convex/values";

/** The server's message for the person, or `fallback` for anything else. */
export const errorMessage = (error: unknown, fallback: string) =>
  error instanceof ConvexError ? String(error.data) : fallback;
