import { expect, test } from "bun:test";
import { convexTest } from "convex-test";
import { STARTERS } from "../shared/categories";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./categories.ts": () => import("./categories"),
};

const setup = () => {
  const t = convexTest(schema, modules);
  return {
    ana: t.withIdentity({ tokenIdentifier: "ana" }),
    ben: t.withIdentity({ tokenIdentifier: "ben" }),
  };
};

const food = {
  color: 1,
  icon: "food",
  kind: "spending",
  name: "Food",
} as const;

test("the starter list is added once, in order, for each person", async () => {
  const { ana, ben } = setup();
  await ana.mutation(api.categories.ensureStarter, {});
  await ana.mutation(api.categories.ensureStarter, {});
  const saved = await ana.query(api.categories.list, {});
  expect(saved.filter((c) => !c.parentId).map((c) => c.name)).toEqual(
    STARTERS.map((c) => c.name)
  );
  expect(await ben.query(api.categories.list, {})).toEqual([]);
});

test("nobody can change or add to another person's category", async () => {
  const { ana, ben } = setup();
  const id = await ana.mutation(api.categories.create, food);
  const steps = [
    ben.mutation(api.categories.update, { color: 2, id, name: "Mine" }),
    ben.mutation(api.categories.setArchived, { archived: true, id }),
    ben.mutation(api.categories.create, { ...food, name: "Sub", parentId: id }),
  ];
  for (const result of await Promise.allSettled(steps)) {
    expect(result.status).toBe("rejected");
  }
  expect(await ana.query(api.categories.list, {})).toMatchObject([
    { archived: false, name: "Food" },
  ]);
});

test("a name is unique within its kind and parent, and adding an archived one restores it", async () => {
  const { ana } = setup();
  const id = await ana.mutation(api.categories.create, food);
  await expect(
    ana.mutation(api.categories.create, { ...food, name: " food " })
  ).rejects.toThrow("already exists");
  // The same name under a parent, or as income, is a different category.
  const lunch = { ...food, name: "Food", parentId: id };
  const sub = await ana.mutation(api.categories.create, lunch);
  await ana.mutation(api.categories.create, { ...food, kind: "income" });
  await expect(
    ana.mutation(api.categories.create, { ...lunch, parentId: sub })
  ).rejects.toThrow("top-level");

  await ana.mutation(api.categories.setArchived, { archived: true, id });
  expect(await ana.mutation(api.categories.create, food)).toBe(id);
  expect(
    (await ana.query(api.categories.list, {})).every((c) => !c.archived)
  ).toBe(true);
});
