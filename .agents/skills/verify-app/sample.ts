import type { ConvexHttpClient } from "convex/browser";
import { api } from "../../../convex/_generated/api";
import { STARTERS } from "../../../shared/categories.ts";
import { addMonths, today } from "../../../shared/dates.ts";

// The household in sample.md. Saves it the way the app does, as the test user.
// sample.md's totals are worked out by hand, so change both together.

const MONTHLY = { count: 1, unit: "month" } as const;
const STARTER_COUNT = STARTERS.flatMap(({ subs = [] }) => ["", ...subs]).length;

export async function loadSample(convex: ConvexHttpClient) {
  const day = today();
  const thisMonth = day.slice(0, 7);
  const last = (date: string) => `${addMonths(thisMonth, -1)}-${date}`;
  const nextMonth = `${addMonths(thisMonth, 1)}-01`;

  const [accounts, budgets, saved] = await Promise.all([
    convex.query(api.accounts.list, { today: day }),
    convex.query(api.budgets.list, { today: day }),
    convex.query(api.categories.list, {}),
  ]);
  if (accounts.length || budgets.length || ![0, STARTER_COUNT].includes(saved.length)) {
    throw new Error("This user already has data. Run down, then up with a new VERIFY_USER");
  }

  await convex.mutation(api.categories.ensureStarter, {});
  const categories = await convex.query(api.categories.list, {});
  /** "Food: Lunch" as the IDs that entries store. */
  const category = (name: string) => {
    const [top, sub] = name.split(": ");
    const parent = categories.find((c) => c.name === top && !c.parentId);
    const child = sub && categories.find((c) => c.name === sub && c.parentId === parent?._id);
    if (!parent || (sub && !child)) {
      throw new Error(`No category ${name}`);
    }
    return { categoryId: parent._id, subcategoryId: child ? child._id : undefined };
  };

  let count = 0;
  const requestId = () => `sample:${(count += 1)}`;
  type NewAccount = (typeof api.accounts.create)["_args"]["account"];
  const account = (fields: NewAccount) =>
    convex.mutation(api.accounts.create, { account: fields, requestId: requestId() });
  const bank = await account({ balance: 40_000_00, name: "BPI Savings", type: "debit" });
  const gcash = await account({ balance: 2500_50, name: "GCash", type: "debit" });
  const cash = await account({ balance: 1200_00, name: "Wallet", type: "cash" });
  const visa = await account({
    ...{ balance: -6480_25, name: "Visa", type: "credit" },
    ...{ dueDay: 15, limit: 50_000_00, statementDay: 25 },
  });
  const trip = await convex.mutation(api.goals.create, { name: "Japan trip", target: 20_000_00 });

  type Entry = (typeof api.transactions.save)["_args"]["entry"];
  const save = (entry: Entry) =>
    convex.mutation(api.transactions.save, { entry, requestId: requestId() });
  const log = (kind: "income" | "spending") => (date: string, name: string, accountId: typeof bank, amount: number, note: string) =>
    save({ accountId, amount, date, kind, note, ...category(name) });
  const [earn, spend] = [log("income"), log("spending")];
  const move = (date: string, from: typeof bank, to: typeof bank, amount: number, note: string) =>
    save({ amount, date, from, kind: "transfer", note, to });

  await earn(last("01"), "Salary", bank, 30_000_00, "Monthly pay");
  await spend(last("02"), "Home: Rent", bank, 12_000_00, "Apartment");
  const loan = await convex.mutation(api.loans.create, {
    ...{ accountId: bank, amount: 4000_00, date: last("03"), direction: "lent" },
    ...{ note: "Emergency", person: "Ana", requestId: requestId(), schedule: [] },
  });
  await spend(last("05"), "Groceries", visa, 3250_75, "Weekly shop");
  await move(last("08"), bank, gcash, 2000_00, "Top up");
  await spend(last("10"), "Food: Lunch", gcash, 185_50, "Jollibee");
  await spend(last("12"), "Transport: Commute", cash, 60_00, "Jeep");
  await earn(last("15"), "Side job", gcash, 4500_00, "Logo design");
  await spend(last("18"), "Food: Dinner", visa, 1420_00, "Birthday dinner");
  await move(last("20"), bank, visa, 5000_00, "Card payment");
  await spend(last("22"), "Bills: Electricity", gcash, 2145_25, "Meralco");
  await move(last("25"), bank, trip, 3000_00, "First savings");
  await convex.mutation(api.loans.pay, {
    ...{ accountId: bank, amount: 1000_00, date: last("26"), id: loan, interest: 0 },
    ...{ note: "First part", requestId: requestId() },
  });
  await spend(last("28"), "Food: Coffee", cash, 165_00, "Coffee with Ana");
  await spend(day, "Food: Snacks", cash, 75_00, "Banana cue");

  const budget = (name: string, amount: number) =>
    convex.mutation(api.budgets.create, {
      ...{ amount, every: MONTHLY, startDate: last("01") },
      categoryId: category(name).categoryId,
    });
  await budget("Food", 3000_00);
  await budget("Bills", 2000_00);

  // Nothing posts yet: two start next month, and the bill waits in To do.
  await convex.mutation(api.recurring.create, {
    item: { accountId: visa, amount: 549_00, auto: true, every: MONTHLY, name: "Netflix", ...category("Fun: Subscriptions") },
    nextDate: nextMonth,
  });
  await convex.mutation(api.recurring.create, {
    installment: { count: 12, total: 12_000_00 },
    item: { accountId: visa, auto: true, every: MONTHLY, name: "Phone", ...category("Shopping: Gadgets") },
    nextDate: nextMonth,
  });
  await convex.mutation(api.recurring.create, {
    item: { accountId: bank, amount: 1699_00, auto: false, every: MONTHLY, name: "Internet", ...category("Bills: Internet") },
    nextDate: day,
  });
}
