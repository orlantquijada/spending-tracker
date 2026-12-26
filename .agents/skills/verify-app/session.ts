import { readFileSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../../..");

/** Reads one value from a git-ignored env file. */
export function env(file: string, name: string) {
  const line = readFileSync(path.join(ROOT, file), "utf8")
    .split("\n")
    .find((text) => text.startsWith(`${name}=`));
  if (!line) {
    throw new Error(`${name} is missing from ${file}`);
  }
  return line.slice(name.length + 1).split(" #")[0].trim().replace(/^"|"$/g, "");
}

export const testUser = () => process.env.VERIFY_USER ?? "verify";

async function clerk(url: string, body?: object) {
  const key = env(".env.clerk.local", "CLERK_SECRET_KEY");
  if (!key.startsWith("sk_test_")) {
    throw new Error("Use Clerk's development key, never the production one");
  }
  const response = await fetch(`https://api.clerk.com/v1${url}`, {
    body: body && JSON.stringify(body),
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    method: body ? "POST" : "GET",
  });
  if (!response.ok) {
    throw new Error(`Clerk ${url.split("?")[0]}: ${response.status}`);
  }
  return response.json();
}

let session: Promise<string> | undefined;

async function startSession() {
  const name = testUser();
  const [found] = await clerk(`/users?external_id=${encodeURIComponent(name)}`);
  const user =
    found ??
    (await clerk("/users", { external_id: name, first_name: "Test", last_name: "User" }));
  return (await clerk("/sessions", { user_id: user.id })).id as string;
}

/** A Convex token for the test user, made the first time if they're new. */
export async function token(): Promise<string> {
  session ??= startSession();
  const id = await session;
  return (await clerk(`/sessions/${id}/tokens`, { expires_in_seconds: 3600 })).jwt;
}
