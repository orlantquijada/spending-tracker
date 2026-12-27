import { expect, test } from "bun:test";
import { convexTest } from "convex-test";
import { STARTERS } from "../shared/categories";
import { api } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import schema from "./schema";
import { addBank, every } from "./testing.helpers";

const modules = {
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./categories.ts": () => import("./categories"),
};

const setup = () => {
  const t = convexTest(schema, modules);
  return {
    run: <T>(step: (ctx: MutationCtx) => Promise<T>) =>
      t.run((ctx) => step(ctx as MutationCtx)),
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
    ben.mutation(api.categories.remove, { id }),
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

test("only a category that nothing uses can be deleted, with its sub-categories", async () => {
  const { ana, run } = setup();
  const id = await ana.mutation(api.categories.create, food);
  const addSub = (name: string) =>
    ana.mutation(api.categories.create, { ...food, name, parentId: id });
  const lunch = await addSub("Lunch");
  const snacks = await addSub("Snacks");
  await ana.mutation(api.categories.create, { ...food, name: "Fun" });
  const link = {
    accountId: await run((ctx) => addBank(ctx, "ana")),
    categoryId: id,
    subcategoryId: lunch,
    userId: "ana",
  };
  const remove = (category: typeof id) =>
    ana.mutation(api.categories.remove, { id: category });
  const refuse = async (reason: string) => {
    await expect(remove(id)).rejects.toThrow(reason);
    await expect(remove(lunch)).rejects.toThrow(reason);
  };

  const entry = await run((ctx) =>
    ctx.db.insert("transactions", {
      ...link,
      amount: -100,
      date: "2027-01-10",
      kind: "spending",
      requestId: "a",
    })
  );
  await refuse("transactions");
  // Its sibling has entries, but it has none.
  await remove(snacks);
  await run((ctx) => ctx.db.delete("transactions", entry));

  const rule = { every, startDate: "2027-01-10" };
  const item = await run((ctx) =>
    ctx.db.insert("recurring", { ...link, ...rule, auto: false, name: "Lunch" })
  );
  await refuse("recurring");
  await run((ctx) => ctx.db.delete("recurring", item));

  const budget = await run((ctx) =>
    ctx.db.insert("budgets", {
      ...rule,
      amount: 100,
      categoryId: lunch,
      userId: "ana",
    })
  );
  await refuse("budget");
  await run((ctx) => ctx.db.delete("budgets", budget));

  await remove(id);
  expect(
    (await ana.query(api.categories.list, {})).map(({ name }) => name)
  ).toEqual(["Fun"]);
});
