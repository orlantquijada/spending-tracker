// biome-ignore-all lint/performance/noAwaitInLoops: steps run in order.
import { afterEach, expect, setSystemTime, test } from "bun:test";
import {
  array,
  assert,
  asyncProperty,
  constantFrom,
  integer,
  oneof,
  record,
} from "fast-check";
import type { Every } from "../shared/dates";
import { nextRepeat } from "../shared/dates";
import { api, internal } from "./_generated/api";
import { addBank, addCategory, openApp } from "./testing.helpers";

afterEach(() => {
  setSystemTime();
});

const day = (days: number) =>
  new Date(Date.UTC(2027, 0, 31 + days)).toISOString().slice(0, 10);

test("an item posts every date of its rule once, however it's edited", async () => {
  const every = record({
    count: integer({ max: 3, min: 1 }),
    unit: constantFrom<Every["unit"][]>("day", "week", "month"),
  });
  const step = record({
    every,
    // The new next date, in days from today.
    move: oneof(constantFrom(0, 1), integer({ max: 20, min: -3 })),
    type: constantFrom("job", "job", "rename", "rhythm", "move", "stop"),
    wait: oneof(constantFrom(0, 1), integer({ max: 40, min: 2 })),
  });
  await assert(
    asyncProperty(
      every,
      array(step, { maxLength: 8, size: "max" }),
      async (first, steps) => {
        const app = openApp();
        const ids = await app.on(day(0), async (ctx) => ({
          accountId: await addBank(ctx),
          categoryId: await addCategory(ctx),
        }));
        let item = {
          ...ids,
          amount: 100,
          auto: true,
          every: first,
          name: "Netflix",
        };
        const id = await app.me.mutation(api.recurring.create, {
          item,
          nextDate: day(0),
        });

        // The model: the rule, and each date it has reached.
        let start = day(0);
        let next: string | undefined = day(0);
        const posted: string[] = [];
        const catchUp = (today: string) => {
          while (next && next <= today) {
            posted.push(next);
            next = nextRepeat(start, item.every, next);
          }
        };
        const check = async () => {
          await app.settle();
          await app.run(async (ctx) => {
            const rows = await ctx.db.query("transactions").collect();
            expect(rows.map(({ date }) => date)).toEqual(posted);
            const saved = await ctx.db.get("recurring", id);
            expect(saved?.nextDate).toBe(next);
          });
        };
        catchUp(day(0));
        await check();

        let now = 0;
        for (const { every: rhythm, move, type, wait } of steps) {
          now += wait;
          const today = day(now);
          app.go(today);
          if (type === "job") {
            // Two runs at once.
            await app.t.mutation(internal.recurring.postDue, {});
            await app.t.mutation(internal.recurring.postDue, {});
            catchUp(today);
          } else if (type === "stop") {
            await app.me.mutation(api.recurring.stop, { id });
            next = undefined;
          } else {
            const nextDate = type === "move" ? day(now + move) : undefined;
            const change = {
              ...item,
              every: type === "rhythm" ? rhythm : item.every,
              name: `Netflix ${now}`,
            };
            const refused = await app.me
              .mutation(api.recurring.update, { id, item: change, nextDate })
              .then(
                () => false,
                () => true
              );
            const moves = nextDate !== undefined && nextDate !== next;
            expect(refused).toBe(
              !next ||
                (moves && (nextDate < today || posted.includes(nextDate)))
            );
            if (!refused && next) {
              const changed =
                change.every.count !== item.every.count ||
                change.every.unit !== item.every.unit;
              next = nextDate ?? next;
              start = moves || changed ? next : start;
              item = change;
              catchUp(today);
            }
          }
          await check();
        }
      }
    )
  );
});
