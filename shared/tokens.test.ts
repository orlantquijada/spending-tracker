import { expect, test } from "bun:test";
import { file } from "bun";
import { generateTokens } from "../scripts/generate-tokens";

test("web tokens match shared tokens; run bun run tokens after changing them", async () => {
  const files = Object.entries(generateTokens());
  const written = await Promise.all(files.map(([path]) => file(path).text()));
  expect(written).toEqual(files.map(([, source]) => source));
});
