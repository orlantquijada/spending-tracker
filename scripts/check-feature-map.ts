import { file, Glob } from "bun";

// Agents verify the app from this map, so every web route has to be in it.
const MAP = ".agents/skills/verify-app/features";
const ROUTE = /createFileRoute\("(?<id>[^"]+)"\)/u;
const TRAILING_SLASH = /(?<=.)\/$/u;

const read = async (pattern: string) =>
  await Promise.all(
    [...new Glob(pattern).scanSync({ dot: true })].map((path) =>
      file(path).text()
    )
  );

const map = (await read(`${MAP}/*.md`)).join("\n");
const routes = (await read("apps/web/src/routes/**/*.tsx")).flatMap(
  (source) => {
    const id = source.match(ROUTE)?.groups?.id;
    // A layout such as /_tabs has no address of its own.
    return !id || id.endsWith("/_tabs")
      ? []
      : [id.replace("/_tabs", "").replace(TRAILING_SLASH, "")];
  }
);
const missing = routes.filter((route) => !map.includes(`\`${route}\``));
if (routes.length === 0 || missing.length > 0) {
  console.error(`Add to ${MAP}: ${missing.join(", ") || "no routes found"}`);
  process.exit(1);
}
