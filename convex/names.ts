import { ConvexError } from "convex/values";
import { MAX_NAME } from "../shared/categories";

/** A trimmed name, or an error when it's blank or too long. */
export function cleanName(name: string) {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > MAX_NAME) {
    throw new ConvexError(`Enter a name of up to ${MAX_NAME} characters`);
  }
  return trimmed;
}
